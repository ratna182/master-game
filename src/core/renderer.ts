import * as THREE from 'three';
import { GAME } from '../config';

/**
 * Three.js renderer wrapper.
 * Pixel ratio capped at min(devicePixelRatio, 2).
 * Handles resize, orientation change, and WebGL context loss/restore.
 * No realtime shadows, no post-processing in MVP.
 */

export interface RendererCallbacks {
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

export class GameRenderer {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly callbacks: RendererCallbacks;
  private contextLost: boolean = false;

  constructor(canvas: HTMLCanvasElement, callbacks: RendererCallbacks = {}) {
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, GAME.pixelRatioCap));
    this.renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    this.renderer.shadowMap.enabled = false;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(
      GAME.fov,
      canvas.clientWidth / canvas.clientHeight,
      GAME.nearPlane,
      GAME.farPlane
    );
    this.camera.position.set(0, GAME.cameraY, GAME.cameraZ);
    this.camera.lookAt(0, GAME.cameraY, 0);
    this.scene.add(this.camera);

    this._bindContextEvents(canvas);
    this._bindOrientationChange();
  }

  get threeScene(): THREE.Scene {
    return this.scene;
  }

  get threeCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }

  get threeRenderer(): THREE.WebGLRenderer {
    return this.renderer;
  }

  /** Draw calls from the last render (dev overlay use). */
  get drawCalls(): number {
    return this.renderer.info.render.calls;
  }

  /** Triangles from the last render (dev overlay use). */
  get triangles(): number {
    return this.renderer.info.render.triangles;
  }

  get isContextLost(): boolean {
    return this.contextLost;
  }

  resize(width: number, height: number): void {
    if (this.contextLost) return;
    const safeW = Math.max(1, width);
    const safeH = Math.max(1, height);
    const aspect = safeW / safeH;
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 1 ? Math.min(82, GAME.fov / Math.pow(aspect, 0.35)) : GAME.fov;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(safeW, safeH);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, GAME.pixelRatioCap));
  }

  /** Handle orientation change (portrait/landscape). */
  handleOrientationChange(): void {
    if (this.contextLost) return;
    const { clientWidth: w, clientHeight: h } = this.renderer.domElement;
    this.resize(w, h);
  }

  render(): void {
    if (this.contextLost) return;
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    window.removeEventListener('orientationchange', this._onOrientationChange);
    document.removeEventListener('webglcontextlost', this._onContextLost);
    document.removeEventListener('webglcontextrestored', this._onContextRestored);
    this.renderer.dispose();
  }

  /* ---------- private ---------- */

  private readonly _onContextLost = (event: Event): void => {
    event.preventDefault();
    this.contextLost = true;
    this.callbacks.onContextLost?.();
  };

  private readonly _onContextRestored = (): void => {
    this.contextLost = false;
    this.callbacks.onContextRestored?.();
  };

  private readonly _onOrientationChange = (): void => {
    this.handleOrientationChange();
  };

  private _bindContextEvents(canvas: HTMLCanvasElement): void {
    canvas.addEventListener('webglcontextlost', this._onContextLost);
    canvas.addEventListener('webglcontextrestored', this._onContextRestored);
  }

  private _bindOrientationChange(): void {
    window.addEventListener('orientationchange', this._onOrientationChange);
  }
}
