# Sirkuit Pesisir Nusantara

[![best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/AfrizalSek/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/AfrizalSek/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

Top-down circuit racer di sirkuit pesisir Indonesia — dibuat untuk [best-racing-game-20261202-2000](https://make.fun/bounty/best-racing-game-20261202-2000) ($100, 50 tempat, gratis). Canvas 2D polos, tanpa dependensi, semua suara disintesis WebAudio.

## Main

Buka `game/index.html` lewat server statis (`node serve.ts` → http://localhost:8080), atau mainkan file tunggal `sirkuit-pesisir-play.html`.

1. **Pilih mobil** (klik / tombol 1-2-3):
   - **Komodo GT** (hijau zamrud) — top speed tertinggi, raja straight.
   - **Bajaj Turbo** (kuning) — akselerasi tertinggi, melesat keluar tikungan.
   - **Kancil Drift** (oranye) — grip/drift kuat, stabil di chicane.
2. **Lampu 3-2-1-GO**, lalu balapan **3 lap lawan 5 AI** di track yang bentuknya diingat: S-curve pantai di kiri, hairpin tanjakan di atas, chicane pasar di kanan bawah.
3. **Rem awal membayar**: masuk hairpin/chicane terlalu cepat = understeer, meluncur lebar ke rumput (lambat). Rem awal lalu gas keluar = lebih cepat — terukur di playtest.
4. **Twist**: boost pad hijau di straight sebelum chicane (boost 1,5 dtk tapi bikin susah belok) + shortcut tanah yang memotong chicane (lebih pendek, grip rendah).
5. **Finish**: panel hasil (posisi akhir, waktu total, best lap) + restart instan (Spasi/klik).

## Sistem

- **Fisika** (`physics.js`): kecepatan maju + steering yang melemah di kecepatan sangat tinggi, drift saat belok tajam (jejak ban + asap), rem kuat, off-track = grip + top speed turun, tabrakan antar mobil (dorong), dinding = pantul + percikan + `SCRAPE!` + getar kamera.
- **AI** (`ai.js`): ikuti racing line (waypoint centerline + offset lateral per mobil), target speed dari kurvatura di depan, rubber-band ringan ±6% supaya field tetap dekat.
- **Feel**: speed lines di tepi layar, jejak ban, asap drift, getar kamera, lampu countdown, SFX mesin/skid/beep/finish + loop musik pentatonik (WebAudio, tanpa file audio).
- **HUD**: posisi besar, LAP x/3, waktu total, best lap, speed km/h, minimap track dengan dot mobil, indikator boost.
- **Kontrol sentuh (HP, landscape)**: joystick/setir + GAS + REM sebagai tombol layar di tepi bawah (tidak menutupi track), auto-pause saat blur/hidden, viewport tanpa pinch-zoom, canvas letterbox (tanpa stretch).

## Kontrol

| Aksi | Keyboard | Sentuh |
| --- | --- | --- |
| Gas | W / ↑ | Tombol GAS |
| Rem | S / ↓ | Tombol REM |
| Setir | A D / ← → | Joystick / tombol ◀ ▶ |
| Mulai / restart | Spasi | Ketuk |
| Pilih mobil | 1 / 2 / 3 | Ketuk kartu |
| Jeda | P | Otomatis saat blur |
| Suara | M | — |

## Struktur

```
game/
  index.html
  src/
    config.js    konstanta + definisi 3 mobil + fisika
    track.js     Catmull-Rom closed loop, boost pad, shortcut, dekorasi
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

## Lisensi

MIT — lihat `LICENSE`.
