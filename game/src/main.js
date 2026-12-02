// Sirkuit Pesisir Nusantara — main: state machine + loop.
// Menu -> countdown -> race -> finish. Anti-death loop: rAF dijadwalkan di
// AWAL loop(), update+render dalam try/catch, error ke window.__game.lastError.

import { VIEW, WORLD, LAPS, RACERS, KMH, CARS } from './config.js';
import { TRACK, pointAt, cornerSpeedAt } from './track.js';
import { makeCar, aiDefs, raceOrder } from './cars.js';
import { stepCar, collideCars } from './physics.js';
import { makeAiState, aiInput } from './ai.js';
import { makeInput, bindKeyboard, readInput, consumePressed, touchPress, touchRelease, touchAxis } from './input.js';
import { drawWorld, drawCar } from './render.js';
import { drawHud, drawMenu, drawResults, drawPaused } from './hud.js';
import { makeEffects, effectsApi, stepEffects, shakeOffset } from './effects.js';
import { makeAudio, audioUnlock, audioEngine, audioMusic, audioBeep, audioFinish, audioToggleMute } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const AUTO = params.get('auto'); // gas | brake (mode autopilot uji rem)
const SOLO = params.get('solo') === '1';
const FF = Math.max(1, Math.min(8, parseInt(params.get('ff') || '1', 10) || 1));
const TOUCH_PARAM = params.get('touch') === '1';

const g = {
  phase: 'menu', // menu | countdown | race | finish | paused
  choice: 0, choiceDef: CARS[0],
  cars: [], aiStates: [],
  raceTime: 0, countdown: 3, cdTimer: 0,
  t: 0, cam: { x: 0, y: 0, zoom: 0.9 },
  camShot: null, shot: null, shotReady: false,
  fx: makeEffects(), audio: makeAudio(),
  input: makeInput(),
  prevPhase: 'race',
  finishedCount: 0,
};
window.__game = {
  g, lastError: null,
  state() {
    const p = g.cars.find((c) => c.isPlayer);
    return {
      phase: g.phase,
      raceTime: g.raceTime,
      playerLap: p ? p.lap : 0,
      playerTotal: p ? p.totalDist : 0,
      playerSpeed: p ? p.speed : 0,
      playerOff: p ? p.offTrack : false,
      playerDirt: p ? p.onDirt : false,
      playerX: p ? p.x : 0, playerY: p ? p.y : 0,
      playerFinished: p ? p.finished : false,
      order: raceOrder(g.cars).map((c) => (c.isPlayer ? 'P' : c.def.id)),
      lapTimes: p ? p.lapTimes : [],
      bestLap: p ? p.bestLap : 0,
      shotReady: g.shotReady,
    };
  },
};

function buildGrid() {
  const defs = aiDefs();
  const cars = [];
  const n = SOLO ? 1 : RACERS;
  for (let i = 0; i < n; i++) {
    const isPlayer = i === n - 1; // player paling belakang
    const def = isPlayer ? g.choiceDef : defs[i];
    cars.push(makeCar(def, isPlayer, isPlayer ? n - 1 : i));
  }
  g.cars = cars;
  g.aiStates = cars.map((c, i) => (c.isPlayer ? null : makeAiState(i)));
  g.raceTime = 0;
  g.finishedCount = 0;
  for (const c of cars) { c.lapTime = 0; c.lap = 0; c.totalDist = c.totalDist; }
}

function startCountdown() {
  buildGrid();
  g.phase = 'countdown';
  g.countdown = 3;
  g.cdTimer = 0;
  audioUnlock(g.audio);
  g.audio.musicOn = true;
  audioBeep(g.audio, false);
}

function finishRace() {
  g.phase = 'finish';
  audioFinish(g.audio);
}

function restart() {
  g.phase = 'menu';
  g.cars = [];
}

