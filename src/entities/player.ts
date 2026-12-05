import * as THREE from 'three';
import type { LaneIndex } from '../core';
import type { EntityAABB } from './types';
import { GAME } from '../config';

/**
 * Player entity.
 * Handles lane position, jump physics, slide state, and AABB collision bounds.
 * Renders as a simple capsule-like mesh (no external assets).
 */

export class Player {
  private readonly mesh: THREE.Mesh;
  private readonly scene: THREE.Scene;

  // Lane state
  private lane: LaneIndex = 1;
  private targetLane: LaneIndex = 1;
  private x: number = 0;
  private targetX: number = 0;

  // Jump state
  private jumpVelocity: number = 0;
  private y: number = 0; // height above ground
  private isJumping: boolean = false;
  private isSliding: boolean = false;

  // Z position (distance along track)
  private z: number = 0;

  // AABB (recomputed each frame)
  private readonly aabb: EntityAABB = {
    minX: -0.9,
    maxX: 0.9,
    minZ: -0.9,
    maxZ: 0.9,
    minY: 0,
    maxY: 1.8,
  };

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    // Simple player visual: a capsule-ish box
    const geometry = new THREE.BoxGeometry(1.4, 1.8, 1.4);
    const material = new THREE.MeshStandardMaterial({ color: 0xff00ff });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.position.set(0, 0.9, 0);
    this.mesh.castShadow = false;
    scene.add(this.mesh);
  }

  get laneIndex(): LaneIndex {
    return this.lane;
  }

  get positionX(): number {
    return this.x;
  }

  get positionZ(): number {
    return this.z;
  }

  get positionY(): number {
    return this.y;
  }

  get isJumpingState(): boolean {
    return this.isJumping;
  }

  get isSlidingState(): boolean {
    return this.isSliding;
  }

  get aabbBounds(): EntityAABB {
    return this.aabb;
  }

  get threeMesh(): THREE.Mesh {
    return this.mesh;
  }

  /** Request a lane change (-1 left, 1 right). Clamped to valid lanes. */
  requestLaneChange(direction: -1 | 1): void {
    const newLane = this.lane + direction;
    if (newLane >= 0 && newLane <= 2) {
      this.targetLane = newLane as LaneIndex;
      this.targetX = (this.targetLane - 1) * GAME.laneSpacing;
    }
  }

  /** Jump if grounded. */
  jump(): void {
    if (!this.isJumping && !this.isSliding) {
      this.isJumping = true;
      this.jumpVelocity = GAME.playerJumpForce;
    }
  }

  /** Start sliding. */
  slide(): void {
    if (!this.isJumping && !this.isSliding) {
      this.isSliding = true;
    }
  }

  /** End slide (called after slide duration or on stand up). */
  standUp(): void {
    this.isSliding = false;
  }

  /** Fixed-timestep update. */
  update(dt: number): void {
    // Lateral movement interpolation toward target lane
    const dx = this.targetX - this.x;
    const step = GAME.playerLaneChangeSpeed * dt;
    if (Math.abs(dx) > step) {
      this.x += dx > 0 ? step : -step;
    } else {
      this.x = this.targetX;
      this.lane = this.targetLane;
    }

    // Z advances with world speed (handled externally; here we just store it)
    // The caller adds speed*dt to z before or after this.

    // Jump physics
    if (this.isJumping) {
      this.y += this.jumpVelocity * dt;
      this.jumpVelocity -= GAME.playerGravity * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.isJumping = false;
        this.jumpVelocity = 0;
      }
    }

    // Slide auto-ends after a short duration (simplified: caller manages)
    // For now slide persists until standUp is called.

    // Update mesh position
    const collisionY = this.isSliding ? GAME.playerSlideHeight : GAME.playerHeight / 2;
    this.mesh.position.set(this.x, this.y + collisionY, this.z);

    // Update AABB
    this.aabb.minX = this.x - GAME.playerRadius;
    this.aabb.maxX = this.x + GAME.playerRadius;
    this.aabb.minZ = this.z - GAME.playerRadius;
    this.aabb.maxZ = this.z + GAME.playerRadius;
    const topY = this.isSliding ? GAME.playerSlideHeight : GAME.playerHeight;
    this.aabb.minY = this.y;
    this.aabb.maxY = this.y + topY;
  }

  /** Advance Z by distance (forward motion). */
  advanceZ(distance: number): void {
    this.z += distance;
  }

  /** Reset player to start state. */
  reset(): void {
    this.lane = 1;
    this.targetLane = 1;
    this.x = 0;
    this.targetX = 0;
    this.y = 0;
    this.jumpVelocity = 0;
    this.isJumping = false;
    this.isSliding = false;
    this.z = 0;
    this.mesh.position.set(0, GAME.playerHeight / 2, 0);
  }

  dispose(): void {
    (this.mesh.geometry as THREE.BufferGeometry).dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.scene.remove(this.mesh);
  }
}
