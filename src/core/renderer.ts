import * as THREE from 'three';

export function clampPixelRatio(dpr: number): number {
  return Math.min(Math.max(dpr, 1), 2);
}

export const DEFAULT_PIXEL_RATIO = clampPixelRatio(window.devicePixelRatio ?? 1);

export interface RendererOptions {
  container: HTMLElement;
  pixelRatio?: number;
  antialias?: boolean;
}

export class GameRenderer {
  private renderer: THREE.WebGLRenderer;
  private container: HTMLElement;
  private contextLost = false;
  private resizeHandler: () => void;
  private orientationHandler: () => void;

  constructor(options: RendererOptions) {
    this.container = options.container;
    const pixelRatio = options.pixelRatio ?? DEFAULT_PIXEL_RATIO;
    this.renderer = new THREE.WebGLRenderer({
      antialias: options.antialias ?? true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);

    this.container.appendChild(this.renderer.domElement);

    this.resizeHandler = this.onResize.bind(this);
    this.orientationHandler = this.onResize.bind(this);

    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost.bind(this));
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.onContextRestored.bind(this)
    );
    window.addEventListener('resize', this.resizeHandler);
    window.addEventListener('orientationchange', this.orientationHandler);
  }

  private onContextLost(): void {
    this.contextLost = true;
  }

  private onContextRestored(): void {
    this.contextLost = false;
  }

  private onResize(): void {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width > 0 && height > 0) {
      this.renderer.setSize(width, height);
    }
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    if (this.contextLost) return;
    this.renderer.render(scene, camera);
  }

  setPixelRatio(dpr: number): void {
    this.renderer.setPixelRatio(clampPixelRatio(dpr));
  }

  dispose(): void {
    this.renderer.dispose();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost.bind(this));
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.onContextRestored.bind(this)
    );
    window.removeEventListener('resize', this.resizeHandler);
    window.removeEventListener('orientationchange', this.orientationHandler);
  }

  get domElement(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  get pixelRatio(): number {
    return this.renderer.getPixelRatio();
  }
}
