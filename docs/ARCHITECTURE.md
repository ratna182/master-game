# ARCHITECTURE — Village Run

One page: folders, module responsibilities, data flow.

## Folders and module responsibilities

| Folder | Responsibility |
|---|---|
| `core/` | Loop, timestep, input, state machine. |
| `voxel/` | Data model, mesh builder, culling, AO. |
| `world/` | Path, biome, prop, chunk. |
| `entities/` | Runner, obstacles, collectibles. |
| `systems/` | Movement, collision, spawn, difficulty. |
| `ui/` | DOM overlay, screens, HUD. |
| `audio/` | Sound (optional). |
| `config/` | voxel.ts, palette.ts, biome config, difficulty. |
| `platform/` | Capacitor wrapper, native safety. |
| `dev/` | Debug overlay, shot, viewer. |

## Data flow
1. `core/` runs the fixed-timestep sim (1/60). Each tick: input → `systems/` (movement, spawn, difficulty) → lane-space AABB collision → update `entities/`.
2. `world/` supplies chunks and props to `entities/` and `voxel/`.
3. `voxel/` builds meshes from palette-indexed grid data; Three.js renders.
4. `ui/` reads game state from `core/` and draws the DOM overlay.
5. Render is separate from sim with interpolation; identical at 60/90/120 Hz. Zero allocations in the frame loop; pools for spawned objects.

## Native / Android
- Every Capacitor plugin call in `platform/` is guarded (`Capacitor.isNativePlatform()`) and non-fatal.
- Plugin failure never stops the game from starting.
