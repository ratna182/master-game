import * as THREE from 'three';
import type { LaneIndex } from '../core';
import type { EntityAABB } from './types';
import { GAME } from '../config';
import { PlayerRenderer } from './player-renderer';

/** Player state machine. */
export type PlayerState = 'running' | 'jumping' | 'sliding' | 'dead';

/**
 * Player entity.
 * Owns the state machine, lane/position, jump arc, slide timer, lane-change
 * tween, and lane-space AABB. Delegates mesh construction/posing to
 * PlayerRenderer. Zero allocations in update().
 */
export class Player {
  private readonly renderer: PlayerRenderer;

  // State machine
  private state: PlayerState = 'running';

  // Lane / position
  private lane: LaneIndex = 1;
  private targetLane: LaneIndex = 1;
  private x = 0;
  private targetX = 0;
  private y = 0;
  private z = 0;

  // Jump arc (sine over jumpDuration = 2 * apex)
  private jumpTime = 0;
  private jumpDuration = 0;

  // Slide timer
  private slideTime = 0;

  // Lane-change ease-out tween
  private laneChangeTime = 0;
  private laneChangeStartX = 0;

  // Animation clock
  private animTime = 0;

  // AABB (recomputed each tick, no allocation)
  private readonly aabb: EntityAABB = {
    minX: -0.9,
    maxX: 0.9,
    minZ: -0.9,
    maxZ: 0.9,
    minY: 0,
    maxY: 1.8,
  };

  constructor(scene: THREE.Scene) {
    this.renderer = new PlayerRenderer(scene);
  }

  /* ---------- getters ---------- */

  get laneIndex(): LaneIndex {
    return this.lane;
  }

  get positionX(): number {
    return this.x;
  }

  get positionY(): number {
    return this.y;
  }

  get positionZ(): number {
    return this.z;
  }

  get stateName(): PlayerState {
    return this.state;
  }

  get isDead(): boolean {
    return this.state === 'dead';
  }

  /** Shadow scale (1.0 on ground, lower near jump apex). */
  get shadowScale(): number {
    if (this.state !== 'jumping') return 1.0;
    const progress = Math.min(this.jumpTime / this.jumpDuration, 1);
    // Sine arch: 1.0 at takeoff/landing, ~0.4 at apex
    return 1 - Math.sin(progress * Math.PI) * 0.6;
  }

  get threeMesh(): THREE.Group {
    return this.renderer.root;
  }

  /* ---------- input actions ---------- */

  /** Request a lane change (-1 left, 1 right). Starts a 120ms ease-out tween. */
  requestLaneChange(direction: -1 | 1): void {
    if (this.state === 'dead') return;
    const newLane = this.lane + direction;
    if (newLane < 0 || newLane > 2) return;
    this.targetLane = newLane as LaneIndex;
    this.targetX = (this.targetLane - 1) * GAME.laneSpacing;
    this.laneChangeStartX = this.x;
    this.laneChangeTime = 0;
  }

  /** Jump (grounded only). */
  jump(): void {
    if (this.state === 'dead' || this.state === 'jumping') return;
    this.state = 'jumping';
    this.jumpTime = 0;
    this.jumpDuration = GAME.playerJumpApexSeconds * 2;
  }

  /** Start sliding. */
  slide(): void {
    if (this.state === 'dead' || this.state === 'jumping') return;
    this.state = 'sliding';
    this.slideTime = 0;
  }

  /** Stand up from a slide. */
  standUp(): void {
    if (this.state === 'sliding') {
      this.state = 'running';
      this.slideTime = 0;
    }
  }

  /** Game over. */
  die(): void {
    this.state = 'dead';
  }

  /** Reset to start state. */
  reset(): void {
    this.state = 'running';
    this.lane = 1;
    this.targetLane = 1;
    this.x = 0;
    this.targetX = 0;
    this.y = 0;
    this.z = 0;
    this.jumpTime = 0;
    this.jumpDuration = 0;
    this.slideTime = 0;
    this.laneChangeTime = 0;
    this.animTime = 0;
    this.renderer.root.position.set(0, 0, 0);
    this.renderer.root.rotation.set(0, 0, 0);
    this.renderer.reset();
  }

  /** Advance Z by distance (forward motion; kept for API compatibility). */
  advanceZ(distance: number): void {
    this.z += distance;
  }

  /* ---------- fixed-timestep update ---------- */

  /** Fixed-timestep update. Runs the state machine, tween, and procedural pose. Zero allocations. */
  update(dt: number): void {
    this.animTime += dt;

    // ---------- lane-change ease-out tween ----------
    if (this.laneChangeTime < GAME.playerLaneChangeDuration) {
      this.laneChangeTime += dt;
      const t = Math.min(this.laneChangeTime / GAME.playerLaneChangeDuration, 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      this.x = this.laneChangeStartX + (this.targetX - this.laneChangeStartX) * eased;
      if (t >= 1) {
        this.x = this.targetX;
        this.lane = this.targetLane;
      }
    } else {
      this.x = this.targetX;
    }

    // ---------- state machine ----------
    if (this.state === 'jumping') {
      this.jumpTime += dt;
      const progress = this.jumpTime / this.jumpDuration;
      // Sine arch over the full jump (up + down)
      this.y = GAME.playerJumpHeight * Math.sin(progress * Math.PI);
      if (progress >= 1) {
        this.y = 0;
        this.state = 'running';
      }
    } else if (this.state === 'sliding') {
      this.slideTime += dt;
      if (this.slideTime >= GAME.playerSlideSeconds) {
        this.state = 'running';
        this.slideTime = 0;
      }
    } else {
      // running
      this.y = 0;
    }

    // ---------- procedural pose ----------
    this.renderer.applyPose(this.state, this.animTime);

    // Place root at world position (feet near ground, body centered)
    this.renderer.root.position.set(this.x, this.y + GAME.playerHeight / 2, this.z);

    // ---------- AABB ----------
    this._updateAABB();
  }

  /* ---------- private ---------- */

  /** Recompute lane-space AABB for collision. Zero allocations. */
  private _updateAABB(): void {
    const topY = this.state === 'sliding' ? GAME.playerSlideHeight : GAME.playerHeight;
    this.aabb.minX = this.x - GAME.playerRadius;
    this.aabb.maxX = this.x + GAME.playerRadius;
    this.aabb.minZ = this.z - GAME.playerRadius;
    this.aabb.maxZ = this.z + GAME.playerRadius;
    this.aabb.minY = this.y;
    this.aabb.maxY = this.y + topY;
  }

  dispose(): void {
    this.renderer.dispose();
  }
}
