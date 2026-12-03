// Track: closed loop Catmull-Rom dari ~25 control point.
// Bentuk yang diingat: S-curve pantai (kiri-bawah), Jembatan Kayu di atas
// laguna (kiri-atas), hairpin tanjakan (atas-kanan), chicane pasar
// (kanan-bawah). Bukan oval. v2: ~2x panjang v1 (~3.519 px).

import { TRACK_HALF, WORLD, mulberry32 } from './config.js';

// Control point (x, y). Urutan = arah balap. Start/finish di straight bawah.
const CTRL = [
  [500, 1560], [1000, 1590], [1500, 1560], [1900, 1500],
  [2050, 1380], [1980, 1240], [2120, 1100], [2050, 950], [2160, 800],
  [2200, 620], [2100, 440], [1920, 360],
  [1600, 300], [1200, 330], [900, 280],
  [680, 210], [480, 150], [320, 170], [210, 300], [180, 470], [230, 620],
  [380, 720], [240, 900], [360, 1080], [280, 1260], [350, 1440],
];

const N0 = 800; // jumlah sample centerline (target)
let N = N0;

function chaikin(pts) {
  // Potong tiap sudut poligon tertutup: sebar belokan ke jarak lebih panjang.
  const out = [];
  const m = pts.length;
  for (let i = 0; i < m; i++) {
    const a = pts[i], b = pts[(i + 1) % m];
    out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
    out.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
  }
  return out;
}

function catmull(p0, p1, p2, p3, t) {
  // Centripetal Catmull-Rom: tanpa cusp/loop walau control point rapat.
  const d01 = Math.pow(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), 0.5) || 1;
  const d12 = Math.pow(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), 0.5) || 1;
  const d23 = Math.pow(Math.hypot(p3[0] - p2[0], p3[1] - p2[1]), 0.5) || 1;
  const t01 = d01, t12 = t01 + d12, t23 = t12 + d23;
  const tt = t01 + (t12 - t01) * t;
  const lerp = (a, b, t0, t1, x) => {
    const f = (x - t0) / (t1 - t0 || 1);
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  };
  const A1 = lerp(p0, p1, 0, t01, tt);
  const A2 = lerp(p1, p2, t01, t12, tt);
  const A3 = lerp(p2, p3, t12, t23, tt);
  const B1 = lerp(A1, A2, 0, t12, tt);
  const B2 = lerp(A2, A3, t01, t23, tt);
  return lerp(B1, B2, t01, t12, tt);
}

function buildSamples() {
  const ctrl = chaikin(chaikin(chaikin(CTRL)));
  const raw = [];
  const m = ctrl.length;
  const per = Math.max(4, Math.round(N0 / m));
  for (let i = 0; i < m; i++) {
    const p0 = ctrl[(i - 1 + m) % m], p1 = ctrl[i], p2 = ctrl[(i + 1) % m], p3 = ctrl[(i + 2) % m];
    for (let k = 0; k < per; k++) raw.push(catmull(p0, p1, p2, p3, k / per));
  }
  N = raw.length;
  // Tangent + panjang kumulatif. Baca dari `raw` (bukan dari pts yang sedang
  // ditimpa) supaya sample terakhir tidak dapat tx/ty NaN dari pts[0].
  const pts = [];
  let dist = 0;
  for (let i = 0; i < N; i++) {
    const a = raw[i], b = raw[(i + 1) % N];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    pts.push({ x: a[0], y: a[1], tx: dx / len, ty: dy / len, dist, seg: len });
    dist += len;
  }
  // Kurvatura dari perubahan arah tangent (per px).
  for (let i = 0; i < N; i++) {
    const p = pts[i], q = pts[(i + 1) % N];
    const cross = Math.abs(p.tx * q.ty - p.ty * q.tx);
    const step = (p.seg + q.seg) / 2 || 1;
    p.curv = cross / step;
    p.radius = p.curv > 1e-6 ? 1 / p.curv : 99999;
  }
  return { pts, length: dist };
}

export const TRACK = buildSamples();
export const START_IDX = 0; // sample 0 = garis finis (CTRL[0])
export const FINISH = { x: CTRL[0][0], y: CTRL[0][1] };

// Boost pad: di straight bawah, tepat sebelum chicane — boost = susah belok.
const boostD = TRACK.length * 0.115;
export const BOOST_PAD = { d0: boostD, d1: boostD + 130, w: 70 };

// Shortcut tanah: tali busur yang memotong chicane (dari sebelum jog ke sesudah jog).
export const SHORTCUT = {
  ax: 1990, ay: 1430, bx: 2090, by: 1060, w: 62,
};

// Laguna di kiri-atas: Jembatan Kayu melintas di atasnya (fraksi track diukur
// setelah build — lihat BRIDGE_F0/BRIDGE_F1 di bawah, dicek skrip ukur).
export const LAGOON = { x: 60, y: 120, w: 300, h: 540 };
export const BRIDGE_F0 = 0.70, BRIDGE_F1 = 0.79;

// Jarak (px sepanjang centerline) dari sebuah sample index.
export function distAt(idx) { return TRACK.pts[((idx % N) + N) % N].dist; }

