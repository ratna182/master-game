/**
 * Dev-only debug overlay: FPS, draw calls, triangles.
 * Excluded from production builds via import.meta.env.DEV guard.
 */

export class DevOverlay {
  private readonly container: HTMLElement;
  private readonly fpsEl!: HTMLElement;
  private readonly drawCallsEl!: HTMLElement;
  private readonly trianglesEl!: HTMLElement;
  private readonly enabled: boolean;
  private lastTime: number = performance.now();
  private frames: number = 0;
  private fps: number = 0;

  constructor() {
    this.enabled = import.meta.env.DEV;
    if (!this.enabled) {
      this.container = document.createElement('div');
      return;
    }

    this.container = document.createElement('div');
    this.container.id = 'dev-overlay';
    this.container.style.cssText = `
      position: fixed;
      top: 10px;
      left: 10px;
      z-index: 10000;
      background: rgba(0, 0, 0, 0.7);
      color: #0f0;
      font-family: monospace, monospace;
      font-size: 12px;
      padding: 8px;
      border-radius: 4px;
      pointer-events: none;
      user-select: none;
      line-height: 1.4;
    `;

    this.fpsEl = document.createElement('div');
    this.drawCallsEl = document.createElement('div');
    this.trianglesEl = document.createElement('div');

    this.container.appendChild(this.fpsEl);
    this.container.appendChild(this.drawCallsEl);
    this.container.appendChild(this.trianglesEl);
    document.body.appendChild(this.container);
  }

  /** Call once per frame with the renderer to update stats. */
  tick(drawCalls: number, triangles: number): void {
    if (!this.enabled) return;

    const now = performance.now();
    this.frames++;
    const delta = now - this.lastTime;
    if (delta >= 1000) {
      this.fps = Math.round((this.frames * 1000) / delta);
      this.frames = 0;
      this.lastTime = now;
    }

    this.fpsEl.textContent = `FPS: ${this.fps}`;
    this.drawCallsEl.textContent = `Draw calls: ${drawCalls}`;
    this.trianglesEl.textContent = `Triangles: ${triangles}`;
  }

  destroy(): void {
    if (this.container && this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }
  }
}
