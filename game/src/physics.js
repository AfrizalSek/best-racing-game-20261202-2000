// Physics: top-down arcade. Kecepatan maju + steering yang melemah di kecepatan
// sangat tinggi + drift saat belok tajam. Grip belok terbatas: masuk tikungan
// terlalu cepat = understeer, meluncur lebar ke rumput — di situlah rem awal membayar.

import { PHYS, TRACK_HALF } from './config.js';
import { TRACK, nearestIndex, lateral, onBoost, onShortcut, pointAt } from './track.js';

const TAU = Math.PI * 2;

function angDiff(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

// Satu langkah fisika untuk satu mobil. input: {steer:-1..1, gas:0..1, brake:0..1}
// fx: callback efek {skid(x,y,angle), smoke(x,y), spark(x,y), scrape()} — boleh null.
export function stepCar(car, input, dt, fx) {
  const def = car.def;
  car.lapTime = (car.lapTime || 0) + dt;
  const n = nearestIndex(car.x, car.y, car.idx);
  car.idx = n.idx;
  const lat = lateral(car.x, car.y, car.idx);
  const absLat = Math.abs(lat);
  car.offTrack = absLat > TRACK_HALF + 4 && !car.onDirt;
  car.onDirt = onShortcut(car.x, car.y);

  // Permukaan -> pengali.
  let topMul = 1, accMul = 1, gripMul = 1;
  if (car.offTrack) { topMul = PHYS.offTop; accMul = PHYS.offAccel; gripMul = PHYS.offGrip; }
  if (car.onDirt) { topMul = PHYS.dirtTop; accMul = 0.7; gripMul = PHYS.dirtGrip; }

  // Boost pad: kena pad saat di aspal -> boost 1.5 dtk.
  const dNow = TRACK.pts[car.idx].dist + car.lap * TRACK.length;
  if (onBoost(TRACK.pts[car.idx].dist) && !car.offTrack && car.boostReady) {
    car.boosting = PHYS.boostTime;
    car.boostReady = false;
  }
  if (!onBoost(TRACK.pts[car.idx].dist)) car.boostReady = true;
  if (car.boosting > 0) {
    car.boosting -= dt;
    topMul *= PHYS.boostTop; accMul *= PHYS.boostAccel;
  }

  const fwdX = Math.cos(car.angle), fwdY = Math.sin(car.angle);
  const fwdSpeed = car.vx * fwdX + car.vy * fwdY; // kecepatan sepanjang hidung mobil

  // Gas / rem / drag / gesek gelinding.
  let acc = 0;
  if (input.gas > 0) acc += def.accel * accMul * input.gas;
  if (input.brake > 0) acc -= def.brake * input.brake;
  acc -= PHYS.drag * fwdSpeed * Math.abs(fwdSpeed) / 500;
  // Rolling friction: tanpa ini mobil meluncur puluhan detik setelah gas
  // dilepas (drag kuadratik ~0 di kecepatan rendah). 120 px/s^2 -> berhenti
  // dari top speed ~3 dtk. Hanya saat gas+rem sama-sama lepas.
  if (input.gas <= 0 && input.brake <= 0) acc -= Math.sign(fwdSpeed) * PHYS.rollFric;
  let newFwd = fwdSpeed + acc * dt;
  // Jangan sampai gesek membalik arah mobil.
  if (input.gas <= 0 && input.brake <= 0) {
    if (fwdSpeed > 0 && newFwd < 0) newFwd = 0;
    if (fwdSpeed < 0 && newFwd > 0) newFwd = 0;
  }
  const top = def.top * topMul;
  if (newFwd > top) newFwd = Math.max(top, newFwd - 2500 * dt);
  if (newFwd < -90) newFwd = -90; // mundur pelan saja

  // Steering: butuh kecepatan, melemah KUAT di kecepatan sangat tinggi
  // (radius belok minimum membesar — masuk tikungan ngebut = meluncur lebar).
  // Fade 1.0 + ambang understeer 250 (dulu 0.6/540): di top speed baru
  // yang lebih rendah (430), gas-terus bisa flat-out tikungan tanpa rugi —
  // rem-awal kalah 1,117 dtk. Hukuman tikungan ngebut harus lebih keras
  // supaya rem awal tetap membayar. Rem-awal masuk tikungan ~315 px/s
  // (otoritas ~0.95), gas-terus 430 px/s (otoritas ~0.40).
  const spd = Math.abs(newFwd);
  const spdFac = Math.max(0.35, Math.min(1, spd / 170) * (1 - Math.max(0, (spd - 300) / 300) * 1.0));
  // Understeer: belok tajam di kecepatan tinggi -> otoritas setir jatuh.
  const cornerDemand = Math.abs(input.steer) * spd * spd / 520;
  const under = cornerDemand > 250 ? Math.max(0.35, 250 / cornerDemand) : 1;
  const steerRate = def.steer * spdFac * under * input.steer;
  car.angle += steerRate * dt * (newFwd >= 0 ? 1 : -1);
  car.steerVis = input.steer;

  // Velocity: arah kecepatan mengejar arah hidung dengan laju grip.
  // Grip rendah (Kancil / tanah / rumput) = sliding lebih lama = drift.
  const nfX = Math.cos(car.angle), nfY = Math.sin(car.angle);
  const latVx = car.vx - fwdX * fwdSpeed, latVy = car.vy - fwdY * fwdSpeed;
  const k = Math.min(1, def.grip * gripMul * 9 * dt);
  const vx = nfX * newFwd + latVx * (1 - k);
  const vy = nfY * newFwd + latVy * (1 - k);
  car.vx = vx; car.vy = vy;
  car.speed = Math.hypot(vx, vy);

  // Drift: sudut antara velocity dan hidung besar + cepat -> skid + asap.
  const velAng = Math.atan2(vy, vx);
  const slide = Math.abs(angDiff(velAng, car.angle));
  car.drift = car.speed > 240 && slide > 0.22 ? slide : 0;
  if (car.drift > 0 && fx) {
    fx.skid(car.x - nfX * def.len * 0.42, car.y - nfY * def.len * 0.42, car.angle);
    fx.smoke(car.x - nfX * def.len * 0.5, car.y - nfY * def.len * 0.5);
  }

  car.x += vx * dt;
  car.y += vy * dt;

  // Dinding: di luar aspal + margin keras -> pantul kecil + scrape.
  const n2 = nearestIndex(car.x, car.y, car.idx);
  car.idx = n2.idx;
  const lat2 = lateral(car.x, car.y, car.idx);
  const WALL = TRACK_HALF + 26;
  if (Math.abs(lat2) > WALL) {
    const p = TRACK.pts[car.idx];
    const nx = -p.ty * Math.sign(lat2), ny = p.tx * Math.sign(lat2);
    const push = Math.abs(lat2) - WALL;
    car.x -= nx * push; car.y -= ny * push;
    const vn = car.vx * nx + car.vy * ny;
    if (vn > 0) { car.vx -= nx * vn * 1.5; car.vy -= ny * vn * 1.5; }
    car.speed *= PHYS.scrapeSlow;
    car.scrape += dt;
    car.scrapeFlash = 0.35;
    if (fx) { fx.spark(car.x + nx * 14, car.y + ny * 14); fx.scrape(); }
  } else {
    car.scrape = 0;
  }
  if (car.scrapeFlash > 0) car.scrapeFlash -= dt;

  // Progress lap: jarak sepanjang track, monoton naik.
  const cur = TRACK.pts[car.idx].dist;
  const prev = car._prevDist === undefined ? cur : car._prevDist;
  let delta = cur - prev;
  if (delta < -TRACK.length / 2) delta += TRACK.length;
  if (delta > TRACK.length / 2) delta -= TRACK.length;
  car._prevDist = cur;
  car.totalDist += Math.max(-30, Math.min(60, delta));
  const lapFloat = car.totalDist / TRACK.length;
  const newLap = Math.floor(lapFloat);
  if (newLap > car.lap) {
    car.lap = newLap;
    car.lastLap = car.lapTime;
    if (car.lastLap > 0 && (car.bestLap === 0 || car.lastLap < car.bestLap)) car.bestLap = car.lastLap;
    car.lapTimes.push(car.lastLap);
    car.lapTime = 0;
  }
  return car;
}

// Tabrakan antar mobil: dorong sederhana sepanjang garis pusat.
export function collideCars(cars) {
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i], b = cars[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = (a.def.len + b.def.len) * 0.42;
      if (d > 0.01 && d < min) {
        const nx = dx / d, ny = dy / d;
        const push = (min - d) / 2;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) {
          const imp = -rel * 0.5;
          a.vx -= nx * imp; a.vy -= ny * imp;
          b.vx += nx * imp; b.vy += ny * imp;
        }
      }
    }
  }
}

export { pointAt };
