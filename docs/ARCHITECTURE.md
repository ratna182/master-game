# ARCHITECTURE — Village Run

Satu halaman: tanggung jawab modul, aliran data, dan folder.

## Folder dan tanggung jawab

| Folder | Tanggung jawab |
|---|---|
| `core/` | Game loop, fixed-timestep (1/60), input (swipe + keyboard), state machine (menu/play/pause/game-over). |
| `voxel/` | Model data voxel (grid bertingkat terindeks palet), mesh builder, hidden-face culling, ambient occlusion per-vertex. |
| `world/` | Jalur 3 jalur, BiomeConfig, prop, chunk, pemuatan dan pemadamkan chunk. |
| `entities/` | Pelari, halangan, kolektibel (entitas dalam ruang jalur). |
| `systems/` | Gerakan, tabrakan lane-space AABB, spawn pola, difficulty (kecepatan 14->32). |
| `ui/` | Overlay DOM: menu, HUD, pause, game over. Font offline, safe-area, sentuh 48px. |
| `audio/` | Suara (opsional). |
| `config/` | voxel.ts (skala), palette.ts (palet per bioma), biome config, difficulty. |
| `platform/` | Wrapper Capacitor, native safety (setiap panggilan plugin guarded `isNativePlatform()`). |
| `dev/` | Debug overlay (`?debug=1`), screenshot deterministik (`?shot=`), model viewer (`?viewer=`). |

## Aturan rendering
- Model = DATA (grid terindeks palet), di-mesh dalam kode.
- Hidden-face culling + AO per-vertex. Vertex colors only; tidak ada tekstur (kecuali logo/ikon DOM).
- Gabungkan mesh per model/chunk. InstancedMesh untuk model berulang.
- Voxel emisif: bagian terpisah (unlit).
- Cahaya: hemisphere + satu directional, hangat alami, tidak ada bayangan realtime (blob shadow), kabut = warna horizon bioma, tidak ada post-processing.

## Aliran data
1. `core/` menempatkan state machine dan loop. Setiap tick (1/60): input -> `systems/` (gerakan, spawn, difficulty) -> tabrakan AABB -> update `entities/`.
2. `world/` menyediakan chunk dan prop untuk `entities/` dan `voxel/`.
3. `voxel/` membangun mesh dari data palet, kemudian Three.js merender.
4. `ui/` membaca state game dari `core/` dan menggambar overlay DOM.
5. Render terpisah dari sim dengan interpolasi; identik pada 60/90/120 Hz. Nol alokasi dalam loop frame; pool untuk yang di-spawn.

## Native / Android
- Setiap panggilan plugin Capacitor di `platform/` guarded `Capacitor.isNativePlatform()`, non-fatal. Kegagalan plugin tidak menghentikan game.
- Overlay kesalahan layar (window.onerror, unhandledrejection, shader, context lost) diaktifkan `?debug=1` dan build native.
