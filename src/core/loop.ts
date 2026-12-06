import type { SimState } from './types';
import { GAME } from '../config';

/**
 * Fixed-timestep simulation loop at 1/60 s, separate from render.
 * Uses interpolation for smooth rendering at any display refresh rate.
 * Guarantees identical behavior at 60/90/120 Hz.
 */

export interface LoopCallbacks {
  onSimTick: (dt: number, state: SimState) => void;
  onRender: (alpha: number, state: SimState) => void;
}

export class FixedLoop {
  private readonly callbacks: LoopCallbacks;
  private readonly state: SimState;
  private accumulator: number;
  private lastTime: number;
  private running: boolean;
  private rafId: number | null = null;

  constructor(callbacks: LoopCallbacks) {
    this.callbacks = callbacks;
    this.state = {
      deltaTime: GAME.fixedDeltaTime,
      elapsedSeconds: 0,
      distance: 0,
      speed: GAME.baseSpeed,
      paused: false,
      gameOver: false,
    };
    this.accumulator = 0;
    this.lastTime = performance.now();
    this.running = false;
  }

  /** Start the loop. */
  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this._tick();
  }

  /** Stop the loop. */
  stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /** Pause/unpause simulation. Render continues (frozen). */
  setPaused(paused: boolean): void {
    this.state.paused = paused;
    if (!paused) {
      this.lastTime = performance.now();
    }
  }

  get isPaused(): boolean {
    return this.state.paused;
  }

  get isGameOver(): boolean {
    return this.state.gameOver;
  }

  get stateReadonly(): SimState {
    return this.state;
  }

  private _tick(): void {
    if (!this.running) return;

    const now = performance.now();
    let frameTime = (now - this.lastTime) / 1000;
    this.lastTime = now;

    // Cap frame time to avoid spiral of death after tab switch
    if (frameTime > 0.25) frameTime = 0.25;

    if (!this.state.paused && !this.state.gameOver) {
      this.accumulator += frameTime;

      // Fixed timestep simulation
      let subSteps = 0;
      while (this.accumulator >= GAME.fixedDeltaTime && subSteps < GAME.maxSubSteps) {
        this.callbacks.onSimTick(GAME.fixedDeltaTime, this.state);
        this.state.elapsedSeconds += GAME.fixedDeltaTime;
        this.accumulator -= GAME.fixedDeltaTime;
        subSteps++;
      }
    }

    // Interpolation alpha for render (0..1)
    const alpha = !this.state.paused ? this.accumulator / GAME.fixedDeltaTime : 0;
    this.callbacks.onRender(alpha, this.state);

    this.rafId = requestAnimationFrame(() => this._tick());
  }
}
