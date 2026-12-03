// Render: dunia top-down — laut + pasir, aspal, kerb, garis finis,
// boost pad, shortcut tanah, pasar, pohon, mobil, efek.

import { TRACK_HALF, WORLD } from './config.js';
import { TRACK, FINISH, BOOST_PAD, SHORTCUT, DECO, LAGOON, BRIDGE_F0, BRIDGE_F1, pointAt } from './track.js';

function drawTrackPath(ctx, width) {
  ctx.beginPath();
  const pts = TRACK.pts;
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

function checker(ctx, x, y, w, h, n) {
  const cw = w / n, ch = h / 2;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 2; j++) {
      ctx.fillStyle = (i + j) % 2 === 0 ? '#111827' : '#f8fafc';
      ctx.fillRect(x + i * cw, y + j * ch, cw, ch);
    }
  }
}

export function drawWorld(ctx, cam, fx, t) {
  // Latar: rumput.
  ctx.fillStyle = '#3f7d3a';
  ctx.fillRect(cam.x - 40, cam.y - 40, cam.w + 80, cam.h + 80);

  // Laut (kiri) + pasir pantai.
  ctx.fillStyle = '#1d6fb8';
  ctx.fillRect(cam.x - 40, cam.y - 40, Math.max(0, 178 - (cam.x - 40)), cam.h + 80);
  ctx.fillStyle = '#e8d29a';
  ctx.fillRect(172, cam.y - 40, 34, cam.h + 80);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (const wv of DECO.waves) {
    if (wv.y < cam.y - 30 || wv.y > cam.y + cam.h + 30) continue;
    ctx.beginPath();
    ctx.moveTo(wv.x, wv.y + Math.sin(t * 1.2 + wv.ph) * 3);
    ctx.quadraticCurveTo(wv.x + wv.len / 2, wv.y - 6 + Math.sin(t * 1.2 + wv.ph) * 3, wv.x + wv.len, wv.y + Math.sin(t * 1.2 + wv.ph) * 3);
    ctx.stroke();
  }
  ctx.fillStyle = '#f4e3b2';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.save();
  ctx.translate(96, cam.y + cam.h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('L A U T   J A W A', -70, 0);
  ctx.restore();

  // Laguna + Jembatan Kayu (kiri-atas): air di bawah, dek kayu di tepi aspal.
  ctx.fillStyle = '#2b7fb8';
  ctx.fillRect(LAGOON.x, LAGOON.y, LAGOON.w, LAGOON.h);
  ctx.fillStyle = '#e8d29a';
  ctx.fillRect(LAGOON.x - 6, LAGOON.y, 10, LAGOON.h);
  ctx.fillRect(LAGOON.x + LAGOON.w - 4, LAGOON.y, 10, LAGOON.h);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (const wv of DECO.lagoonWaves) {
    if (wv.y < cam.y - 30 || wv.y > cam.y + cam.h + 30) continue;
    ctx.beginPath();
    ctx.moveTo(wv.x, wv.y + Math.sin(t * 1.2 + wv.ph) * 3);
    ctx.quadraticCurveTo(wv.x + wv.len / 2, wv.y - 6 + Math.sin(t * 1.2 + wv.ph) * 3, wv.x + wv.len, wv.y + Math.sin(t * 1.2 + wv.ph) * 3);
    ctx.stroke();
  }
  ctx.fillStyle = '#5b3a1e';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('JEMBATAN KAYU', 390, 320);
  // Dek kayu: garis cokelat lebar di bawah aspal sepanjang laguna.
  ctx.strokeStyle = '#8b5a2b';
  ctx.lineCap = 'round';
  ctx.lineWidth = TRACK_HALF * 2 + 18;
  ctx.beginPath();
  {
    const L = TRACK.length;
    const a = pointAt(L * BRIDGE_F0);
    ctx.moveTo(a.x, a.y);
    const steps = Math.max(2, Math.floor(((BRIDGE_F1 - BRIDGE_F0) * L) / 14));
    for (let i = 1; i <= steps; i++) {
      const p = pointAt(L * BRIDGE_F0 + ((BRIDGE_F1 - BRIDGE_F0) * L * i) / steps);
      ctx.lineTo(p.x, p.y);
    }
  }
  ctx.stroke();

  // Shortcut tanah (di bawah aspal, di atas rumput).
  ctx.strokeStyle = '#a97c50';
  ctx.lineCap = 'round';
  ctx.lineWidth = SHORTCUT.w;
  ctx.beginPath();
  ctx.moveTo(SHORTCUT.ax, SHORTCUT.ay);
  ctx.lineTo(SHORTCUT.bx, SHORTCUT.by);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(SHORTCUT.ax, SHORTCUT.ay);
  ctx.lineTo(SHORTCUT.bx, SHORTCUT.by);
  ctx.stroke();
  ctx.fillStyle = '#5b3a1e';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('SHORTCUT TANAH — grip rendah!', 2140, 1330);

  // Aspal: tepi putih, badan gelap, garis tengah putus-putus.
  ctx.strokeStyle = '#e5e7eb';
  drawTrackPath(ctx, TRACK_HALF * 2 + 10);
  ctx.strokeStyle = '#374151';
  drawTrackPath(ctx, TRACK_HALF * 2);
  ctx.strokeStyle = '#facc15';
  ctx.setLineDash([26, 30]);
  drawTrackPath(ctx, 3);
  ctx.setLineDash([]);

  // Kerb merah-putih di hairpin (f~0.40) + chicane (f~0.23-0.28).
  kerb(ctx, 0.39, 0.44, '#dc2626');
  kerb(ctx, 0.44, 0.47, '#f8fafc');
  kerb(ctx, 0.22, 0.26, '#dc2626');
  kerb(ctx, 0.26, 0.30, '#f8fafc');

  // Boost pad: panah hijau di aspal.
  const bp = pointAt((BOOST_PAD.d0 + BOOST_PAD.d1) / 2);
  ctx.save();
  ctx.translate(bp.x, bp.y);
  ctx.rotate(Math.atan2(bp.ty, bp.tx));
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.moveTo(44, 0); ctx.lineTo(8, -26); ctx.lineTo(8, -10); ctx.lineTo(-34, -10);
  ctx.lineTo(-34, 10); ctx.lineTo(8, 10); ctx.lineTo(8, 26); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#bbf7d0'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('BOOST', bp.x - 26, bp.y - 52);

  // Garis finis: papan catur melintang + label.
  const f = TRACK.pts[0];
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(Math.atan2(f.ty, f.tx));
  checker(ctx, -8, -TRACK_HALF, 16, TRACK_HALF * 2, 4);
  ctx.restore();
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('FINISH', f.x - 28, f.y - TRACK_HALF - 12);

  // Pasar: kios kecil di chicane.
  for (const s of DECO.stalls) {
    ctx.fillStyle = s.c;
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(s.x - 3, s.y - 8, s.w + 6, 9);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillText('PASAR', s.x + 4, s.y + 18);
  }

  // Pohon (hanya yang di layar).
  for (const tr of DECO.trees) {
    if (tr.x < cam.x - 30 || tr.x > cam.x + cam.w + 30 || tr.y < cam.y - 30 || tr.y > cam.y + cam.h + 30) continue;
    ctx.fillStyle = '#166534';
    ctx.beginPath(); ctx.arc(tr.x, tr.y, tr.r, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.arc(tr.x - 3, tr.y - 3, tr.r * 0.62, 0, 6.283); ctx.fill();
  }

  // Jejak ban.
  ctx.fillStyle = 'rgba(17,24,39,0.5)';
  for (const s of fx.skids) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    ctx.globalAlpha = Math.max(0, s.life) * 0.5;
    ctx.fillRect(-14, -3, 28, 6);
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // Asap drift.
  for (const p of fx.smoke) {
    ctx.fillStyle = `rgba(226,232,240,${Math.max(0, p.life) * 0.55})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
  }
  // Percikan.
  for (const p of fx.sparks) {
    ctx.fillStyle = `rgba(251,191,36,${Math.max(0, p.life) * 2.4})`;
    ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
  }
}

function kerb(ctx, f0, f1, color) {
  const L = TRACK.length;
  const a = pointAt(L * f0);
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(a.x - a.ty * (TRACK_HALF + 2), a.y + a.tx * (TRACK_HALF + 2));
  // Ikuti centerline kasar di antara kedua titik (sample tiap 12px).
  const steps = Math.max(2, Math.floor(((f1 - f0) * L) / 14));
  for (let i = 1; i <= steps; i++) {
    const p = pointAt(L * f0 + ((f1 - f0) * L * i) / steps);
    ctx.lineTo(p.x - p.ty * (TRACK_HALF + 2), p.y + p.tx * (TRACK_HALF + 2));
  }
  ctx.stroke();
}

// Satu mobil top-down: bodi + kabin + spoiler + roda + lampu.
// rot: sudut putar kamera — label KAMU di-counter-rotate supaya tetap tegak
// di layar (bodi mobil ikut dunia, label tidak).
export function drawCar(ctx, car, rot = 0) {
  const d = car.def;
  const L = d.len, W = d.wid;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  // Bayangan.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(2, 3, L / 2 + 2, W / 2 + 3, 0, 0, 6.283); ctx.fill();
  // Roda (depan ikut setir visual).
  ctx.fillStyle = '#111827';
  const steerA = (car.steerVis || 0) * 0.35;
  wheel(ctx, L * 0.32, -W / 2 - 2, steerA);
  wheel(ctx, L * 0.32, W / 2 + 2, steerA);
  wheel(ctx, -L * 0.32, -W / 2 - 2, 0);
  wheel(ctx, -L * 0.32, W / 2 + 2, 0);
  // Bodi.
  ctx.fillStyle = d.color;
  roundRect(ctx, -L / 2, -W / 2, L, W, 7);
  ctx.fill();
  ctx.strokeStyle = d.dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Moncong + kap.
  ctx.fillStyle = d.accent;
  ctx.beginPath();
  ctx.moveTo(L / 2, -W / 2 + 5); ctx.lineTo(L / 2 + 4, 0); ctx.lineTo(L / 2, W / 2 - 5);
  ctx.closePath(); ctx.fill();
  // Kabin.
  ctx.fillStyle = '#0f172a';
  roundRect(ctx, -L * 0.12, -W * 0.32, L * 0.34, W * 0.64, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(147,197,253,0.7)';
  roundRect(ctx, -L * 0.05, -W * 0.26, L * 0.16, W * 0.52, 3);
  ctx.fill();
  // Spoiler (bila ada).
  if (d.spoiler) {
    ctx.fillStyle = d.dark;
    ctx.fillRect(-L / 2 - 5, -W / 2 - 1, 6, W + 2);
  }
  // Ciri khas per mobil (siluet makin beda dari atas):
  if (d.id === 'komodo') {
    // GT panjang: strip ganda + spoiler lebar.
    ctx.fillStyle = d.accent;
    ctx.fillRect(-L * 0.30, -W / 2 + 3, L * 0.55, 3);
    ctx.fillRect(-L * 0.30, W / 2 - 6, L * 0.55, 3);
    ctx.fillStyle = d.dark;
    ctx.fillRect(-L / 2 - 7, -W / 2 - 4, 4, W + 8);
  } else if (d.id === 'bajaj') {
    // Bajaj kotak: kabin besar hampir selebar bodi + atap.
    ctx.fillStyle = '#0f172a';
    roundRect(ctx, -L * 0.18, -W * 0.44, L * 0.42, W * 0.88, 4);
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.fillRect(-L * 0.10, -W * 0.30, L * 0.20, W * 0.60);
  } else if (d.id === 'kancil') {
    // Kancil ramping: sirip belakang + strip tengah.
    ctx.fillStyle = d.dark;
    ctx.beginPath();
    ctx.moveTo(-L / 2 + 2, 0); ctx.lineTo(-L / 2 - 8, -W * 0.28); ctx.lineTo(-L / 2 - 8, W * 0.28);
    ctx.closePath(); ctx.fill();
  }
  // Nomor / strip khas.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-L * 0.28, -2, L * 0.2, 4);
  ctx.restore();
  // Label player: tegak di layar walau kamera berputar.
  if (car.isPlayer) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(-rot);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('KAMU', -18, -W / 2 - 10);
    ctx.restore();
  }
  // Kilau boost.
  if (car.boosting > 0) {
    ctx.strokeStyle = 'rgba(34,197,94,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(car.x, car.y, L * 0.72, 0, 6.283); ctx.stroke();
  }
}

function wheel(ctx, x, y, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillRect(-6, -3, 12, 6);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
