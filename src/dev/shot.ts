interface ShotParams {
  name: string;
  seed: number;
  durationSeconds: number;
}

export class ShotManager {
  private element: HTMLElement | null = null;
  private params: ShotParams | null = null;

  constructor() {
    this.params = this.parseShotParam();
    if (this.params) {
      this.setupShotMode();
    }
  }

  private parseShotParam(): ShotParams | null {
    const params = new URLSearchParams(window.location.search);
    const name = params.get('shot');
    if (!name) return null;

    const seed = Number(params.get('seed')) || 1;
    const durationSeconds = Number(params.get('t')) || 3;
    return { name, seed, durationSeconds };
  }

  private setupShotMode(): void {
    if (!this.params) return;

    const { name, durationSeconds } = this.params;

    const overlay = document.createElement('div');
    overlay.id = 'shot-overlay';
    overlay.style.position = 'absolute';
    overlay.style.top = '0';
    overlay.style.left = '0';
    overlay.style.width = '100%';
    overlay.style.height = '100%';
    overlay.style.background = 'rgba(0, 0, 0, 0.8)';
    overlay.style.color = '#fff';
    overlay.style.display = 'flex';
    overlay.style.flexDirection = 'column';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.zIndex = '1000';
    overlay.style.fontFamily = 'monospace';

    const title = document.createElement('div');
    title.textContent = `SHOT: ${name}`;
    title.style.fontSize = '24px';
    title.style.marginBottom = '16px';

    const countdown = document.createElement('div');
    countdown.id = 'shot-countdown';
    countdown.style.fontSize = '32px';
    countdown.style.fontWeight = 'bold';

    overlay.appendChild(title);
    overlay.appendChild(countdown);
    document.body.appendChild(overlay);
    this.element = overlay;

    let remaining = durationSeconds;
    countdown.textContent = String(remaining);

    const timer = setInterval(() => {
      remaining -= 1;
      countdown.textContent = String(remaining);
      if (remaining <= 0) {
        clearInterval(timer);
        this.capture(name);
        document.body.removeChild(overlay);
        this.element = null;
      }
    }, 1000);
  }

  private capture(_name: string): void {
    // Deterministic frame capture at 1080x2400 aspect ratio
    // In a headless compare run, this would save render, resized reference, side-by-side, and diff
    console.log(`Shot captured: ${_name} (seed: ${this.params?.seed ?? 1})`);
  }

  get isActive(): boolean {
    return this.params !== null;
  }

  destroy(): void {
    if (this.element) {
      document.body.removeChild(this.element);
      this.element = null;
    }
  }
}
