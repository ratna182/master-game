# AGENTS.md — Village Run

Non-negotiable rules for agents and developers. Issued from SPEC.md.

## 1. Language and tooling
- TypeScript strict (`strict: true`). No `any` anywhere.
- ESLint + Prettier for code style.
- Vitest for logic tests.
- One module per concern; no file over 300 lines; no magic numbers outside `config/`.

## 2. Engine and rendering
- Three.js only. No physics engine (use lane-space AABB for collision detection).
- No post-processing.
- No realtime shadows (use blob shadow).
- Lighting: hemisphere + one directional, warm natural light only (no neon look), fog color = horizon color of the current biome.

## 3. Voxel rendering rules
- Models are DATA (palette-indexed layered grids), meshed in code.
- Hidden-face culling + per-vertex ambient occlusion.
- Vertex colors only, NO textures (except DOM logo/icons).
- Merge meshes per model/chunk.
- InstancedMesh for repeated models.
- Emissive voxels (lanterns, lit windows, fireflies, sparkle, golden glyphs) use a separate unlit part.
- One consistent voxel size; no "mixels" near the path.

## 4. Simulation and frame loop
- Fixed-timestep sim (1/60) separate from render with interpolation; identical at 60/90/120 Hz.
- Zero allocations in the frame loop; pools for everything spawned.

## 5. Renderer and canvas
- Renderer pixel ratio = min(devicePixelRatio, 2), NEVER below 1.0.
- Adaptive quality never steps down in the first 5 seconds.
- Canvas must always have non-zero size.

## 6. Native / Android safety
- Every Capacitor plugin call is guarded (`Capacitor.isNativePlatform()`) and non-fatal; a plugin failure must never stop the game from starting.
- On-screen error overlay (window.onerror, unhandledrejection, shader errors, context lost) enabled with `?debug=1` and in native builds.

## 7. UI and DOM
- DOM overlay for UI.
- Bundled open-license fonts (offline).
- Safe-area insets.
- 48px touch targets.
- Respect `prefers-reduced-motion`.
- Auto-pause on `visibilitychange` / `blur`.

## 8. Dev tools (`?debug=1`, `?shot=`, `?viewer=`)
- `?debug=1`: overlay (FPS, draw calls, triangles, pixel ratio).
- `?shot=<name>`: deterministic screenshot mode.
- `?viewer=<id>`: model viewer.
- All excluded from production or hidden.
