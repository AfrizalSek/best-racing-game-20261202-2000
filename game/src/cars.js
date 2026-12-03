// Cars: definisi mobil + state balapan tiap mobil.
// Tiga mobil player beda siluet + handling; 5 AI warna/siluet beda.

import { CARS, AI_COLORS } from './config.js';
import { TRACK, pointAt } from './track.js';

export function makeCar(def, isPlayer, gridSlot) {
  // Grid: 2 kolom, player paling belakang (slot 5) supaya bisa menyalip.
  const col = gridSlot % 2, row = Math.floor(gridSlot / 2);
  const back = 26 + row * 62; // jarak ke belakang dari garis finis
  const lat = col === 0 ? -20 : 20;
  const p = pointAt(TRACK.length - back);
  const nx = -p.ty, ny = p.tx; // normal kiri
  return {
    def, isPlayer: !!isPlayer,
    x: p.x + nx * lat, y: p.y + ny * lat,
    angle: Math.atan2(p.ty, p.tx),
    vx: 0, vy: 0, speed: 0,
    idx: p.idx, lap: 0, totalDist: -back, finished: false, finishTime: 0,
    offTrack: false, onDirt: false, boosting: 0, boostReady: true,
    drift: 0, scrape: 0, scrapeFlash: 0, lapStart: 0, lapTimes: [],
    bestLap: 0, lastLap: 0, gridSlot, steerVis: 0,
  };
}

export function playerCar(choiceIdx) {
  return CARS[choiceIdx % CARS.length];
}

export function aiDefs() {
  // AI pakai stat menengah + variasi kecil per mobil (seed dari slot).
  return AI_COLORS.map((c, i) => ({
    id: 'ai' + i, name: 'AI ' + (i + 1),
    color: c.color, dark: c.dark, accent: c.accent,
    top: 259 + (i % 3) * 10, accel: 300 + (i % 2) * 20, brake: 760,
    grip: 0.88 + (i % 3) * 0.015, steer: 3.0, len: c.len, wid: c.wid,
    spoiler: c.spoiler, desc: '',
  }));
}

// Urutan posisi balapan dari totalDist (finish duluan = paling depan).
export function raceOrder(cars) {
  return [...cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.totalDist - a.totalDist;
  });
}
