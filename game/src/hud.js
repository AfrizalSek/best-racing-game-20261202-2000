// HUD: posisi, lap, waktu, speed, minimap, boost, countdown, menu, hasil.
// Semua digambar di canvas supaya ikut ke screenshot.

import { VIEW, WORLD, LAPS, KMH, CARS } from './config.js';
import { TRACK, pointAt } from './track.js';
import { raceOrder } from './cars.js';

function fmt(t) {
  if (!t || t <= 0) return '--:--.---';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(3)}`;
}

export function drawHud(ctx, g) {
  const W = VIEW.w, H = VIEW.h;
  const player = g.cars.find((c) => c.isPlayer);
  const order = raceOrder(g.cars);
  const pos = order.indexOf(player) + 1;

  // Panel posisi kiri atas.
  panel(ctx, 14, 12, 168, 92);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(`${pos}/${g.cars.length}`, 26, 58);
  ctx.fillStyle = '#e5e7eb';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(LAPS, player.lap + 1)}/${LAPS}`, 28, 88);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(player.def.name.toUpperCase(), 96, 34);

  // Waktu tengah atas.
  ctx.fillStyle = 'rgba(17,24,39,0.72)';
  ctx.fillRect(W / 2 - 150, 12, 300, 46);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(fmt(g.raceTime), W / 2, 44);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#a7f3d0';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`BEST LAP ${fmt(player.bestLap)}`, W / 2 - 138, 76);

  // Minimap kanan atas: bentuk track + dot mobil + garis finis.
  // Mode sentuh: geser kiri 100px supaya tidak ketutup tombol MIRING,
  // dan panel speed diangkat (lihat lift) supaya tidak ketutup bar sentuh.
  const lift = g.input.usingTouch ? 140 : 0;
  drawMinimap(ctx, g, g.input.usingTouch ? W - 316 : W - 216, 12, 202, 128);

  // Speed kanan bawah (diangkat di mode sentuh: bar tombol menumpuk di
  // atas 76px bawah canvas, panel harus berakhir di atas tombol).
  ctx.fillStyle = 'rgba(17,24,39,0.72)';
  ctx.fillRect(W - 218, H - 96 - lift, 204, 82);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(player.speed * KMH)}`, W - 84, H - 34 - lift);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = '#facc15';
  ctx.fillText('km/h', W - 28, H - 34 - lift);
  ctx.textAlign = 'left';
  // Indikator boost.
  if (player.boosting > 0) {
    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('BOOST!', W - 204, H - 104 - lift);
  } else if (player.offTrack) {
    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('RUMPUT — LAMBAT', W - 204, H - 104 - lift);
  } else if (player.onDirt) {
    ctx.fillStyle = '#d97706';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('SHORTCUT TANAH', W - 204, H - 104 - lift);
  }

  // Pesan scrape.
  if (player.scrapeFlash > 0) {
    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SCRAPE!', W / 2, H - 130 - lift);
    ctx.textAlign = 'left';
  }

  // Speed lines di tepi saat cepat.
  const spd = player.speed;
  if (spd > 380 && g.phase === 'race') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    const n = Math.floor((spd - 380) / 22);
    for (let i = 0; i < n; i++) {
      const y = ((i * 97 + Math.floor(g.t * 900)) % 720);
      const len = 26 + ((i * 53) % 40);
      ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(8 + len, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(W - 8, y); ctx.lineTo(W - 8 - len, y); ctx.stroke();
    }
  }

  // Lampu countdown.
  if (g.phase === 'countdown') {
    const step = g.countdown; // 3,2,1,0(GO)
    ctx.fillStyle = 'rgba(17,24,39,0.66)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('SIRKUIT PESISIR NUSANTARA', W / 2, 168);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#facc15';
    ctx.fillText(`${player.def.name}  •  ${LAPS} LAP  •  6 MOBIL`, W / 2, 204);
    for (let i = 0; i < 3; i++) {
      const on = step === 0 ? i < 3 : i < 3 - step;
      const lit = step === 0 ? '#22c55e' : i === 3 - step ? '#ef4444' : '#374151';
      ctx.fillStyle = on || i === 3 - step ? lit : '#374151';
      ctx.beginPath(); ctx.arc(W / 2 - 90 + i * 90, 320, 38, 0, 6.283); ctx.fill();
      ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.fillStyle = step === 0 ? '#22c55e' : '#f8fafc';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillText(step === 0 ? 'GO!' : `${step}`, W / 2, 470);
    ctx.textAlign = 'left';
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(17,24,39,0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(250,204,21,0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawMinimap(ctx, g, x, y, w, h) {
  panel(ctx, x, y, w, h);
  const sx = w / WORLD.w, sy = h / WORLD.h;
  const s = Math.min(sx, sy) * 0.92;
  const ox = x + (w - WORLD.w * s) / 2, oy = y + (h - WORLD.h * s) / 2;
  ctx.strokeStyle = '#9ca3af';
  ctx.lineWidth = 5;
  ctx.beginPath();
  const pts = TRACK.pts;
  ctx.moveTo(ox + pts[0].x * s, oy + pts[0].y * s);
  for (let i = 4; i < pts.length; i += 4) ctx.lineTo(ox + pts[i].x * s, oy + pts[i].y * s);
  ctx.closePath();
  ctx.stroke();
  // Garis finis di minimap.
  const f = TRACK.pts[0];
  ctx.fillStyle = '#facc15';
  ctx.fillRect(ox + f.x * s - 4, oy + f.y * s - 4, 8, 8);
  for (const c of g.cars) {
    ctx.fillStyle = c.isPlayer ? '#facc15' : c.def.color;
    ctx.beginPath();
    ctx.arc(ox + c.x * s, oy + c.y * s, c.isPlayer ? 6 : 4, 0, 6.283);
    ctx.fill();
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.fillStyle = '#e5e7eb';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('MINIMAP', x + 6, y + h - 6);
}

// Menu pilih mobil.
export function drawMenu(ctx, g) {
  const W = VIEW.w, H = VIEW.h;
  ctx.fillStyle = '#0b3d5c';
  ctx.fillRect(0, 0, W, H);
  // Laut + pantai di latar menu.
  ctx.fillStyle = '#1d6fb8';
  ctx.fillRect(0, 0, W, 300);
  ctx.fillStyle = '#e8d29a';
  ctx.fillRect(0, 300, W, 26);
  ctx.fillStyle = '#3f7d3a';
  ctx.fillRect(0, 326, W, H - 326);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('SIRKUIT PESISIR', W / 2, 108);
  ctx.fillText('NUSANTARA', W / 2, 172);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Top-down circuit racer  •  3 lap  •  6 mobil  •  track 2x lebih panjang + Jembatan Kayu  •  kamera berputar mengikuti mobil  •  rem awal = menang tikungan', W / 2, 216);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('PILIH MOBILMU  (klik / tekan 1-2-3)', W / 2, 282);
  for (let i = 0; i < 3; i++) {
    const c = CARS[i];
    const x = W / 2 - 500 + i * 340, y = 305, w = 320, h = 220;
    ctx.fillStyle = g.choice === i ? 'rgba(250,204,21,0.28)' : 'rgba(17,24,39,0.72)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = g.choice === i ? '#facc15' : '#9ca3af';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    // Siluet mobil top-down: bodi + kabin + spoiler.
    ctx.fillStyle = c.color;
    ctx.fillRect(x + 40, y + 22, 240, 46);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 125, y + 33, 70, 24);
    ctx.fillStyle = c.dark;
    ctx.fillRect(x + 34, y + 22, 8, 46);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(c.name, W / 2 - 500 + i * 340 + 160, y + 108);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#e5e7eb';
    ctx.fillText(`Top ${Math.round(c.top * KMH)} km/h  •  Aksel ${c.accel}  •  Grip ${c.grip}`, W / 2 - 500 + i * 340 + 160, y + 138);
    ctx.font = '15px system-ui, sans-serif';
    wrapText(ctx, c.desc, W / 2 - 500 + i * 340 + 160, y + 164, 290, 19);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`[${i + 1}]`, W / 2 - 500 + i * 340 + 160, y + 208);
  }
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('SPASI / KETUK UNTUK MULAI BALAPAN', W / 2, 576);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#d1d5db';
  ctx.fillText('W/↑ gas  •  S/↓ rem  •  A D / ← → setir  •  R reset ke track  •  P jeda  •  M suara  •  Boost pad hijau sebelum chicane, shortcut tanah memotong chicane', W / 2, 610);
  ctx.textAlign = 'left';
}

function wrapText(ctx, text, cx, y, maxW, lh) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, cx, yy); yy += lh; line = w;
    } else line = test;
  }
  if (line) ctx.fillText(line, cx, yy);
}

// Panel hasil finish.
export function drawResults(ctx, g) {
  const W = VIEW.w, H = VIEW.h;
  const player = g.cars.find((c) => c.isPlayer);
  const order = raceOrder(g.cars);
  const pos = order.indexOf(player) + 1;
  ctx.fillStyle = 'rgba(17,24,39,0.78)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText(pos === 1 ? 'JUARA 1!' : `FINISH — POSISI ${pos}/${g.cars.length}`, W / 2, 150);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`Waktu total  ${fmt(g.raceTime)}`, W / 2, 226);
  ctx.fillText(`Best lap  ${fmt(player.bestLap)}`, W / 2, 276);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = '#d1d5db';
  let yy = 330;
  for (let i = 0; i < order.length; i++) {
    const c = order[i];
    const t = c.finished ? fmt(c.finishTime) : '—';
    ctx.fillStyle = c.isPlayer ? '#facc15' : '#e5e7eb';
    ctx.fillText(`${i + 1}. ${c.def.name}${c.isPlayer ? '  (KAMU)' : ''}   ${t}`, W / 2, yy);
    yy += 34;
  }
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('SPASI / KETUK — BALAPAN LAGI', W / 2, yy + 24);
  ctx.textAlign = 'left';
}

// Overlay jeda.
export function drawPaused(ctx) {
  const W = VIEW.w, H = VIEW.h;
  ctx.fillStyle = 'rgba(17,24,39,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('JEDA', W / 2, 330);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Ketuk / tekan P untuk lanjut', W / 2, 380);
  ctx.textAlign = 'left';
}

export { fmt };
