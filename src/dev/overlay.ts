import type { GameRenderer } from '../core/renderer';

export class DebugOverlay {
  private element: HTMLElement;
  private enabled = false;
  private frameCount = 0;
  private lastTime = 0;
  private fps = 0;

  constructor(private renderer: GameRenderer) {
    this.element = document.getElementById('debug-overlay') as HTMLElement;
    this.enabled = this.parseDebugParam();
    this.element.hidden = !this.enabled;
    this.lastTime = performance.now();
  }

  private parseDebugParam(): boolean {
    const params = new URLSearchParams(window.location.search);
    return params.has('debug');
  }

  update(rendererInfo: { drawCalls: number; triangles: number }): void {
    if (!this.enabled) return;

    const now = performance.now();
    this.frameCount += 1;
    if (now - this.lastTime >= 1000) {
      this.fps = this.frameCount;
      this.frameCount = 0;
      this.lastTime = now;
    }

    const pr = this.renderer.pixelRatio;
    this.element.textContent = `FPS: ${this.fps} | DrawCalls: ${rendererInfo.drawCalls} | Tris: ${rendererInfo.triangles} | PR: ${pr}`;
    this.element.hidden = false;
  }

  destroy(): void {
    this.element.hidden = true;
  }
}
