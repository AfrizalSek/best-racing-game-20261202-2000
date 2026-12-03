// AI: ikuti racing line (waypoint centerline + offset lateral per mobil),
// target speed dari kurvatura di depan, rubber-band ringan ±6% supaya field dekat.

import { TRACK, pointAt, cornerSpeedAt, lateral } from './track.js';

function angDiff(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// State AI per mobil: offset lateral tetap + memori rem.
export function makeAiState(slot) {
  return { lat: [-26, 22, -12, 28, -30][slot % 5], brakeHold: 0 };
}

// Input {steer, gas, brake} untuk satu mobil AI.
// playerDist: totalDist player (untuk rubber-band); raceTime: detik sejak GO.
export function aiInput(car, ai, playerDist, raceTime) {
  const d = TRACK.pts[car.idx].dist + car.lap * TRACK.length;
  const ahead = pointAt(d + 150);
  const nx = -ahead.ty, ny = ahead.tx;
  const tx = ahead.x + nx * ai.lat, ty = ahead.y + ny * ai.lat;
  const want = Math.atan2(ty - car.y, tx - car.x);
  const diff = angDiff(want, car.angle);
  // Koreksi lateral ke garis balap sendiri (centerline + offset ai.lat):
  // pure-pursuit saja tidak mengoreksi offset lateral (lihat main.js).
  const lat = lateral(car.x, car.y, car.idx);
  let steer = Math.max(-1, Math.min(1, diff * 2.4 - (lat - ai.lat) * 0.03));
  // Kurangi setir di kecepatan tinggi supaya tidak zigzag.
  steer *= Math.max(0.55, 1 - Math.max(0, car.speed - 380) / 500);

  // Target speed: kurvatura 260px ke depan; rem lebih awal di hairpin/chicane.
  let vTarget = Math.min(car.def.top, cornerSpeedAt(d, 260) * 0.97);
  if (!Number.isFinite(vTarget)) vTarget = car.def.top; // pengaman: jangan beku

  // Rubber-band ringan: di depan player -> -6%, di belakang -> +6%.
  if (playerDist !== null && raceTime > 5) {
    const gap = car.totalDist - playerDist;
    if (gap > 250) vTarget *= 0.94;
    else if (gap < -250) vTarget *= 1.06;
  }

  let gas = 0, brake = 0;
  if (car.speed < vTarget) gas = 1;
  else if (car.speed > vTarget + 25) brake = 1;
  // Rem juga saat sudut ke target sangat besar (mau belok tajam).
  if (Math.abs(diff) > 0.9 && car.speed > 320) brake = 1;
  if (brake) gas = 0;
  return { steer, gas, brake };
}
