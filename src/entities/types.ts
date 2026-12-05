/**
 * Entity types and shared data structures for the game world.
 */

import type { LaneIndex } from '../core';

/** Kind of entity. */
export enum EntityKind {
  Player = 'player',
  Obstacle = 'obstacle',
  Collectible = 'collectible',
}

/** Specific obstacle shapes (distinguished by shape, not just color). */
export enum ObstacleType {
  LowBarrier = 'low-barrier', // horizontal bar on posts -> jump
  TallWall = 'tall-wall', // stacked barrier -> change lane
  Train = 'train', // locomotive -> change lane
  FloorGap = 'floor-gap', // missing floor -> jump
}

/** Specific collectible types. */
export enum CollectibleType {
  Coin = 'coin',
  Shield = 'shield',
  Multiplier = 'multiplier',
  Magnet = 'magnet',
  Gem = 'gem',
}

/** Lane-space position of an entity. */
export interface LanePosition {
  lane: LaneIndex; // 0 left, 1 center, 2 right
  z: number; // distance along track (world units)
}

/** AABB for lane-space collision. */
export interface EntityAABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
}

/** State of a collectible power-up on the player. */
export interface ActivePowerUp {
  type: CollectibleType.Shield | CollectibleType.Multiplier | CollectibleType.Magnet;
  expiresAt: number; // elapsedSeconds when it expires
}
