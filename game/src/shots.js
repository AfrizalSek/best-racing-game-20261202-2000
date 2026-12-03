// Shots: staging deterministik untuk ?shot=1-cover|2-corner|3-battle|4-finish.
// Tanpa Date.now()/Math.random tanpa seed di jalur ini: semua posisi + efek
// dari seed tetap, waktu beku (t tetap), kamera tetap.

import { TRACK, pointAt } from './track.js';
import { makeCar, aiDefs } from './cars.js';
import { mulberry32 } from './config.js';
import { snapZoneCam } from './camera.js';

// Susun grid 6 mobil; kembalikan array cars dengan posisi sepanjang track.
export function stageRace(g, opts) {
  const defs = aiDefs();
  const cars = [];
  const playerDef = g.choiceDef;
  // Player di slot grid 5 (belakang); AI slot 0..4.
  for (let i = 0; i < 6; i++) {
    const isPlayer = i === 5;
    const def = isPlayer ? playerDef : defs[i];
    const car = makeCar(def, isPlayer, isPlayer ? 5 : i);
    cars.push(car);
  }
  g.cars = cars;
  return cars;
}

// Pindahkan satu mobil ke jarak d sepanjang track + offset lateral, dengan speed.
export function placeCar(car, d, lat, speed) {
  const p = pointAt(d);
  const nx = -p.ty, ny = p.tx;
  car.x = p.x + nx * lat;
  car.y = p.y + ny * lat;
  car.angle = Math.atan2(p.ty, p.tx);
  car.vx = p.tx * speed; car.vy = p.ty * speed;
  car.speed = speed;
  car.idx = p.idx;
  car._prevDist = p.dist;
  car.totalDist = p.dist;
  car.lapTime = 0;
}

