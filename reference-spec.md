# Fruit Catcher Kiosk Game - Mechanics Specification

Generated from codebase analysis of `D:\Project\game inter`. All values and behaviors derived from source code inspection.

## 1. Game Loop

- **Timing**: Delta-time based, driven by PIXI `ticker.add()` callback
- **Delta parameter**: Passed as `number` (milliseconds) from PIXI ticker
- **Per-frame updates**:
  - Decrements `remainingTime` by `delta / 1000` (converts ms to seconds)
  - Updates score UI: `this.uiScore.innerText = \`Score: ${this.score}\``
  - Updates lives UI (also serves as timer display): `this.uiLives.innerText = \`Lives: ${this.lives}\``
  - Checks time limit: if `remainingTime <= 0`, calls `endGame()` → sets state to `Gameover`
  - Spawns items if `now - lastSpawn > pool.config.spawnInterval` (default 800ms)
  - Updates pool: `this.pool.update(delta)`
  - Checks collisions: `this.checkCollisions()`

## 2. Spawner

- **Interval**: `pool.config.spawnInterval` (default `800` ms)
- **X position**: Random within bounds: `80 + Math.random() * (logicalWidth - 160)` → range `[80, logicalWidth - 80]`
- **Y position**: Always starts at `0` (top of screen)
- **Item type**: Randomly selected from `Object.keys(pool.config.pointsPerItem)` keys
- **Execution**: Called from `spawnItem()` → `this.pool.spawn(type, x, 0)`
- **Queue**: Spawn requests queued and processed in `pool.update()` to avoid blocking game loop

## 3. Item Movement

- **Velocity**: 
  - Y: `config.minSpeed + Math.random() * (config.maxSpeed - config.minSpeed)` then multiplied by `dirY = 1 + Math.random() * 0.5` → range `[150, 450]` px/s (with default config)
  - X: `(Math.random() - 0.5) * 50` → horizontal spread ±25 px per frame, randomized at spawn
- **Horizontal spread**: At spawn: `startX = max(width/2, min(logicalWidth - width/2, x + (Math.random() - 0.5) * 80))`
- **Deactivation**: Item deactivates (`this.active = false`) when `sprite.y > logicalHeight + height` (off-screen bottom)
- **Rotation**: No rotation applied; items fall vertically
- **Sprite**: `PIXI.Graphics` `roundRect` with 4px corner radius

## 4. Controls

- **Primary**: Pointer/touch events
  - `pointerdown`, `pointermove`, `pointerup` listeners on `window`
  - On touch events: uses `touch.touches[0]` for first touch coordinates
  - On pointer events: uses `clientX`/`clientY` directly
  - Calls `this.player.update(0, logicalWidth, logicalHeight, pointer)` with pointer position
- **Keyboard fallback** (desktop):
  - `ArrowLeft`: moves player left by 50px: `player.update(0, logicalWidth, logicalHeight, { x: player.sprite.x - 50, y: 0 })`
  - `ArrowRight`: moves player right by 50px: `player.update(0, logicalWidth, logicalHeight, { x: player.sprite.x + 50, y: 0 })`
  - `Enter` / `Space`: triggers `handleStartOrRestart()` (starts or restarts game)
- **Player update**: Moves `sprite.x` based on pointer delta; clamps within logical bounds

## 5. Collision Detection

- **Hitbox shape**: Axis-aligned rectangles (AABB)
- **Basket (player) rect**:
  - `x: player.sprite.x`
  - `y: player.sprite.y`
  - `width: player.getWidth()`
  - `height: player.getHeight()`
- **Item rect**:
  - `x: item.sprite.x - item.getWidth() / 2` (centered at sprite position)
  - `y: item.sprite.y - item.getHeight() / 2` (centered at sprite position)
  - `width: item.getWidth()`
  - `height: item.getHeight()`
- **Detection function**: `rectIntersect(basketRect, itemRect)` from `./collision`
- **On collision**:
  - Increases score by `item.score` (per type: apple 10, banana 20, cherry 5, orange 15, pineapple 25)
  - Deactivates item: `item.setActive(false)`
  - Checks high score: if `score > GameStorage.getHighScore()`, calls `GameStorage.setHighScore(score)` and updates UI

## 6. Scoring & Lives/Timer

- **Initial lives**: `3` (config `livesStart: 3`)
- **Timer**: `remainingTime` starts at `120` seconds (config `timeLimit: 120`)
- **Scoring**:
  - Per-item values from `config.pointsPerItem`: apple 10, banana 20, cherry 5, orange 15, pineapple 25
  - Score accumulates; displayed as `this.uiScore.innerText = \`Score: ${this.score}\``
- **High score persistence**: Stored in `localStorage` via `GameStorage` class
  - `GameStorage.getHighScore()` returns stored value (default 0)
  - `GameStorage.setHighScore(score)` stores if new high score
  - UI high score display: `this.uiHighScore.innerText = \`High: ${score}\``
