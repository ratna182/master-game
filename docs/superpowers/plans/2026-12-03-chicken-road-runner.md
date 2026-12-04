# Chicken Road 3D Runner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a self-contained 3D chicken runner web game with procedural assets, economy progression and a grand-win finish, running inside the existing Vite + TypeScript + Three.js setup on the `chicken-run` branch.

**Architecture:** Replace the old game entry point with a new `src/chicken/` module. All geometry and textures are generated in code (Three.js primitives + CanvasTexture), so there are no external asset loads. Pure economy/state helpers live in a separate file so they can be self-checked without a browser.

**Tech Stack:** Vite 5, TypeScript, Three.js, Web Audio API, DOM/CSS HUD.

**Spec:** `C:/Users/SKEMA 3D DESIGN/Downloads/prompt_opencode_rea_chicken_road_3d_runner.md`

## Global Constraints

- Portrait 9:16 container centred on desktop, full viewport on mobile.
- `touch-action: none`; no scroll, no pull-to-refresh.
- Camera FOV 50–55°, offset `[0, 4.2, 6.8]`, lookAt `[0, 1.2, -6]`, `FogExp2('#6b79a6', 0.022)`.
- Forward speed 16 units/s, analog lateral range `x ∈ [-3.2, 3.2]`, lerp 0.15.
- Run duration 24–26 s to finish; balance starts `1.00` with `€` format.
- Multipliers: 1, 2, 5, 6, 9, 10; max 10.
- Obstacles do not kill; they reset multiplier, shake camera and knock back lightly.
- Finish: giant golden egg X10 → `finalGrandWin = Math.round(balance * 10)`.
- No external models, textures, images or audio files.

## Review Focus

- Coin value still scales correctly at 0–30% and 70–100% distance.
- Multiplier never exceeds 10 and obstacle reset is immediate.
- Touch drag maps to target X and does not scroll the page.
- Objects behind the camera are disposed/removed (no unbounded growth).
- Restart fully resets balance, multiplier, distance and generated world.

## Tasks

- [ ] **Task 1: Portrait shell + entry point.** Create `src/chicken/styles.css` and rewrite `src/main.ts` to boot `new ChickenRoad(container)`. Verify `npm run build`.
- [ ] **Task 2: Economy core.** Create `src/chicken/economy.ts` with `createState`, `coinValue(distancePct)`, `collectCoin`, `setMultiplier`, `hitObstacle`, `grandWin` and a tiny assert-based self-check. Verify expected values at progress 0.1/0.8 and final win.
- [ ] **Task 3: Procedural assets.** Create `src/chicken/assets.ts` exporting `createChicken`, `createCoin`, `createMultiplierOrb`, `createSlime`, `createBarrel`, `createGoldenEgg`, `createWorldChunk` with CanvasTexture materials.
- [ ] **Task 4: Game runtime.** Create `src/chicken/game.ts` with camera, lights, fog, input, 60 FPS loop, spawn/recycle, collision, animations, camera shake and dispose.
- [ ] **Task 5: HUD + audio + victory.** Create `src/chicken/hud.ts` and `src/chicken/audio.ts`: balance/multiplier cards, tutorial hand, flying banknotes, big-win overlay with coin rain and count-up, Web Audio cues.
- [ ] **Task 6: Verify.** `npm run build`, `npx cap sync android`, browser smoke test in portrait emulation, confirm no console errors.
