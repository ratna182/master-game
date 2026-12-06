import * as THREE from 'three';
import { GAME } from '../config';

/**
 * Third-person chase camera.
 * Follows the player's X position with damped interpolation,
 * stays slightly elevated and behind the player.
 * FOV ~60 per config.
 */

export class ChaseCamera {
  private readonly camera: THREE.PerspectiveCamera;
  private targetX: number = 0;
  private currentX: number = 0;

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
    this.camera.position.set(0, GAME.cameraY, GAME.cameraZ);
    this.camera.lookAt(0, GAME.cameraY, 0);
  }

  /** Set the target X position (lane center) to chase. */
  setTargetX(x: number): void {
    this.targetX = x;
  }

  /** Damped follow update. Call once per frame. */
  update(dt: number): void {
    // Exponential approach toward target (frame-rate independent)
    const alpha = 1 - Math.exp(-GAME.cameraDamping * dt);
    this.currentX += (this.targetX - this.currentX) * alpha;

    this.camera.position.x = this.currentX;
    this.camera.position.y = GAME.cameraY;
    this.camera.position.z = GAME.cameraZ;
    this.camera.lookAt(this.currentX, GAME.cameraY, 0);
  }
}