// --- Autopilot (uji rem + playtest headless): setir ke racing line,
// mode 'gas' = tidak pernah rem; 'brake' = rem awal sebelum tikungan tajam.
function autoInput(car) {
  const d = TRACK.pts[car.idx].dist + car.lap * TRACK.length;
  const ahead = pointAt(d + 150);
  const want = Math.atan2(ahead.y - car.y, ahead.x - car.x);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, diff * 2.4));
  let vTarget = Math.min(car.def.top, cornerSpeedAt(d, 260) * 0.97);
  if (AUTO === 'gas') vTarget = car.def.top; // gas terus, tanpa rem
  let gas = 0, brake = 0;
  if (car.speed < vTarget) gas = 1;
  else if (car.speed > vTarget + 25) brake = 1;
  if (AUTO === 'brake' && Math.abs(diff) > 0.9 && car.speed > 320) brake = 1;
  if (brake) gas = 0;
  return { steer, gas, brake };
}

function update(dt) {
  g.t += dt;
  const pressed = consumePressed(g.input);
  if (pressed.mute) audioToggleMute(g.audio);
  if (pressed.pause && (g.phase === 'race' || g.phase === 'paused')) {
    g.phase = g.phase === 'race' ? 'paused' : 'race';
  }

  if (g.phase === 'menu') {
    if (pressed.car1) g.choice = 0;
    if (pressed.car2) g.choice = 1;
    if (pressed.car3) g.choice = 2;
    g.choiceDef = CARS[g.choice];
    if (pressed.space) startCountdown();
    return;
  }
  if (g.phase === 'paused') {
    if (pressed.space) g.phase = 'race';
    return;
  }
  if (g.phase === 'finish') {
    if (pressed.space) restart();
    return;
  }
  if (g.phase === 'countdown') {
    g.cdTimer += dt;
    const step = Math.floor(g.cdTimer);
    if (step !== g.countdown && step <= 3) {
      g.countdown = step;
      audioBeep(g.audio, step === 3);
    }
    if (g.cdTimer >= 3) {
      g.phase = 'race';
      g.countdown = 0;
      audioBeep(g.audio, true);
    }
    return;
  }
  // race
  g.raceTime += dt;
  const player = g.cars.find((c) => c.isPlayer);
  const fxApi = effectsApi(g.fx);
  for (let i = 0; i < g.cars.length; i++) {
    const car = g.cars[i];
    let inp;
    if (car.isPlayer) inp = AUTO ? autoInput(car) : readInput(g.input);
    else inp = aiInput(car, g.aiStates[i], player ? player.totalDist : null, g.raceTime);
    stepCar(car, inp, dt, car.isPlayer || car.drift > 0 ? fxApi : null);
    if (car.lap >= LAPS && !car.finished) {
      car.finished = true;
      car.finishTime = g.raceTime;
      g.finishedCount++;
      if (car.isPlayer) finishRace();
    }
  }
  collideCars(g.cars);
  stepEffects(g.fx, dt);
  audioEngine(g.audio, player ? player.speed / 520 : 0, player ? player.drift > 0 : false, true);
  audioMusic(g.audio);
}

function render() {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  if (g.phase === 'menu') {
    drawMenu(ctx, g);
    return;
  }
  const player = g.cars.find((c) => c.isPlayer);
  // Kamera: ikut player; shot pakai framing tetap.
  let cx, cy, zoom;
  if (g.camShot) {
    cx = g.camShot.cx; cy = g.camShot.cy; zoom = g.camShot.zoom;
  } else if (player) {
    zoom = 0.9;
    cx = player.x; cy = player.y;
  } else { cx = 880; cy = 540; zoom = 0.6; }
  const vw = VIEW.w / zoom, vh = VIEW.h / zoom;
  let camX = Math.max(0, Math.min(WORLD.w - vw, cx - vw / 2));
  let camY = Math.max(0, Math.min(WORLD.h - vh, cy - vh / 2));
  // Bila dunia lebih kecil dari view, pusatkan.
  if (vw >= WORLD.w) camX = (WORLD.w - vw) / 2;
  if (vh >= WORLD.h) camY = (WORLD.h - vh) / 2;
  const sh = shakeOffset(g.fx, g.t);
  g.cam = { x: camX, y: camY, w: vw, h: vh };
  ctx.save();
  ctx.scale(zoom, zoom);
  ctx.translate(-camX + sh.x / zoom, -camY + sh.y / zoom);
  drawWorld(ctx, g.cam, g.fx, g.t);
  const order = [...g.cars].sort((a, b) => a.y - b.y);
  for (const car of order) drawCar(ctx, car);
  ctx.restore();
  if (g.phase === 'finish') drawResults(ctx, g);
  else drawHud(ctx, g);
  if (g.phase === 'paused') drawPaused(ctx);
}

