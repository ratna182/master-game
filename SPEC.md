# SPEC — Village Run

Working title: **Village Run** — a 3-lane endless runner in VOXEL ART style for Android.
Stack: Three.js + TypeScript (strict) + Vite. No other engine or framework. Nothing from any previous project applies here.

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

## 4. Obstacles (target: reference/obstacles.png)
Distinguishable by SHAPE, not only color:
- Low wooden fence with hay bale → jump.
- Tall stone wall with stacked crates → change lane.
- Hay wagon, long → change lane.
- Broken bridge gap → jump.
- Every pattern must be solvable.

## 5. Collectibles (target: reference/collectibles.png)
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
1. Spring Village (target: reference/gameplay.png)
2. Autumn Harvest (target: reference/env-harvest.png)
3. Winter Village at dusk (target: reference/env-winter.png)

- Shared props (cottages, pines, fences, bridges) are recolored per biome by palette.
- Biome-specific props are added.

## 7. Difficulty
- Speed: 14 → 32 units/s over ~4 minutes (ease-out).
- Pattern complexity unlocks by distance.
- Every pattern must be solvable.

## 8. Screens (target: reference/ui-kit.png)
- Main menu: live 3D scene behind it.
- HUD, pause, game over.
- Shop/Stats: disabled, "Coming soon".
- UI style: wooden plank / parchment.

## 9. Other visual targets
- reference/character.png, character-poses.png, logo.png, app-icon.png.

## 10. style-ref.jpg (private mood reference)
- Private mood reference from a commercial game only.
- Never copy its signs, text, or building designs.
- Never commit or ship it. Listed in `.gitignore`.

## 11. Voxel scale table (goes in config/voxel.ts later)
- 1 voxel = 0.125 world units everywhere (distant layers may use 2x-4x voxels).
- Lane width: 24 voxels (3.0 units).
- Runner: 14 voxels tall.
- Fence: ~20w × 8h × 4d.
- Stone wall: ~20w × 28h × 6d.
- Hay wagon: ~20w × 22h × 70d.
- Bridge gap: 24w × 24d.
- Blueberry: ~6 voxels across.
- Cottage: 40–60 voxels wide.

## 12. Palette (PROVISIONAL)
Taken from the Gemini style block. To be verified against `/reference` once the images exist. Marked provisional in SPEC.md and in config/palette.ts later. Do not invent other values.

**Spring Village**
- grass: #4CC93A #2FA32F #1E7A2E
- dirt: #8A5A3C #6B4230
- cobblestone: #7A4B55 #5E3A45
- timber (maroon): #8C3D5A
- slate roof: #5B7FA6 #3E5C86
- water: #2FA9F5 #6FD3FF
- wood: #B36A3A
- stone: #8C8A99
- cream: #F2E6C8
- gold: #FFC83D
- hood red: #D9363E
- skin: #F2B58A
- near-black: #1B1230
- sky top: #8EC5FF
- horizon: #E9C4E8

**Autumn Harvest (overrides / additions)**
- wheat: #E8B84A #C98A2B
- autumn leaves: #E4572E #F29E4C
- barn red: #B23A3A
- pumpkin: #F28C28
- sky: warm orange-pink; horizon: peach

**Winter Village (overrides / additions)**
- snow: #FFFFFF #DCEBFF
- ice: #BFEFFF
- window glow: #FFC266
- deep blue: #243B7A
- sky: deep blue-violet; horizon: pale blue

**Collectibles (proposal)**
- blueberry: #3B4FD9 (crown #2A3799, highlight #8FA3F0)
- strawberry: #E63946 (seed #FFD84D, leaf #3FA34D)
- raspberry: #D6336C #FF6B9A
- chamomile: petals #FFFFFF, center #FFC83D, glow #FFF3B0
- sparkle: #FFD84D

## 13. Ambient life (cheap, pooled)
- Chimney smoke, fireflies, chickens wandering, bunting flags, water color shimmer, falling leaves (autumn), falling snow (winter).
