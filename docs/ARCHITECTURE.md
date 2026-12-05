# City Run — Architecture

One-page architecture overview. One module per concern; max 300 lines per file; no magic numbers outside `config/`.

## Folder structure

```
/src
  /core            App bootstrap, fixed-timestep loop, render loop, interpolation, input
  /world           World/camera setup, track, lanes, biome manager, fog/lights
  /entities        Player, obstacle, collectible, power-up, InstancedMesh props
  /systems         Collision (lane-space AABB), spawner, difficulty, scoring, revive
  /ui              DOM overlay (main menu, HUD, pause modal, game over), safe-area
  /audio           Sound/music manager (offline-capable)
  /config          Game config (speed curve, biome configs, palette, difficulty)
  /platform        Capacitor/Android bridge, portrait lock, device pixel ratio cap
  /third_party     Approved external code/assets only (see docs/CREDITS.md)
/config            JSON game config (checked in)
/tests             Vitest unit tests for pure simulation/config code
```

## Module responsibilities

| Module | Responsibility |
|--------|----------------|
| `core` | App entry, Three.js renderer (pixel ratio cap), fixed-timestep simulation at 1/60 s separate from render with interpolation, zero-allocation frame loop (object pools + scratch vectors), main render tick |
| `world` | Scene/camera setup, 3-lane track, lane-space coordinates, biome switching (dispose geometries/materials/textures on swap), fog, lights, blob shadow |
| `entities` | Player, obstacles (low barrier, tall wall, train, floor gap), collectibles (coin, shield, 2x multiplier, magnet, gems), InstancedMesh for repeated props |
| `systems` | Lane-space AABB collision, pattern spawner (every pattern solvable), difficulty speed curve (14→32 units/s ease-out over ~4 min), scoring, revive logic (1 heart/run, max 1/run) |
| `ui` | DOM overlay HUD/menus (main menu, HUD, pause modal, game over), safe-area insets, Shop/Stats disabled in MVP, bundled local fonts |
| `audio` | Sound/music playback, prefers-reduced-motion respect |
| `config` | All magic numbers: speed curve, biome configs (palette, fog, lights, prop set), difficulty unlocks, palette hex values |
| `platform` | Capacitor wrapper, portrait-only lock, devicePixelRatio cap `min(devicePixelRatio, 2)`, visibilitychange/blur auto-pause |
| `third_party` | Only APPROVED items from docs/RESOURCES.md; no engine/renderer/runtime |

## Data flow

1. `platform` boots app, locks portrait, caps pixel ratio.
2. `core` starts fixed-timestep simulation (1/60 s) + render loop with interpolation.
3. Input (swipe / keyboard) → `core` → intent queue → consumed by simulation systems.
4. `systems` spawner emits patterns from `config` difficulty; `entities` instantiate via InstancedMesh/pools.
5. `systems` collision (lane-space AABB) resolves player vs obstacles/collectibles each sim step.
6. `world` swaps biome config objects at distance thresholds; disposes old geometries/materials/textures.
7. `ui` (DOM overlay) reads game state (score, coins, multiplier, powerups, revive) and renders HUD/menus; respects safe-area insets and prefers-reduced-motion.
8. `audio` plays FX/music; auto-pauses on visibilitychange/blur via `core`.

## Constraints
- Three.js only; no physics engine (lane-space AABB sufficient).
- Zero allocations in frame loop; object pools + scratch vectors.
- Identical behavior at 60/90/120 Hz.
- No realtime shadows (blob shadow); no post-processing in MVP.
- Biomes are config objects, not separate code paths.
- External resources: only APPROVED in docs/RESOURCES.md; recorded in docs/CREDITS.md.