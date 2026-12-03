# Sirkuit Pesisir Nusantara

[![best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/AfrizalSek/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/AfrizalSek/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

Top-down circuit racer di sirkuit pesisir Indonesia — dibuat untuk [best-racing-game-20261202-2000](https://make.fun/bounty/best-racing-game-20261202-2000) ($100, 50 tempat, gratis). Canvas 2D polos, tanpa dependensi, semua suara disintesis WebAudio.

**v2** (3 Des 2026, untuk R3): track ~2x lebih panjang (5.990 px vs 3.519 px di v1, lap ~19-21 dtk vs ~8-9 dtk) + seksi baru **Jembatan Kayu** di atas laguna, mobil makin beda (siluet + handling). v1 tersubmit 3 Des 03:33 WIB (01a23876, R1 rank 4.221, R2 rank 5.516). **Fix 5 temuan main-test HP 3 Des 17:44-17:48 WIB** (head di bawah): kamera chase berputar, top speed -20-25%, rumput lebih pemaaf + tombol RESET, mobil berhenti saat gas dilepas, tampilan lebih besar. **Fix kecepatan 3 Des ~22:00 WIB** (perintah Ahmad 21:54 WIB "speed gass nya terlalu kencang"): top speed -25% lagi (Komodo 430→320, Bajaj 340→255, Kancil 380→285), uji rem diulang sampai lolos.

## Main

Buka `game/index.html` lewat server statis (`node serve.ts` → http://localhost:8080), atau mainkan file tunggal `sirkuit-pesisir-v2-play.html`.

1. **Pilih mobil** (klik / tombol 1-2-3) — makin beda di v2:
   - **Komodo GT** (hijau zamrud, panjang + rendah 54×22, spoiler besar) — top speed 320 (tertinggi), aksel 280, grip 0,92, setir 2,9. Raja straight, berat di hairpin.
   - **Bajaj Turbo** (kuning, pendek + lebar 38×26, kotak tanpa spoiler) — top speed 255, aksel 400 (tertinggi), grip 0,95, setir 3,3. Melesat keluar tikungan.
   - **Kancil Drift** (pink, ramping 46×21, sirip belakang) — top speed 285, aksel 310, grip 0,78 (terendah = drift panjang), setir 3,5 (tertajam). Stabil di chicane.
2. **Lampu 3-2-1-GO**, lalu balapan **3 lap lawan 5 AI** di track yang bentuknya diingat: S-curve pantai di kiri-bawah, **Jembatan Kayu** di atas laguna kiri-atas, hairpin tanjakan di atas-kanan, chicane pasar di kanan-bawah.
3. **Rem awal membayar**: masuk hairpin/chicane/bridge terlalu cepat = understeer, meluncur lebar ke rumput (0,40x top speed) + nempel dinding. Rem awal lalu gas keluar = lebih cepat — terukur di playtest (solo Komodo GT 1 lap: gas-terus 20,083 dtk vs rem-awal 19,883 dtk). Nancep rumput? Setir low-speed tetap berdaya + **tombol RESET / R** teleport ke centerline terdekat.
4. **Twist**: boost pad hijau di straight bawah sebelum chicane (boost 1,5 dtk tapi bikin susah belok) + shortcut tanah yang memotong chicane (lebih pendek, grip rendah).
5. **Finish**: panel hasil (posisi akhir, waktu total, best lap) + restart instan (Spasi/klik).

## Sistem

- **Fisika** (`physics.js`): kecepatan maju + steering yang melemah di kecepatan sangat tinggi, drift saat belok tajam (jejak ban + asap), rem kuat, off-track = grip + top speed turun (rumput 0,40x top, aksel 0,6x, grip 0,7x — cukup pemaaf untuk keluar, motong tikungan tetap rugi), **gesek gelinding 120 px/s²: mobil berhenti ~2,5 dtk setelah gas dilepas dari top 320** (tanpa ini drag kuadratik saja bikin mobil meluncur puluhan detik), setir low-speed punya otoritas minimum 0,35 (bisa belok keluar rumput dari diam), tabrakan antar mobil (dorong), dinding = pantul + percikan + `SCRAPE!` + getar kamera.
- **Kamera zona** (`camera.js`, `main.js` render): orientasi dunia terkuantisasi ke 4 arah zona track — bawah/timur, kanan/utara, atas/barat, kiri/selatan (batas f 0,213 / 0,395 / 0,711 / 0,940). Kamera DIAM selama mobil di satu zona; pindah hanya saat zona baru dilewati jelas (hysteresis 120 px — koreksi setir kecil / crash di jalur benar tidak memutar kamera), dengan transisi halus 0,4 dtk (smoothstep, jalur sudut terpendek). Mobil tetap berputar mengikuti heading-nya; yang dikunci hanya kamera. Zona dari tangen track yang dihaluskan (±30 sample), bukan heading mobil. RESET / start / staging shot menjepret kamera ke zona posisi (tanpa transisi). HUD + minimap + label KAMU tetap utara-atas/tegak. Zoom adaptif aspek viewport: HP landscape ~20:9 zoom ~1,10 (tampilan lebih besar), 16:9 tetap 0,9, portrait 0,77.
- **AI** (`ai.js`): ikuti racing line (waypoint centerline + offset lateral per mobil), target speed dari kurvatura di depan, rubber-band ringan ±6% supaya field tetap dekat. Pengemudi (AI + autopilot uji) pakai koreksi lateral (Stanley): pure-pursuit saja tidak mengoreksi offset lateral — velocity lag saat belok panjang mendorong mobil ke dinding sampai nempel 4-5 dtk.
- **Track** (`track.js`): Catmull-Rom closed loop 5.990 px (v1: 3.519 px), dunia 2600×1700. `cornerSpeedAt` pakai laju belok **maksimum** lokal (bukan rata-rata) + cap yaw 2,1 rad/s — target sesuai kemampuan belok nyata mobil; rata-rata menyembunyikan spike tikungan tajam pendek.
- **Feel**: speed lines di tepi layar, jejak ban, asap drift, getar kamera, lampu countdown, SFX mesin/skid/beep/finish + loop musik pentatonik (WebAudio, tanpa file audio).
- **HUD**: posisi besar, LAP x/3, waktu total, best lap, speed km/h, minimap track dengan dot mobil, indikator boost.
- **Kontrol sentuh (HP, landscape)**: joystick/setir + GAS + REM + **RESET** sebagai tombol layar menumpuk di atas canvas bawah (tidak mencadangkan strip — canvas pakai tinggi penuh viewport, tampilan lebih besar), auto-pause + lepas-semua-input saat blur/hidden/`lostpointercapture`, viewport tanpa pinch-zoom, canvas letterbox (tanpa stretch). Panel speed + minimap digeser di mode sentuh supaya tidak ketutup tombol. **Tombol MIRING** (kanan atas): putar tampilan 90 derajat jadi landscape bila penampil tidak memutar viewport saat HP diputar — ketuk lagi kembali tegak; best-effort fullscreen + kunci landscape, gagal pun mode putar-CSS tetap jalan.

## Kontrol

| Aksi | Keyboard | Sentuh |
| --- | --- | --- |
| Gas | W / ↑ | Tombol GAS |
| Rem | S / ↓ | Tombol REM |
| Setir | A D / ← → | Joystick / tombol ◀ ▶ |
| Reset ke track | R | Tombol RESET |
| Mulai / restart | Spasi | Ketuk |
| Pilih mobil | 1 / 2 / 3 | Ketuk kartu |
| Jeda | P | Otomatis saat blur |
| Putar landscape | — | Tombol MIRING (kanan atas) |
| Suara | M | — |

## Struktur

```
game/
  index.html
  src/
    config.js    konstanta + definisi 3 mobil + fisika
    track.js     Catmull-Rom closed loop 5.990 px, boost pad, shortcut, laguna + Jembatan Kayu, dekorasi
    cars.js      state mobil + urutan balapan
    physics.js   langkah fisika, drift, dinding, tabrakan
    ai.js        racing line + target speed + rubber-band
    input.js     keyboard + sentuh lewat satu state
    render.js    dunia + mobil
    hud.js       HUD, menu, hasil, minimap, countdown
    audio.js     synth WebAudio (mesin, skid, beep, musik)
    effects.js   jejak ban, asap, percikan, getar kamera
    shots.js     staging deterministik 4 screenshot
    main.js      state machine + loop
main.ts          salin game/ + screenshots/ ke /output, tulis dossier.json
serve.ts         server statis dev
screenshots/     4 screenshot staged (1280x720, ≤256 KiB)
```

## Verifikasi fix kecepatan (3 Des 2026 ~22:00 WIB, angka asli — perintah Ahmad "speed gass nya terlalu kencang, tolong dikurangi kecepatannya")

- Top speed -25%: Komodo GT 430→**320**, Bajaj Turbo 340→**255**, Kancil Drift 380→**285** (akselerasi tidak diubah); AI diskala sama (259/269/279). Ambang hukuman tikungan ngebut diskala ke top baru supaya rem awal tetap membayar: fade setir mulai 220 (dulu 300), ambang understeer 150 (dulu 250); ambang rem-paksa autopilot/AI 240 (dulu 380/320). Kamera zona, rumput+RESET, rolling friction, tampilan, tombol MIRING, touch TIDAK diubah.
- `makefun check --worktree` (kit CLI): **4 passed / 1 failed / 15 skipped** — failed hanya transcripts_present (normal sebelum bundle).
- Dossier 2x run: byte-identik, sha256 `2d28eebcda8c2f98c28d5950e005a6c718c171bf961844a55a29ab7edf92e47d`.
- Headless playtest (autopilot brake, ff=8): finish 3/3 lap, lap 20,717 / 19,283 / 19,583 dtk, total 59,583 dtk, posisi 1/6 (autopilot), 0 JS error. Lap 1 20,7 dtk termasuk start dari diam; lap jalan 19,3–19,6 dtk.
- **Uji rem (1 lap, solo, Komodo GT): gas-terus 20,083 dtk vs rem-awal 19,883 dtk — rem awal menang 0,200 dtk** (deterministik, gas repeat identik). Sweep faktor target rem autopilot: ×1,1 kalah 0,183 (over-braking), ×1,25 menang 0,117, ×1,35 menang 0,200, ×1,45 kalah 0,017 — dipakai ×1,35.
- **Uji lepas-GAS (browser, straight): dari 313 px/s berhenti 2,48 dtk, trace mulus 313→0** (rolling friction 120 px/s² tidak diubah).
- Touch emulation 844x390 landscape + 390x844 portrait: bar sentuh tampil, tap mulai → countdown → race, tahan GAS mobil bergerak + speed naik ke 274 px/s (lalu meluncur ke rumput tanpa setir — wajar, GAS saja), 0 error.
- Screenshot 4x BARU 1280x720 JPEG: 1-cover 45.467 B, 2-corner 53.812 B, 3-battle 53.494 B, 4-finish 53.640 B (semua ≤256 KiB). Cover 5/5 checklist (track + 4 mobil + LAP 2/3 + 3/6 + 78 km/h + garis finis + minimap); corner hairpin 44 km/h; battle Jembatan Kayu 71 km/h; finish panel (posisi 3/6, total 0:59.583, best 0:19.283).
- Single-file playable `sirkuit-pesisir-v2-play.html` (83.842 B): load 0 error, cover shot render (speed 280 = 78 km/h).
- Belum terverifikasi manusia: rasa kecepatan hanya bisa dinilai Ahmad sendiri di HP/laptop.

## Verifikasi fix kamera zona (3 Des 2026 ~21:15 WIB, angka asli — keluhan main-test laptop "kamera membuat saya pusing")

- `makefun check --worktree` (kit CLI): **4 passed / 1 failed / 15 skipped** — failed hanya transcripts_present (normal sebelum bundle).
- Dossier 2x run: byte-identik, sha256 `8a3e82136dfda118436bd3d75976085a43a5ff40400f7c1b62affbae6fb1de27`.
- Headless playtest (autopilot brake, ff=8): finish 3/3 lap, lap 18,833 / 16,483 / 16,450 dtk, total 51,767 dtk, posisi 1/6 (autopilot), 0 JS error — **identik dengan sebelum fix** (fisika tidak berubah).
- **Uji kamera (a) perubahan orientasi/lap: tepat 4x per lap** (kumulatif 4 / 8 / 12 di akhir lap 1/2/3), pindah di f 0,233 / 0,415 / 0,731 / 0,961 = batas mentah + hysteresis 120 px. Unit test (jalan sepanjang centerline): 4 pindah/lap, transisi 0,4 dtk.
- **Uji kamera (b) diam di lurusan: rotasi kamera 1 nilai unik selama mobil lurus di zona timur** (unit: idx 10–80, 0 pindah; browser: baseline 0,5 dtk + run rot-konstan terpanjang 0,6 dtk nyata ≈ 4,8 dtk sim).
- **Uji kamera (c) koreksi kecil tidak memutar kamera: heading digoyang +0,6 rad (~34°) → rotasi kamera 1 nilai unik selama 1,5 dtk; teleport 130 px ke rumput (offTrack true) → rotasi kamera 1 nilai unik selama 1,5 dtk, zona tetap 0.**
- **Uji rem (1 lap, solo, Komodo GT): gas-terus 17,433 dtk vs rem-awal 17,283 dtk — rem awal menang 0,150 dtk** (gas repeat identik 17,433) — sama seperti sebelum fix.
- Touch emulation 844x390 landscape: bar sentuh tampil, tap mulai → countdown → race, tahan GAS 3 dtk di race: (560,1574) → (1105,1652), speed 88; RESET sentuh jalan (off false, speed 0), 0 error.
- Touch emulation 390x844 portrait: MIRING → canvas 390x693 terputar, tap mulai → countdown → race, tahan GAS 3 dtk: (560,1574) → (1105,1652), speed 88; 0 error.
- Screenshot 4x BARU 1280x720 JPEG: 1-cover 39.406 B, 2-corner 45.541 B, 3-battle 45.515 B, 4-finish 45.681 B (semua ≤256 KiB, deterministik — rebuild identik byte). Cover 5/5 checklist (track + 4 mobil + LAP 2/3 + 3/6 + 109 km/h + garis finis + minimap); corner hairpin zona barat (rot -270°, 44 km/h, asap drift + kerb); battle Jembatan Kayu zona selatan (rot -180°, laguna + 4 mobil rapat, 71 km/h); finish panel (posisi 3/6, total 0:48.033, best 0:15.217).
- Single-file playable `sirkuit-pesisir-v2-play.html` (83.830 B, rebuild deterministik sha256 `f558394382ec6ed70391b71342654ee8533e7269e778bb8e70d6b519eeab56ff`): load 0 error, cover shot render (speed 390, zona 0, rot -90°). Catatan build: modul di-inline; tabrakan nama `angDiff` (physics/ai/camera) diatasi di bundler (ai → `aiAngDiff`, camera → `camAngDiff`).
- Belum terverifikasi manusia: rasa pusing hanya bisa dinilai Ahmad sendiri di HP/laptop.

## Verifikasi v2-fix (3 Des 2026 ~20:30 WIB, angka asli — fix 5 temuan main-test HP)

- `makefun check --worktree`: **4 passed / 1 failed / 15 skipped** — failed hanya transcripts_present (normal sebelum bundle).
- Dossier 2x run: byte-identik, sha256 `63742378194a93fc0ffc30324bcfa9ac53ec8ecad833b0daab68d0fdfa9bfb9d`.
- Headless playtest (autopilot brake, ff=8): finish 3/3 lap, lap 18,833 / 16,483 / 16,450 dtk, total 51,767 dtk, posisi 1/6 (autopilot), 0 JS error.
- **Uji rem (1 lap, solo, Komodo GT): gas-terus 17,433 dtk vs rem-awal 17,283 dtk — rem awal menang 0,150 dtk** (deterministik, gas repeat identik). Catatan tuning: top speed turun bikin gas-terus bisa flat-out tikungan (rem sempat kalah 1,117 dtk); diperbaiki dengan fade setir 0,6→1,0 + ambang understeer 540→250 + scrape 0,6→0,5 + target rem ×1,45 (×1,2 terlalu konservatif, ×1,6 seri).
- **Uji lepas-GAS (browser, straight): dari 309 px/s berhenti 2,5 dtk, trace mulus 285→0; deselerasi aspal ~155 px/s² → dari top 430 berhenti ~2,8 dtk.** Unit fisika: setir dari diam di rumput memutar 58,2°/dtk.
- **Uji nancep (browser): teleport ke rumput → gas+setir kembali ke aspal 0,8 dtk; tombol RESET (dan R): offTrack true→false, speed 0.** Unit fisika: kembali ke aspal 0,85 dtk.
- Touch emulation 844x390 landscape: canvas 693x390 (dulu 558x314), zoom kamera 1,096, bar sentuh tampil, tap mulai → race, tahan GAS mobil bergerak (560,1574 → 1017,1654, speed 88), lepas GAS → input.gas=false, kamera putar terbukti (camRot err 0,000 rad; 2 screenshot: jalan miring, HUD tegak, mobil menghadap atas), tombol RESET sentuh jalan (off true→false), panel speed + minimap tidak ketutup tombol (overlap null), 0 error.
- Touch emulation 390x844 portrait: MIRING → canvas 390x693 terputar, GAS tahan mobil bergerak (560,1574 → 930,1651, speed 172), 0 error.
- Screenshot 4x 1280x720 JPEG: 1-cover 46.127 B, 2-corner 47.482 B, 3-battle 49.221 B, 4-finish 49.389 B (semua ≤256 KiB). Cover 5/5 checklist (track + 3 mobil + LAP 2/3 + 3/6 + 109 km/h + garis finis + minimap); battle di Jembatan Kayu (laguna + mobil rapat, 71 km/h, label KAMU tegak); finish panel (posisi 3/6, total 0:48.033, best 0:15.217).
- Single-file playable `sirkuit-pesisir-v2-play.html` (79.442 B): load 0 error, cover shot render (speed 390).

## Verifikasi v2 (3 Des 2026, angka asli — sebelum fix di atas)

- `makefun check --worktree`: **4 passed / 1 failed / 15 skipped** — failed hanya transcripts_present (normal sebelum bundle).
- Dossier 2x run: byte-identik, sha256 `d24e4cd83797f2c7419af8be487633c12d27f18462639ce17ee33137e65e57e9`.
- Headless playtest (autopilot brake, ff=8): finish 3/3 lap, lap 17,467 / 15,350 / 15,217 dtk, total 48,033 dtk, posisi 1/6 (autopilot), 0 JS error.
- **Uji rem (1 lap, solo, Komodo GT): gas-terus 16,533 dtk vs rem-awal 16,250 dtk — rem awal menang 0,283 dtk** (gas repeat identik 16,533). Tuning berlapis sampai lolos: rumput 0,20x top, scrape 0,6x, `cornerSpeedAt` laju-belok maksimum + cap yaw 2,1, koreksi lateral pengemudi, target rem ×1,2. Bonus: selama tuning ketemu + perbaiki bug laten v1 — `buildSamples` menimpa `pts[0]` sebelum sample terakhir dibaca sehingga `pts[799]` tx/ty NaN dan `cornerSpeedAt` NaN (di v1 tidak kena start, di v2 membekukan autopilot solo di garis start).
- Touch emulation 844x390 landscape: bar sentuh tampil, tap mulai → countdown → race, tahan GAS+setir kiri mobil bergerak (560,1574 → 621,1492), P pause → tap lanjut, 0 error.
- Screenshot 4x 1280x720 JPEG: 1-cover 54.867 B, 2-corner 43.957 B, 3-battle 60.874 B, 4-finish 56.089 B (semua ≤256 KiB). Cover tunjukkan 5/5 checklist (track + mobil + LAP 2/3 + 3/6 + 142 km/h + garis finis + minimap); battle di Jembatan Kayu (laguna + 3 mobil rapat, 92 km/h); finish panel (posisi 3/6, total 0:48.033, best 0:15.217).
- Single-file playable `sirkuit-pesisir-v2-play.html` (69.721 B): load 0 error, cover shot render.

## Lisensi

MIT — lihat `LICENSE`.