- **Game end conditions**:
  - Time expires: `remainingTime <= 0` → `endGame()` → state `Gameover`
  - No explicit "lives lost" mechanic; game ends only on time expiration
- **Auto-reset**: After `3000ms` (3s) in Gameover state if no user interaction → triggers `AutoReset` → hides gameover, shows start screen, resets to `Idle`

## 7. Difficulty Progression

- **No automatic difficulty increase** in the current implementation
- **Configurable parameters** that could be adjusted for difficulty:
  - `spawnInterval`: controls how frequently items spawn (default 800ms; lower = harder)
  - `minSpeed` / `maxSpeed`: fall speed range (default 150-300 px/s; higher = harder)
  - `pointsPerItem`: per-type scoring weights
  - `itemWidth` / `itemHeight`: hitbox size affecting collision ease
- **No dynamic scaling** based on score or level; all parameters remain fixed per game session

## 8. State Flow

### State Machine (15s inactivity timeout)

| State         | Transitions                          | Actions on Enter                                                                 |
|---------------|--------------------------------------|----------------------------------------------------------------------------------|
| **Idle**      | → Playing (via `handleStartOrRestart()`) | Shows start screen, resets game state                                            |
| **Playing**   | → Gameover (time expires)             | Hides start screen, starts game loop, starts inactivity timer (15s)              |
|               | → Gameover (collision not time-based) | —                                                                               |
| **Gameover**  | → AutoReset (after 3s no interaction) | Shows game over screen, stops game loop, checks/persists high score              |
|               | → Idle (via restart button)           | —                                                                               |
| **AutoReset** | → Idle                                | Hides game over screen, shows start screen                                       |

- **Inactivity timer**: 15 seconds of no user input → auto-transitions from Playing → AutoReset
- **Auto-reset timer**: 3 seconds after Gameover entry → auto-transitions to Idle if no interaction
- **Restart**: `restart()` method resets `score=0`, `remainingTime=120`, `lives=3`, disposes pool, creates new Pool, shows start screen
- **State transitions guarded** by `stateMachine.getCurrent()` and `stateMachine.setState()`

## 9. Animations & Feedback

- **Item appearance**: `Graphics.roundRect(0, 0, width, height, 4)` with fill color from `config.colors[type]`; random horizontal spread on spawn
- **Score update**: UI text update each frame (`this.uiScore.innerText = \`Score: ${this.score}\``)
- **High score update**: UI text update when new high score achieved
- **Game over screen**: Fades in via `display: flex` CSS; shows "Final Score: {score}"
- **Restart button**: Appears on game over screen; on click triggers `restart()`
- **No particle effects**, shake, or audio cues in current implementation
- **No visual feedback** for successful catches beyond score increment

## 10. Edge Cases & Unhandled Scenarios

- **Time expiration mid-spawn**: Game loop checks `remainingTime <= 0` before spawning; if time runs out during item fall, item continues falling but no new items spawn
- **Multiple simultaneous touches**: Only first touch (`touches[0]`) processed; no multi-touch support
- **Window resize**: `computeScale()` recalculates on init; canvas dimensions fixed after initial setup
- **Device pixel ratio**: Capped at 2: `Math.min(window.devicePixelRatio || 1, 2)`
- **Portrait-only**: Game logical resolution is 1080x1920 portrait; no landscape support
- **Kiosk mode**: `enableKioskPointer()` and `disableScroll()` called on init; `touch-action: none`, `user-select: none` in CSS
- **Audio**: `AudioManager` instantiated but no explicit sound loading/playback visible in code
- **Portrait letterboxing**: Canvas centered with `margin: 0 auto`; side bars if aspect ratio differs

---

## Verification Status

All values and behaviors extracted from source code at `src/game/game.ts`, `src/game/pool.ts`, `src/game/item.ts`, `src/config.ts`, `src/types.ts`, `src/core/storage.ts`. No code executed; specifications derived from code inspection only.

## Unresolvable from Evidence

The following could NOT be determined from the codebase evidence:

- Exact `rectIntersect` algorithm implementation (located in `./collision` — not fully inspected)
- `Player` class `getWidth()` / `getHeight()` exact return values beyond what's in code
- `GameStorage` `getHighScore`/`setHighScore` exact `localStorage` key names
- `StateMachine` inactivity timer exact threshold beyond the documented 15s / 3s values
- Whether `remainingTime` display during gameplay shows "Lives" or actual timer (code reuses `uiLives` for both)
- Full keyboard mapping beyond ArrowLeft/ArrowRight/Enter/Space
- Any server-side or network components (offline single-player only)
- Graphic asset paths or image usage (all items drawn procedurally via PIXI Graphics)