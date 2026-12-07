# SPEC — Village Run

Project: Village Run — a 3-lane endless runner in VOXEL ART style for Android.
Stack: Three.js + TypeScript (strict) + Vite. No other engine or framework.
Visual targets are in /reference: style-ref.jpg (private mood reference only), gameplay.png, character.png, character-poses.png, obstacles.png, collectibles.png, env-harvest.png, env-winter.png, ui-kit.png, logo.png, app-icon.png.

## 1. Release scope
- Portrait only.
- Target 60 fps on a mid-range Android; floor 30 fps.
- Personal use (no store release): no signing, no store assets.

## 2. Controls
- Swipe left/right = lane change; swipe up = jump; swipe down = slide.
- Keyboard (desktop): arrows / WASD. Arrows left/right = lane change, up/W = jump, down/S = slide.
- No on-screen arrow buttons.

## 3. Path and environment
- 3-lane cobblestone causeway floating over meadow and river.
- Grass blocks with dirt cliff edges on the sides.
- Wooden bridge segments (planks) over river bands.
- Fence posts with lanterns at the edges.
- Edges must always keep the 3 lanes readable.

## 4. Obstacles (see obstacles.png)
Distinguishable by SHAPE, not only color:
- Low wooden fence with hay bale → jump.
- Tall stone wall with crates → change lane.
- Hay wagon, long → change lane.
- Broken bridge gap → jump.
- Every pattern must be solvable.

## 5. Collectibles (see collectibles.png)
| Visual | Internal id | Points | Behavior |
|---|---|---|---|
| Blueberry | coin | 1 | Spins and bobs |
| Strawberry | gem | 5 | Rare premium currency |
| Raspberry | magnet | — | Pulls blueberries within a radius |
| Chamomile | shield | — | Absorbs one hit, then 1.5s invulnerability |
| 2x multiplier block | multiplier | — | Doubles points |
| Heart | heart | — | Revive: 1 heart per revive, max 1 revive per run |

- Internal ids stay `coin` / `gem` / `magnet` / `shield` / `multiplier` / `heart` in code and config.
- Only visuals, UI icons, and display names use the berry theme.

## 6. Biomes (season journey by distance)
Each is a `BiomeConfig` data object (palette, fog, lights, sky, prop set), not separate code paths:
1. Spring Village (gameplay.png)
2. Autumn Harvest (env-harvest.png)
3. Winter Village at dusk (env-winter.png)

- Shared props (cottages, pines, fences, bridges) are recolored per biome by palette.
- Biome-specific props are added.

## 7. Difficulty
- Speed: 14 → 32 units/s over ~4 minutes (ease-out).
- Pattern complexity unlocks by distance.
- Every pattern must be solvable.

## 8. Screens (see ui-kit.png)
- Main menu: live 3D scene behind it.
- HUD, pause, game over.
- Shop/Stats: disabled, "Coming soon".
- UI style: wooden plank / parchment.

## 9. style-ref.jpg (private mood reference)
- Private mood reference only.
- Never copy its signs, text, or building designs.
- Never ship it.

## 10. Voxel scale table (goes in config/voxel.ts)
- 1 voxel = 0.125 world units everywhere (distant layers may use 2x-4x voxels).
- Lane width: 24 voxels (3.0 units).
- Runner: 14 voxels tall.
- Fence: ~20w × 8h × 4d.
- Stone wall: ~20w × 28h × 6d.
- Hay wagon: ~20w × 22h × 70d.
- Bridge gap: 24w × 24d.
- Blueberry: ~6 voxels across.
- Cottage: 40–60 voxels wide.

## 11. Palette (goes in config/palette.ts)
Extract hex values from /reference, name them per biome (grass, dirt, cobble, timber, roof, water, wood, stone, sky, horizon, etc.).
Palette depends on /reference images existing; do not claim extraction before the images are present.

## 12. Ambient life (cheap, pooled)
- Chimney smoke, fireflies, chickens wandering, bunting flags, water color shimmer, falling leaves (autumn), falling snow (winter).
