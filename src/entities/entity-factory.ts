import type { LaneIndex } from '../core';
import { ObstacleType, CollectibleType } from './types';
import { GAME } from '../config';

/**
 * Obstacle instance data (lightweight, no rendering).
 * Rendered via InstancedGroup; collision via lane-space AABB.
 */

export interface Obstacle {
  id: number;
  type: ObstacleType;
  lane: LaneIndex;
  z: number;
  active: boolean;
  // AABB half-extents in world units (for collision)
  halfWidth: number;
  halfDepth: number;
  halfHeight: number;
  // y offset (bottom of obstacle)
  yBase: number;
}

/** Create a low barrier (jump over). */
export function createLowBarrier(id: number, lane: LaneIndex, z: number): Obstacle {
  return {
    id,
    type: ObstacleType.LowBarrier,
    lane,
    z,
    active: true,
    halfWidth: 1.6,
    halfDepth: 0.6,
    halfHeight: 0.9,
    yBase: 0,
  };
}

/** Create a tall wall (change lane). */
export function createTallWall(id: number, lane: LaneIndex, z: number): Obstacle {
  return {
    id,
    type: ObstacleType.TallWall,
    lane,
    z,
    active: true,
    halfWidth: 1.6,
    halfDepth: 0.6,
    halfHeight: 2.0,
    yBase: 0,
  };
}

/** Create a train (change lane, long). */
export function createTrain(id: number, lane: LaneIndex, z: number): Obstacle {
  return {
    id,
    type: ObstacleType.Train,
    lane,
    z,
    active: true,
    halfWidth: 2.5,
    halfDepth: 3.0,
    halfHeight: 1.8,
    yBase: 0,
  };
}

/** Create a floor gap (jump over). */
export function createFloorGap(id: number, lane: LaneIndex, z: number): Obstacle {
  return {
    id,
    type: ObstacleType.FloorGap,
    lane,
    z,
    active: true,
    halfWidth: 1.6,
    halfDepth: 2.0,
    halfHeight: 0.1,
    yBase: 0,
  };
}

/**
 * Collectible instance data (lightweight, no rendering).
 */

export interface Collectible {
  id: number;
  type: CollectibleType;
  lane: LaneIndex;
  z: number;
  active: boolean;
  halfWidth: number;
  halfDepth: number;
  halfHeight: number;
  yBase: number;
  value: number;
}

export function createCoin(id: number, lane: LaneIndex, z: number): Collectible {
  return {
    id,
    type: CollectibleType.Coin,
    lane,
    z,
    active: true,
    halfWidth: 0.5,
    halfDepth: 0.5,
    halfHeight: 0.5,
    yBase: 0.5,
    value: GAME.coinValue,
  };
}

export function createGem(id: number, lane: LaneIndex, z: number): Collectible {
  return {
    id,
    type: CollectibleType.Gem,
    lane,
    z,
    active: true,
    halfWidth: 0.5,
    halfDepth: 0.5,
    halfHeight: 0.5,
    yBase: 0.5,
    value: GAME.gemValue,
  };
}

export function createShield(id: number, lane: LaneIndex, z: number): Collectible {
  return {
    id,
    type: CollectibleType.Shield,
    lane,
    z,
    active: true,
    halfWidth: 0.5,
    halfDepth: 0.5,
    halfHeight: 0.5,
    yBase: 0.5,
    value: 0,
  };
}

export function createMultiplier(id: number, lane: LaneIndex, z: number): Collectible {
  return {
    id,
    type: CollectibleType.Multiplier,
    lane,
    z,
    active: true,
    halfWidth: 0.5,
    halfDepth: 0.5,
    halfHeight: 0.5,
    yBase: 0.5,
    value: 0,
  };
}

export function createMagnet(id: number, lane: LaneIndex, z: number): Collectible {
  return {
    id,
    type: CollectibleType.Magnet,
    lane,
    z,
    active: true,
    halfWidth: 0.5,
    halfDepth: 0.5,
    halfHeight: 0.5,
    yBase: 0.5,
    value: 0,
  };
}