// Titik + tangent pada jarak d (0..length).
export function pointAt(d) {
  const L = TRACK.length;
  d = ((d % L) + L) % L;
  // Cari sample: linear scan dari estimasi proporsional (sample hampir merata).
  let i = Math.floor((d / L) * N) % N;
  for (let k = 0; k < 8; k++) {
    const cur = TRACK.pts[i].dist;
    const nxt = TRACK.pts[(i + 1) % N].dist;
    if (d >= cur && (d < nxt || i === N - 1)) break;
    i = d < cur ? (i - 1 + N) % N : (i + 1) % N;
  }
  const p = TRACK.pts[i];
  const f = p.seg > 0 ? Math.min(1, Math.max(0, (d - p.dist) / p.seg)) : 0;
  const q = TRACK.pts[(i + 1) % N];
  return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, tx: p.tx, ty: p.ty, idx: i, curv: p.curv };
}

// Index sample terdekat, dicari di jendela sekitar indeks terakhir (monoton, anti-lompat).
export function nearestIndex(x, y, around) {
  const W = 60;
  let best = around, bestD = Infinity;
  for (let k = -W; k <= W; k++) {
    const i = (((around + k) % N) + N) % N;
    const p = TRACK.pts[i];
    const dd = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (dd < bestD) { bestD = dd; best = i; }
  }
  // Kalau jauh sekali dari jendela (mis. motong rumput / teleport staging), scan penuh sekali.
  if (bestD > 100 * 100) {
    for (let i = 0; i < N; i += 2) {
      const p = TRACK.pts[i];
      const dd = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
      if (dd < bestD) { bestD = dd; best = i; }
    }
  }
  return { idx: best, dist: Math.sqrt(bestD) };
}

// Jarak lateral (bertanda) dari centerline pada sample idx.
export function lateral(x, y, idx) {
  const p = TRACK.pts[((idx % N) + N) % N];
  return (x - p.x) * -p.ty + (y - p.y) * p.tx;
}

export function onBoost(d) {
  const L = TRACK.length;
  const dd = ((d % L) + L) % L;
  return dd >= BOOST_PAD.d0 && dd <= BOOST_PAD.d1;
}

// Di dalam strip shortcut tanah? (jarak titik ke segmen < w/2)
export function onShortcut(x, y) {
  const { ax, ay, bx, by, w } = SHORTCUT;
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = ((x - ax) * dx + (y - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const px = ax + dx * t, py = ay + dy * t;
  return Math.hypot(x - px, y - py) < w / 2;
}

// Kecepatan aman maksimum dari kurvatura di depan (px/s).
// v2: pakai laju belok MAKSIMUM lokal di jendela (bukan rata-rata) —
// tikungan tajam pendek (chicane, keluar bridge) punya spike laju belok
// yang hilang kalau dirata-rata, padahal mobil harus melambat sampai ke
// kecepatan spike itu supaya tetap di aspal.
export function cornerSpeedAt(d, lookAhead) {
  const TAU = Math.PI * 2;
  const steps = 12;
  const ds = lookAhead / steps;
  let prev = null, maxRate = 0;
  for (let k = 0; k <= steps; k++) {
    const p = pointAt(d + (lookAhead * k) / steps);
    const a = Math.atan2(p.ty, p.tx);
    if (prev !== null) {
      let dd = a - prev;
      while (dd > Math.PI) dd -= TAU;
      while (dd < -Math.PI) dd += TAU;
      maxRate = Math.max(maxRate, Math.abs(dd) / ds);
    }
    prev = a;
  }
  const curv = maxRate;
  if (curv < 1e-5) return 9999;
  // Batas ganda: percepatan lateral DAN laju yaw. Cap yaw 2.1: yaw nyata
  // mobil di kecepatan tikungan hanya ~1.9-2.2 rad/s (setir melemah di
  // kecepatan tinggi).
  return Math.min(Math.sqrt(800 / curv), 2.1 / curv);
}

// Dekorasi deterministik: pohon + bangunan pasar + ombak (seed tetap).
export function decorations() {
  const rng = mulberry32(20261202);
  const trees = [];
  for (let i = 0; i < 90; i++) {
    const x = 60 + rng() * (WORLD.w - 120), y = 60 + rng() * (WORLD.h - 120);
    const n = nearestIndex(x, y, 0);
    if (n.dist < TRACK_HALF + 55) continue; // jangan di atas aspal
    if (x < 175) continue; // laut/pasir kiri
    if (x > 60 && x < 360 && y > 120 && y < 660) continue; // laguna
    if (onShortcut(x, y)) continue;
    trees.push({ x, y, r: 9 + rng() * 9 });
  }
  const waves = [];
  for (let i = 0; i < 26; i++) waves.push({ x: 18 + rng() * 130, y: 40 + rng() * (WORLD.h - 80), len: 26 + rng() * 46, ph: rng() * 6.28 });
  const lagoonWaves = [];
  for (let i = 0; i < 10; i++) lagoonWaves.push({ x: 90 + rng() * 220, y: 160 + rng() * 440, len: 22 + rng() * 30, ph: rng() * 6.28 });
  const stalls = [
    { x: 2260, y: 900, w: 46, h: 30, c: '#dc2626' },
    { x: 2290, y: 1010, w: 40, h: 28, c: '#f59e0b' },
    { x: 2252, y: 1120, w: 44, h: 30, c: '#059669' },
    { x: 2320, y: 800, w: 38, h: 26, c: '#7c3aed' },
  ];
  return { trees, waves, lagoonWaves, stalls };
}
export const DECO = decorations();
export { TRACK_HALF };
