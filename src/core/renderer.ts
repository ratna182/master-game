import * as THREE from 'three';
import { GAME } from '../config';

/**
 * Three.js renderer wrapper.
 * Pixel ratio capped at min(devicePixelRatio, 2).
 * No realtime shadows, no post-processing in MVP.
 */

export class GameRenderer {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;

  constructor(canvas: HTMLCanvasElement) {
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

  resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, GAME.pixelRatioCap));
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.renderer.dispose();
  }
}
