# City Run — Agent Rules (non-negotiable)

## Language & tooling
- TypeScript **strict**, no `any`.
- ESLint + Prettier enforced on every change.
- Vitest for logic tests (unit tests for pure simulation/config code).
- Build: Vite web, wrapped by Capacitor for Android.

## Renderer
- **Three.js only.** No physics engine, no other renderer, no game framework.
- Lane-space AABB collision is enough; no physics engine.
- `InstancedMesh` for repeated props (coins, barriers, trees, etc.).
- No realtime shadows — use a **blob shadow** (projected circle decal) under the player.
- No post-processing in MVP.
- Pixel ratio capped at `min(devicePixelRatio, 2)`.
- Dispose geometries/materials/textures on biome swap.

## Simulation
- Fixed-timestep simulation at **1/60 s**, separate from render, with **interpolation**.
- Identical behavior at 60/90/120 Hz display refresh.
- **Zero allocations in the frame loop.** Use object pools + scratch vectors (reusable `THREE.Vector3` etc.).
- One module per concern; **no file over 300 lines**; no magic numbers outside `config/`.

## UI
- HUD/menus are **DOM overlay** (HTML/CSS), not Three.js meshes.
- Respect **safe-area insets** (notch / home indicator).
- Fonts bundled locally — **offline-capable**, no web fonts.
- Shop and Stats buttons exist but are **disabled** in MVP.

## Input & lifecycle
- Respect `prefers-reduced-motion`.
- Auto-pause on `visibilitychange` / `blur`.
- Swipe left/right = lane change, up = jump, down = slide. Keyboard arrows/WASD for desktop testing.

## External resources
- Never copy code, shaders, assets, audio, or skills from outside this project unless the item is marked `APPROVED` in `docs/RESOURCES.md`.
- Each approved item used must be recorded in `docs/CREDITS.md` (source, path, license, author, what changed).
- No item that introduces another engine/renderer/runtime.
- Never add a local repo as a dependency or submodule.
- Prefer rewriting a small piece over copying a large one.

## File hygiene
- No magic numbers outside `config/`.
- One module per concern.
- Max 300 lines per file.