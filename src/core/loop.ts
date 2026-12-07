import { SIM_TICK_SECONDS, MAX_STEPS_PER_FRAME } from '../config/voxel';

export interface LoopCallbacks {
  onTick(deltaSeconds: number): void;
  onRender(interpolationAlpha: number): void;
}

export class GameLoop {
  private accumulator = 0;
  private lastTime = 0;
  private running = false;
  private rafId: number | null = null;
  private callbacks: LoopCallbacks | null = null;

  setCallbacks(callbacks: LoopCallbacks): void {
    this.callbacks = callbacks;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.accumulator = 0;
    this.lastTime = performance.now();
    this.tick();
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  get isRunning(): boolean {
    return this.running;
  }

  private tick = (): void => {
    if (!this.running || !this.callbacks) {
      return;
    }

    const now = performance.now();
    let frameTime = (now - this.lastTime) / 1000;
    this.lastTime = now;

    frameTime = Math.min(frameTime, 0.25);

    this.accumulator += frameTime;

    let steps = 0;
    while (this.accumulator >= SIM_TICK_SECONDS && steps < MAX_STEPS_PER_FRAME) {
      this.callbacks.onTick(SIM_TICK_SECONDS);
      this.accumulator -= SIM_TICK_SECONDS;
      steps += 1;
    }

    const interpolationAlpha = this.accumulator / SIM_TICK_SECONDS;
    this.callbacks.onRender(interpolationAlpha);

    this.rafId = requestAnimationFrame(this.tick);
  };
}
