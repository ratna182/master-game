# AGENTS.md — Village Run

Non-negotiable rules for agents and developers. Dikeluarkan dari SPEC.md.

## 1. Bahasa dan tool
- TypeScript strict (`strict: true`). Tidak ada `any` di mana-mana.
- ESLint + Prettier untuk gaya kode.
- Vitest untuk uji logika.
- Satu modul per concern. Maksimal 300 baris per file. Tidak ada angka ajaib (magic numbers) di luar `config/`.

## 2. Engine dan rendering
- Hanya Three.js. Tidak ada engine fisika (gunakan lane-space AABB untuk deteksi tabrakan).
- Tidak ada post-processing.
- Tidak ada bayangan realtime (gunakan blob shadow).
- Cahaya: hemisphere + satu directional, cahaya hangat alami saja (tidak ada neon), warna kabut = warna horizon bioma saat ini.

## 3. Aturan voxel rendering
- Model adalah DATA (grid bertingkat terindeks palet), di-mesh dalam kode.
- Hidden-face culling + per-vertex ambient occlusion.
- Hanya vertex colors, TIDAK ada tekstur (kecuali logo/ikon DOM).
- Gabungkan mesh per model/chunk.
- InstancedMesh untuk model yang berulang.
- Voxel emisif (lampion, jendela menyala, kelang-kelang, kilau, glifikasi emas) menggunakan bagian terpisah (unlit).
- Satu ukuran voxel konsisten; tidak ada "mixels" di dekat jalur.

## 4. Simulasi dan frame loop
- Fixed-timestep sim (1/60) terpisah dari render dengan interpolasi; identik pada 60/90/120 Hz.
- Nol alokasi dalam loop frame; pool untuk semua yang di-spawn.

## 5. Renderer dan canvas
- Pixel ratio renderer = min(devicePixelRatio, 2), TIDAK pernah di bawah 1.0.
- Kualitas adaptif tidak pernah menurun dalam 5 detik pertama.
- Canvas harus selalu berukuran non-nol.

## 6. Keamanan native / Android
- Setiap panggilan plugin Capacitor diiringi `Capacitor.isNativePlatform()` dan non-fatal; kegagalan plugin tidak pernah menghentikan permainan dari memulai.
- Overlay kesalahan layar (window.onerror, unhandledrejection, shader errors, context lost) diaktifkan dengan `?debug=1` dan dalam build native.

## 7. UI dan DOM
- Overlay DOM untuk UI.
- Font open-license yang dibundle (offline).
- Safe-area insets.
- Target sentuh 48px.
- Menghormati `prefers-reduced-motion`.
- Auto-pause pada `visibilitychange` / `blur`.

## 8. Alat pengembang (?debug=1, ?shot=, ?viewer=)
- `?debug=1`: overlay (FPS, draw calls, triangles, pixel ratio).
- `?shot=<name>`: mode screenshot deterministik.
- `?viewer=<id>`: model viewer.
- Semua alat dikecualikan dari produksi atau disembunyikan.

## 9. Docs
- docs/PERF.md, docs/VISUAL.md, docs/FIDELITY.md ditulis oleh sesi-sesi berikutnya dari nol. Tidak menyalin isi dari proyek lain.

## 10. Disiplin kerja
- Jangan pernah mengklaim telah memverifikasi sesuatu yang tidak dapat diverifikasi (perangkat nyata, gambar yang tidak dapat dilihat). Katakan secara eksplisit.

## 11. Struktur folder
- `core/` — loop, timestep, input, state machine.
- `voxel/` — data model, mesh builder, culling, AO.
- `world/` — jalur, biome, prop, chunk.
- `entities/` — pelari, halangan, kolektibel.
- `systems/` — gerakan, tabrakan, spawn, difficulty.
- `ui/` — overlay DOM, layar, HUD.
- `audio/` — suara (opsional).
- `config/` — voxel.ts, palette.ts, biome config, difficulty.
- `platform/` — Capacitor wrapper, native safety.
- `dev/` — debug overlay, shot, viewer.
