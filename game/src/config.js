// Sirkuit Pesisir Nusantara — config: semua konstanta game di satu tempat.
// Canvas 2D polos, tanpa dependensi. Dunia 2600x1700, track lebar 90px.

export const WORLD = { w: 2600, h: 1700 };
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
    top: 320, accel: 280, brake: 740, grip: 0.92, steer: 2.9, len: 54, wid: 22,
    spoiler: true, desc: 'Panjang + rendah, spoiler besar. Top speed tertinggi — raja straight, berat di hairpin.',
  },
  {
    id: 'bajaj', name: 'Bajaj Turbo', color: '#f5b301', dark: '#92400e', accent: '#fef08a',
    top: 255, accel: 400, brake: 800, grip: 0.95, steer: 3.3, len: 38, wid: 26,
    spoiler: false, desc: 'Pendek + lebar, kotak tanpa spoiler. Akselerasi tertinggi — melesat keluar tikungan.',
  },
  {
    id: 'kancil', name: 'Kancil Drift', color: '#db2777', dark: '#831843', accent: '#fbcfe8',
    top: 285, accel: 310, brake: 720, grip: 0.78, steer: 3.5, len: 46, wid: 21,
    spoiler: true, desc: 'Ramping pink, setir paling tajam. Grip rendah = drift panjang, stabil di chicane.',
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
  rollFric: 120,       // gesek gelinding (px/s^2) saat gas+rem lepas: mobil berhenti ~3 dtk dari top speed
  offTop: 0.40,        // pengali top speed di rumput (fix nancep: 0.20 -> 0.40; 0.45 bikin gas-terus hampir gratis)
  offAccel: 0.6,       // pengali akselerasi di rumput (fix nancep: 0.28 -> 0.6)
  offGrip: 0.7,        // pengali grip di rumput (fix nancep: 0.45 -> 0.7)
  dirtTop: 0.62,       // shortcut tanah
  dirtGrip: 0.6,
  boostTop: 1.22,      // pengali top speed saat boost
  boostAccel: 1.6,
  boostTime: 1.5,
  cornerLat: 800,      // percepatan lateral maks sebelum understeer (px/s^2)
  scrapeSlow: 0.5,      // pengali speed saat menyerempet dinding (v2: 0.6; gas-terus nempel dinding harus rugi)
  collidePush: 130,    // dorong tabrakan antar mobil
};