// --- Loop: rAF di AWAL, try/catch di sekeliling update+render.
let last = 0;
function loop(ts) {
  requestAnimationFrame(loop);
  try {
    const dtReal = Math.min(0.05, Math.max(0.001, (ts - last) / 1000 || 0.016));
    last = ts;
    if (g.phase !== 'paused') {
      const steps = SHOT ? 0 : FF; // shot: beku, jangan update
      for (let i = 0; i < steps; i++) update(1 / 60);
      if (!SHOT && FF === 1 && steps === 0) update(dtReal);
    }
    render();
  } catch (err) {
    window.__game.lastError = String(err && err.stack || err);
  }
}

// --- Sentuh: tombol DOM + auto-pause saat blur/hidden.
function wireTouch() {
  const isTouch = TOUCH_PARAM || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window;
  const bar = document.getElementById('touch');
  if (!isTouch || !bar) return;
  if (SHOT) return; // shot pakai layout keyboard, tombol disembunyikan
  bar.style.display = 'flex';
  g.input.usingTouch = true;
  for (const el of bar.querySelectorAll('[data-k]')) {
    const k = el.dataset.k;
    const down = (e) => { e.preventDefault(); audioUnlock(g.audio); touchPress(g.input, k); el.classList.add('on'); };
    const up = (e) => { e.preventDefault(); touchRelease(g.input, k); el.classList.remove('on'); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointerleave', up);
    el.addEventListener('pointercancel', up);
  }
  const joy = document.getElementById('joy');
  if (joy) {
    let joyId = null;
    const setAxis = (e) => {
      const r = joy.getBoundingClientRect();
      const v = ((e.clientX - r.left) / r.width) * 2 - 1;
      touchAxis(g.input, v);
    };
    joy.addEventListener('pointerdown', (e) => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); setAxis(e); });
    joy.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) setAxis(e); });
    const end = (e) => { if (e.pointerId === joyId) { joyId = null; touchAxis(g.input, 0); } };
    joy.addEventListener('pointerup', end);
    joy.addEventListener('pointercancel', end);
  }
  // Ketuk layar = mulai / lanjut dari jeda.
  document.addEventListener('pointerdown', () => {
    if (g.phase === 'paused') g.phase = 'race';
  });
}

function autoPause() {
  if (g.phase === 'race') { g.prevPhase = 'race'; g.phase = 'paused'; }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) autoPause(); });
window.addEventListener('blur', () => { if (!SHOT) autoPause(); });

// Klik menu: pilih mobil + mulai.
canvas.addEventListener('pointerdown', (e) => {
  audioUnlock(g.audio);
  if (g.phase === 'menu') {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (VIEW.w / r.width);
    const y = (e.clientY - r.top) * (VIEW.h / r.height);
    for (let i = 0; i < 3; i++) {
      const cx = VIEW.w / 2 - 500 + i * 340, cy = 330;
      if (x >= cx && x <= cx + 320 && y >= cy && y <= cy + 210) { g.choice = i; g.choiceDef = CARS[i]; return; }
    }
    if (y > 560) startCountdown();
  } else if (g.phase === 'finish') {
    restart();
  }
});

bindKeyboard(g.input);
wireTouch();

// Shot staging: langsung ke frame beku, tanpa countdown.
if (SHOT) {
  const map = { '1-cover': '1-cover', cover: '1-cover', '2-corner': '2-corner', corner: '2-corner', '3-battle': '3-battle', battle: '3-battle', '4-finish': '4-finish', finish: '4-finish' };
  const name = map[SHOT] || '1-cover';
  g.choiceDef = CARS[0];
  applyShot(g, name);
  g.shotReady = true;
  render();
} else if (AUTO) {
  // Autopilot langsung balapan (skip menu) untuk playtest headless.
  g.choiceDef = CARS[0];
  startCountdown();
  g.cdTimer = 3; // lewati countdown instan
}

requestAnimationFrame(loop);
