// Effects: jejak ban, asap drift, percikan scrape, speed lines, getar kamera.
// Semua partikel deterministik di shot (seed tetap); di live play pakai umur saja.

import { mulberry32 } from './config.js';

export function makeEffects() {
  return {
    skids: [],   // {x,y,angle,life}
    smoke: [],   // {x,y,vx,vy,r,life,max}
    sparks: [],  // {x,y,vx,vy,life}
    shake: 0,    // 0..1, meluruh
    rng: mulberry32(777),
  };
}

export function effectsApi(fx) {
  return {
    skid(x, y, angle) {
      if (fx.skids.length > 420) fx.skids.shift();
      fx.skids.push({ x, y, angle, life: 1 });
    },
    smoke(x, y) {
      if (fx.smoke.length > 90) return;
      const r = fx.rng;
      fx.smoke.push({ x, y, vx: (r() - 0.5) * 26, vy: (r() - 0.5) * 26, r: 6 + r() * 8, life: 1, max: 1 });
    },
    spark(x, y) {
      const r = fx.rng;
      for (let i = 0; i < 5; i++) {
        fx.sparks.push({ x, y, vx: (r() - 0.5) * 260, vy: (r() - 0.5) * 260, life: 0.4 });
      }
      fx.shake = Math.min(1, fx.shake + 0.55);
    },
    scrape() { fx.shake = Math.min(1, fx.shake + 0.35); },
  };
}

export function stepEffects(fx, dt) {
  for (const s of fx.skids) s.life -= dt * 0.12;
  fx.skids = fx.skids.filter((s) => s.life > 0);
  for (const p of fx.smoke) {
    p.life -= dt * 1.4; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 16;
  }
  fx.smoke = fx.smoke.filter((p) => p.life > 0);
  for (const p of fx.sparks) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  fx.sparks = fx.sparks.filter((p) => p.life > 0);
  fx.shake = Math.max(0, fx.shake - dt * 2.2);
}

// Offset getar kamera (px layar), dari fx.shake.
export function shakeOffset(fx, t) {
  if (fx.shake <= 0.01) return { x: 0, y: 0 };
  const s = fx.shake * 7;
  return { x: Math.sin(t * 91) * s, y: Math.cos(t * 113) * s };
}
