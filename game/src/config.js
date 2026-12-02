// Sirkuit Pesisir Nusantara — config: semua konstanta game di satu tempat.
// Canvas 2D polos, tanpa dependensi. Dunia 1760x1080, track lebar 90px.

export const WORLD = { w: 1760, h: 1080 };
export const VIEW = { w: 1280, h: 720 };
export const TRACK_HALF = 45;
export const LAPS = 3;
export const RACERS = 6;
export const KMH = 0.28; // px/s -> km/h tampil

// RNG deterministik (mulberry32) — semua visual acak pakai seed, bukan Math.random.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const CARS = [
  {
    id: 'komodo', name: 'Komodo GT', color: '#0e9e6e', dark: '#065f46', accent: '#a7f3d0',
    top: 520, accel: 340, brake: 760, grip: 0.90, steer: 3.0, len: 48, wid: 23,
    spoiler: true, desc: 'Top speed tertinggi — raja straight, hati-hati di hairpin.',
  },
  {
    id: 'bajaj', name: 'Bajaj Turbo', color: '#f5b301', dark: '#92400e', accent: '#fef08a',
    top: 440, accel: 430, brake: 780, grip: 0.93, steer: 3.15, len: 42, wid: 24,
    spoiler: false, desc: 'Akselerasi tertinggi — melesat keluar tikungan, top speed rendah.',
  },
  {
    id: 'kancil', name: 'Kancil Drift', color: '#ea7a1e', dark: '#7c2d12', accent: '#fed7aa',
    top: 480, accel: 370, brake: 740, grip: 0.82, steer: 3.3, len: 45, wid: 22,
    spoiler: true, desc: 'Grip/drift kuat — belok tajam sambil sliding, stabil di chicane.',
  },
];

export const AI_COLORS = [
  { color: '#2563eb', dark: '#1e3a8a', accent: '#bfdbfe', len: 46, wid: 22, spoiler: true },
  { color: '#dc2626', dark: '#7f1d1d', accent: '#fecaca', len: 44, wid: 23, spoiler: false },
  { color: '#7c3aed', dark: '#4c1d95', accent: '#ddd6fe', len: 47, wid: 22, spoiler: true },
  { color: '#0891b2', dark: '#164e63', accent: '#a5f3fc', len: 43, wid: 24, spoiler: false },
  { color: '#e11d48', dark: '#881337', accent: '#fecdd3', len: 45, wid: 22, spoiler: true },
];

// Fisika: angka yang membuat rem awal di hairpin/chicane benar-benar membayar.
export const PHYS = {
  drag: 0.12,          // hambat udara proporsional kecepatan
  offTop: 0.30,        // pengali top speed di rumput
  offAccel: 0.35,      // pengali akselerasi di rumput
  offGrip: 0.45,       // pengali grip di rumput
  dirtTop: 0.62,       // shortcut tanah
  dirtGrip: 0.6,
  boostTop: 1.22,      // pengali top speed saat boost
  boostAccel: 1.6,
  boostTime: 1.5,
  cornerLat: 800,      // percepatan lateral maks sebelum understeer (px/s^2)
  scrapeSlow: 0.7,      // pengali speed saat menyerempet dinding
  collidePush: 130,    // dorong tabrakan antar mobil
};