export function applyShot(g, name) {
  const L = TRACK.length;
  const rng = mulberry32(4242);
  g.shot = name;
  g.phase = 'race';
  g.raceTime = 0;
  stageRace(g, {});
  const player = g.cars.find((c) => c.isPlayer);
  const ai = g.cars.filter((c) => !c.isPlayer);

  if (name === '1-cover') {
    // Lap 2/3, dekat garis finis (finish di d=0/L), player menyalip 1 AI.
    // Kamera dibingkai di straight bawah supaya garis finis masuk frame.
    g.raceTime = 35.717;
    player.lap = 1;
    placeCar(player, L - 300, -14, 280); // 78 km/h (top baru 320)
    player.totalDist = L + (L - 300);
    player.lapTime = 15.0;
    player.bestLap = 19.283;
    placeCar(ai[0], L - 120, 16, 270);
    ai[0].totalDist = L + (L - 120); ai[0].lap = 1;
    placeCar(ai[1], L - 195, 10, 278);
    ai[1].totalDist = L + (L - 195); ai[1].lap = 1;
    placeCar(ai[2], L - 700, -18, 263);
    ai[2].totalDist = L + (L - 700); ai[2].lap = 1;
    placeCar(ai[3], L - 980, 14, 266);
    ai[3].totalDist = L + (L - 980); ai[3].lap = 1;
    placeCar(ai[4], L - 1250, -12, 259);
    ai[4].totalDist = L + (L - 1250); ai[4].lap = 1;
    g.camShot = { cx: player.x, cy: player.y, zoom: 0.82 };
    g.t = 12.0;
  } else if (name === '2-corner') {
    // Hairpin atas (d ~ 0.41L): braking + drift, jejak ban + asap.
    g.raceTime = 7.162;
    const hairD = L * 0.41;
    player.lap = 0;
    placeCar(player, hairD, 6, 158); // sudah rem: 44 km/h
    player.totalDist = hairD;
    player.lapTime = 7.162;
    player.bestLap = 0;
    player.drift = 0.5;
    player.steerVis = -0.9;
    placeCar(ai[0], hairD - 120, -14, 177);
    ai[0].totalDist = hairD - 120;
    placeCar(ai[1], hairD - 260, 12, 185);
    ai[1].totalDist = hairD - 260;
    placeCar(ai[2], hairD + 320, -10, 231);
    ai[2].totalDist = hairD + 320;
    placeCar(ai[3], hairD + 620, 16, 239);
    ai[3].totalDist = hairD + 620;
    placeCar(ai[4], hairD - 520, -16, 192);
    ai[4].totalDist = hairD - 520;
    // Jejak ban + asap deterministik di tikungan.
    for (let i = 0; i < 26; i++) {
      const p = pointAt(hairD - 30 - i * 7);
      g.fx.skids.push({ x: p.x + (rng() - 0.5) * 30, y: p.y + (rng() - 0.5) * 30, angle: Math.atan2(p.ty, p.tx), life: 0.9 });
    }
    for (let i = 0; i < 12; i++) {
      g.fx.smoke.push({ x: player.x - 30 + (rng() - 0.5) * 40, y: player.y - 10 + (rng() - 0.5) * 40, vx: 0, vy: 0, r: 10 + rng() * 10, life: 0.8, max: 1 });
    }
    g.camShot = { cx: player.x, cy: player.y, zoom: 0.9 };
    g.t = 12.0;
  } else if (name === '3-battle') {
    // Duel rapat: 3 mobil berdekatan di Jembatan Kayu (d ~ 0.72L) — seksi
    // baru v2: laguna + dek kayu kelihatan di frame.
    g.raceTime = 31.717;
    const d0 = L * 0.72;
    player.lap = 1;
    placeCar(player, d0, -10, 254); // 71 km/h
    player.totalDist = L + d0;
    player.lapTime = 11.0;
    player.bestLap = 19.283;
    placeCar(ai[0], d0 + 55, 14, 249);
    ai[0].totalDist = L + d0 + 55; ai[0].lap = 1;
    placeCar(ai[1], d0 - 48, -24, 247);
    ai[1].totalDist = L + d0 - 48; ai[1].lap = 1;
    placeCar(ai[2], d0 - 300, 10, 242);
    ai[2].totalDist = L + d0 - 300; ai[2].lap = 1;
    placeCar(ai[3], d0 + 420, -14, 254);
    ai[3].totalDist = L + d0 + 420; ai[3].lap = 1;
    placeCar(ai[4], d0 - 700, 16, 239);
    ai[4].totalDist = L + d0 - 700; ai[4].lap = 1;
    g.camShot = { cx: player.x, cy: player.y, zoom: 0.95 };
    g.t = 12.0;
  } else if (name === '4-finish') {
    // Finish: player juara 3, panel hasil.
    g.phase = 'finish';
    g.raceTime = 59.583;
    player.lap = 3;
    placeCar(player, 120, -12, 60);
    player.totalDist = 3 * L + 120;
    player.finished = true;
    player.finishTime = 59.583;
    player.bestLap = 19.283;
    player.lastLap = 19.583;
    placeCar(ai[0], 260, 14, 55);
    ai[0].totalDist = 3 * L + 260; ai[0].lap = 3; ai[0].finished = true; ai[0].finishTime = 58.012;
    placeCar(ai[1], 190, -20, 58);
    ai[1].totalDist = 3 * L + 190; ai[1].lap = 3; ai[1].finished = true; ai[1].finishTime = 58.705;
    placeCar(ai[2], 60, 18, 90);
    ai[2].totalDist = 3 * L + 60; ai[2].lap = 3; ai[2].finished = true; ai[2].finishTime = 60.401;
    placeCar(ai[3], L - 240, -14, 292);
    ai[3].totalDist = 2 * L + (L - 240); ai[3].lap = 2;
    placeCar(ai[4], L - 520, 12, 288);
    ai[4].totalDist = 2 * L + (L - 520); ai[4].lap = 2;
    g.camShot = { cx: player.x, cy: player.y, zoom: 0.85 };
    g.t = 12.0;
  }
  // Urutan posisi: totalDist sudah diset; lap player di cover = 1 -> LAP 2/3.
  // Sinkronkan kamera zona ke posisi staged (state().camZone konsisten).
  if (g.camZone) snapZoneCam(g.camZone, player.idx);
  g.shotReady = true;
}
