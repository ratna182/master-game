# Architecture — Village Run

One page: folders, module responsibilities, data flow.

## Folders
- `scenes/` — `main.tscn`, `viewer.tscn` only. Minimal; everything else built in code.
- `scripts/` — GDScript, split by concern:
  - `core/` — app boot, fixed-tick loop, input normalization, seed RNG, object pools.
  - `systems/` — lane-space AABB collision, pattern spawning, difficulty/speed curve, biome transitions.
  - `world/` — causeway/path generation, voxel meshing (hidden-face culling, AO, vertex colors), `MultiMeshInstance3D` instances, emissive surfaces.
  - `entities/` — runner, collectibles, obstacles, ambient-life particles.
  - `ui/` — Control theme, screens (menu/HUD/pause/game-over), safe area, 48 px touch targets.
  - `audio/` — placeholder, minimal.
  - `config/` — project settings, biome data.
  - `dev/` — `--shot`, `--seed`, `--t`, `--viewer`, `--debug` overlay.
  - `voxel/` — JSON model data and bake tool.
- `data/` — `biomes/*.json`, `models/*.json`.
- `tools/` — `bake`, `compare`, `export_apk`, `run`, `shot`, `test`.
- `assets/` — imported fonts, UI images, logo, icons (`icon.png`, `splash.png`).
- `assets-src/` — source images (`logo.png`, `app-icon.png`).
- `baked/` — baked `ArrayMesh` resources (gitignored).
- `build/` — export output (gitignored).
- `shots/` — deterministic screenshots (gitignored).
- `reference/` — target images (gitignored).
- `docs/` — SPEC.md, AGENTS.md, ARCHITECTURE.md, TOOLCHAIN.md, PERF.md, VISUAL.md, STATUS.md.

## Module responsibilities
- `core` — owns the `App` node, runs fixed 60 Hz simulation stepped separately from render, seeds the deterministic RNG, holds all pools.
- `systems` — consumes normalized input, advances lane positions, runs AABB collision vs obstacles/collectibles, spawns patterns unlocked by distance, applies ease-out speed curve 14→32 units/s over ~4 min.
- `world` — builds the 3-lane cobblestone causeway from biome data, meshes voxels (hidden-face culling, per-vertex AO, vertex colors), bakes `ArrayMesh` in `baked/`, renders repeats via `MultiMeshInstance3D`, emissive voxels on a separate unlit surface.
- `entities` — runner (14 voxels tall), collectibles (`coin`, `gem`, `magnet`, `shield`, `multiplier`, `heart`), obstacles (fence/hay, stone wall/crates, hay wagon, bridge gap), ambient life (smoke, fireflies, chickens, bunting, water shimmer, leaves/snow, sway).
- `ui` — code-built Theme, pixel font, menu with live 3D scene behind, HUD, pause, game over, Shop/Stats "Coming soon".
- `dev` — deterministic screenshot (`--shot=<name> --seed=1 --t=3`), model viewer (`--viewer=<id>`), debug overlay (`--debug`).

## Data flow
`input` → normalized (touch/mouse/keyboard, 150 ms buffer, one place) → fixed 60 Hz simulation (deterministic, seeded, no physics engine, lane-space AABB) → world/entity updates (pooled, no per-frame alloc) → render interpolated to frame → UI overlay (safe-area aware). Biomes are data files; shared props recolored by palette, no per-biome code paths.

## Renderer constraints
Mobile and Compatibility both supported. Only shared features: depth fog, tonemapping, glow, MSAA 3D, MultiMesh, shaders, particles (`GPUParticles3D`, CPU fallback). No SSAO/SDFGI/volumetric fog/SSR. Viewport 3D scale ≥ 1.0. Android: portrait, immersive, pause on focus loss, back = pause, haptics behind a setting, every platform call guarded.
