// Kamera zona: orientasi kamera terkuantisasi ke 4 arah mata angin sesuai
// sisi sirkuit (kotak: bawah=timur, kanan=utara, atas=barat, kiri=selatan).
// Kamera DIAM selama mobil di satu zona — belok kecil, koreksi setir, atau
// crash di jalur benar TIDAK memutar kamera. Pindah zona hanya saat mobil
// benar-benar masuk zona berikut (hysteresis jarak), dengan transisi halus
// 0,4 dtk. Mobil tetap berputar mengikuti heading-nya; yang dikunci hanya
// kamera. Zona ditentukan dari TANGEN TRACK yang dihaluskan (±30 sample,
// ~430 px), bukan dari heading mobil — jadi goyangan setir tidak memicu
// pindah zona.
//
// Batas zona (fraksi panjang track, dari analisis centerline):
//   f 0,000-0,212 bawah/timur | 0,213-0,394 kanan/utara
//   0,395-0,710 atas/barat   | 0,711-0,939 kiri/selatan
//   0,940-0,998 bawah/timur (zona timur membungkus garis finis)

import { TRACK } from './track.js';

// Sudut laju tiap zona (rad, koordinat dunia): 0=timur, 1=selatan, 2=barat, 3=utara.
export const ZONE_ANGLES = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
export const ZONE_NAMES = ['timur (bawah)', 'utara (kanan)', 'barat (atas)', 'selatan (kiri)'];
export const ZONE_HYSTERESIS_PX = 120; // zona baru harus dilewati sejauh ini
export const ZONE_TRANSITION_S = 0.4; // transisi halus antar orientasi

const SMOOTH_W = 30; // setengah jendela penghalus tangen (sample)

// Zona dari index sample centerline terdekat mobil.
export function zoneOf(idx) {
  const N = TRACK.pts.length;
  let sx = 0, sy = 0;
  for (let k = -SMOOTH_W; k <= SMOOTH_W; k++) {
    const p = TRACK.pts[((idx + k) % N + N) % N];
    sx += p.tx; sy += p.ty;
  }
  const a = Math.atan2(sy, sx);
  if (a >= -Math.PI / 4 && a < Math.PI / 4) return 0; // timur
  if (a >= Math.PI / 4 && a < 3 * Math.PI / 4) return 1; // selatan
  if (a >= 3 * Math.PI / 4 || a < -3 * Math.PI / 4) return 2; // barat
  return 3; // utara
}

// Rotasi dunia untuk satu zona: arah laju zona -> atas layar (-y).
export function zoneRot(zone) {
  return -(ZONE_ANGLES[zone] + Math.PI / 2);
}

function angDiff(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function makeZoneCam() {
  return {
    zone: 0, rot: zoneRot(0),
    fromRot: zoneRot(0), targetRot: zoneRot(0), t: 1,
    pendingZone: -1, pendingDist: 0, changes: 0,
  };
}

// Jepret kamera ke zona mobil saat ini (start, RESET, staging shot).
export function snapZoneCam(cam, idx) {
  const z = zoneOf(idx);
  cam.zone = z;
  cam.rot = zoneRot(z);
  cam.fromRot = cam.rot; cam.targetRot = cam.rot; cam.t = 1;
  cam.pendingZone = -1;
  return cam;
}

// Satu langkah (dt detik sim): totalDist monoton naik sepanjang track.
// Zona kandidat harus bertahan sejauh ZONE_HYSTERESIS_PX sebelum pindah.
export function stepZoneCam(cam, idx, totalDist, dt) {
  const z = zoneOf(idx);
  if (z === cam.zone) {
    cam.pendingZone = -1;
  } else if (cam.pendingZone !== z) {
    cam.pendingZone = z;
    cam.pendingDist = totalDist;
  } else if (totalDist - cam.pendingDist >= ZONE_HYSTERESIS_PX) {
    cam.fromRot = cam.rot;
    cam.targetRot = cam.rot + angDiff(zoneRot(z), cam.rot);
    cam.t = 0;
    cam.zone = z;
    cam.pendingZone = -1;
    cam.changes++;
  }
  if (cam.t < 1) {
    cam.t = Math.min(1, cam.t + dt / ZONE_TRANSITION_S);
    const s = cam.t * cam.t * (3 - 2 * cam.t); // smoothstep
    cam.rot = cam.fromRot + (cam.targetRot - cam.fromRot) * s;
  }
  return cam;
}
