# Village Run

3-lane endless runner, voxel art, Godot 4 (GDScript), Android target. Personal use, no store release: no release signing, no store assets.

## Targets
- Portrait only.
- 60 fps on a mid-range Android; floor 30 fps.
- No on-screen arrows.

## Controls
- Swipe left/right = lane change. Swipe up = jump. Swipe down = slide.
- Desktop: arrow keys / WASD and mouse-swipe.
- 150 ms input buffer, normalized in one place. Inversion tested with the real camera.

## Path
3-lane cobblestone causeway floating over meadow and river:
- Grass blocks with dirt cliff edges on the sides.
- Wooden bridge segments over river bands.
- Fence posts with lanterns at the edges.
Edges keep the 3 lanes readable.

## Obstacles (target: `reference/obstacles.png`)
Distinguishable by SHAPE, not only color:
- Low wooden fence with hay bale → jump.
- Tall stone wall with stacked crates → change lane.
- Long hay wagon → change lane.
- Broken bridge gap → jump.

## Collectibles (target: `reference/collectibles.png`)
Internal ids: `coin`, `gem`, `magnet`, `shield`, `multiplier`, `heart`.
- blueberry — common currency, 1 point (`coin`)
- strawberry — rare, 5 points (`gem`)
- raspberry — magnet power-up, pulls blueberries in a radius (`magnet`)
- chamomile — shield, absorbs one hit then 1.5 s invulnerability (`shield`)
- 2x multiplier block (`multiplier`)
- heart — revive, 1 per run max (`heart`)

## Biomes (season journey, by distance)
Each biome is one data file (palette, fog, sky, lights, prop set) — not separate code paths. Shared props recolored by palette.
1. Spring Village (`reference/gameplay.png`)
2. Autumn Harvest (`reference/env-harvest.png`)
3. Winter Village at dusk (`reference/env-winter.png`)

## Difficulty
- Speed 14 → 32 units/s over ~4 minutes (ease-out).
- Pattern complexity unlocks by distance.
- Every pattern is provably solvable.

## Screens (target: `reference/ui-kit.png`)
Main menu with the live 3D scene behind it, HUD, pause, game over. Shop/Stats disabled with "Coming soon". Wooden plank / parchment UI style.

## `reference/style-ref.jpg`
Private mood reference only. Never copy its signs, text or building designs. Never ship it.

## Voxel scale
1 voxel = 0.125 units everywhere (distant layers may use 2x-4x).
- Lane width: 24 voxels (3.0).
- Runner: 14 voxels tall.
- Fence: ~20w x 8h x 4d.
- Stone wall: ~20w x 28h x 6d.
- Hay wagon: ~20w x 22h x 70d.
- Bridge gap: 24w x 24d.
- Blueberry: ~6 voxels.
- Cottage: 40–60 voxels wide.

## Palette (PROVISIONAL — from the Gemini style block; verify against `/reference` when images exist)
Spring: grass #4CC93A #2FA32F #1E7A2E; dirt #8A5A3C #6B4230; cobblestone #7A4B55 #5E3A45; timber #8C3D5A; slate roof #5B7FA6 #3E5C86; water #2FA9F5 #6FD3FF; wood #B36A3A; stone #8C8A99; cream #F2E6C8; gold #FFC83D; hood red #D9363E; skin #F2B58A; near-black #1B1230; sky top #8EC5FF; horizon #E9C4E8.
Autumn: wheat #E8B84A #C98A2B; leaves #E4572E #F29E4C; barn #B23A3A; pumpkin #F28C28; warm orange-pink sky, peach horizon.
Winter: snow #FFFFFF #DCEBFF; ice #BFEFFF; window glow #FFC266; deep blue #243B7A; blue-violet sky, pale blue horizon.
Collectibles: blueberry #3B4FD9 (crown #2A3799); strawberry #E63946 (seed #FFD84D, leaf #3FA34D); raspberry #D6336C #FF6B9A; chamomile #FFFFFF with center #FFC83D, glow #FFF3B0; sparkle #FFD84D.

## Ambient life (cheap)
Chimney smoke, fireflies, chickens, bunting, water shimmer, falling leaves (autumn), falling snow (winter), grass and tree sway.
