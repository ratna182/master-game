# City Run — Game Specification

## Overview
**City Run** is a 3-lane endless runner for Android built with Three.js + TypeScript (strict), delivered as a Vite web build wrapped by Capacitor. No other game engine, renderer, or framework may be introduced.

## Target
- Orientation: **portrait only** (lock to portrait).
- Performance: **60fps target** on a mid-range Android; **floor 30fps**.

## Controls
- Swipe left/right → lane change.
- Swipe up → jump.
- Swipe down → slide.
- Keyboard (arrows / WASD) for desktop testing: left/right lane change, up jump, down slide.

## Obstacles (distinguished by SHAPE, not only color — see `/reference/obstacles.jpg`)
| Obstacle | Shape | Player response |
|----------|-------|-----------------|
| Low barrier | Horizontal bar on two short posts (low height) | Jump |
| Tall wall | Stacked concrete barrier segments (full height) | Change lane |
| Train | Locomotive with carriages (long, full height) | Change lane |
| Floor gap | Missing section of track (no floor) | Jump |

## Collectibles
- Coin — score currency.
- Shield — single-hit protection.
- 2x multiplier — score multiplier for a limited time.
- Magnet — pulls nearby coins.
- Gems — rare premium currency (distinct shape/color from coins).

## Revive
- 1 heart per revive.
- Max 1 revive per run.

## Biomes by distance
See `/reference/environments.jpg`. Each biome is a **config object** (palette, fog, lights, prop set), **not separate code paths**.

| Order | Biome | Visuals |
|-------|-------|---------|
| 1 | City rooftops at sunset | Sunset sky, deep purples, neon cyan lane lines, water towers, AC units, neon signs |
| 2 | Jungle ruins | Greenery, stone ruins, trees, waterfalls, vines |
| 3 | Snowy pass with aurora | Snow, ice, pine trees, ice arch, aurora sky |

Biome transitions occur at configured distance thresholds.

## Difficulty
- Speed: **14 → 32 units/s** over ~4 minutes, **ease-out** curve.
- Pattern complexity unlocks by distance.
- **Every spawned pattern must be solvable** (at least one clear lane/path through every obstacle group).

## Screens (see `/reference/ui-kit.jpg`)
| Screen | State |
|--------|-------|
| Main menu | Title, Play button, Shop/Settings/Stats (disabled in MVP), coin & gem counters |
| In-game HUD | Score, coins × multiplier, pause button, lane change buttons, active powerup icon |
| Pause modal | Resume / Restart / Main Menu, sound/music toggles |
| Game over | Score, Best, Revive (1× heart, max 1/run), Retry / Home |
| Shop / Stats | **Disabled buttons only** in MVP (out of scope) |

## Palette (extracted from `/reference` images)
Representative sampled hex values:

- Neon cyan (lane lines, rooftop accents): `#00E5FF`
- Neon magenta: `#FF00FF`
- Deep purple (rooftop sky/buildings): `#4A1C6C`
- Sunset orange (sky, accents): `#FB8C00`
- Sunset sky top: `#FFB74D`
- Jungle tree green: `#4CAF50`
- Jungle deep green: `#2E7D32`
- Jungle stone: `#795548`
- Snow white: `#FFFFFF`
- Ice blue: `#B2EBF2`
- Snow pass blue: `#E3F2FD`
- Aurora green: `#00E676`
- Aurora purple: `#D500F9`
- Coin gold: `#FFD600`
- Gem (premium): `#00C853`
- UI background purple: `#4527A0`
- UI panel: `#303F9F`
- Resume button green: `#4CAF50`
- Restart button orange: `#FB8C00`
- Main Menu button red: `#F44336`
- Text light: `#FFFFFF`
- Text dark: `#212121`

## Out of scope for MVP
Shop, character unlocks, leaderboards, ads, IAP, realtime shadows, post-processing, physics engine.

## External resources policy
See `docs/ARCHITECTURE.md` / `AGENTS.md`. Never copy code, shaders, assets, audio, or skills from outside this project unless marked `APPROVED` in `docs/RESOURCES.md`. Each approved item used must be recorded in `docs/CREDITS.md` (source, path, license, author, what changed). No item that introduces another engine/renderer/runtime. Never add a local repo as a dependency or submodule. Prefer rewriting a small piece over copying a large one.