# Agent rules — Village Run

Non-negotiable. Applies to every session.

## Engine & language
- Godot version pinned in `docs/TOOLCHAIN.md` (currently 4.7.2).
- GDScript 2.0 with static typing everywhere: typed vars, params, returns, `class_name`. No Godot 3 APIs.
- If unsure about an API, check the engine's own class reference for the pinned version (`godot --help` for `--doctool`) or the docs; never guess. Say so when you could not verify.

## Scenes & assets
- Code-first: scenes stay minimal (`main.tscn`, `viewer.tscn`); everything else is built in code.
- Any editor-only step goes into `docs/MANUAL_STEPS.md` with exact click path.
- No 3D assets: all 3D is voxel DATA (`data/models/*.json`) meshed in code with hidden-face culling and per-vertex ambient occlusion, vertex colors, baked to `ArrayMesh` resources in `baked/` by a tool script and loaded at runtime. Repeated objects use `MultiMeshInstance3D`. Emissive voxels use a separate unlit/emissive surface. Only fonts, UI images, logo and icons are imported assets.

## Renderer
- Must work on BOTH Mobile and Compatibility renderers (switchable in `project.godot`).
- Use only features common to both: depth fog, tonemapping, glow, MSAA 3D, MultiMesh, shaders, particles (`GPUParticles3D` with CPU fallback if unsupported).
- No SSAO/SDFGI/volumetric fog/SSR. Viewport 3D scaling never below 1.0.

## Simulation
- Fixed 60 Hz logic separate from rendering with interpolation; no physics engine (lane-space AABB); deterministic via seeds.
- Pools for everything spawned; no per-frame allocations in hot paths.

## Input
- Touch swipe (`InputEventScreenTouch`/`Drag`), mouse-swipe and keyboard on desktop, 150 ms input buffer, normalized in one place; inversion must be tested with the real camera.

## UI
- Control nodes with a Theme built in code, bundled open-license pixel font, safe-area aware, 48 px touch targets.

## Android
- Portrait, immersive, pause on focus loss, handle the Android back request (pause), haptics via `Input.vibrate_handheld` behind a setting; every platform-specific call guarded and non-fatal.

## Dev tooling (user args after `--`)
- `--shot=<name> --seed=1 --t=3` (deterministic screenshot), `--viewer=<id>` (model viewer), `--debug` (overlay with FPS, draw calls, objects, renderer name, 3D scale).

## Visual gates
- Never mark visual work done without a screenshot compared to the matching `/reference` image; if the reference is missing, STOP and tell me.
- Placeholders only inside the viewer and labeled `PLACEHOLDER`.
- After sessions marked GATE you must STOP and wait for my approval; acceptance is objective (counts shown in `--debug`).
- Never claim to have verified something you could not (real device, images you cannot view). Say it.

## Docs
- `docs/PERF.md`, `docs/VISUAL.md`, `docs/STATUS.md` are written from scratch by later sessions.
