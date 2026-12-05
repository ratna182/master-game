/**
 * Lane-space AABB collision.
 * No physics engine: simple AABB overlap test in X-Z space with Y consideration.
 * Zero allocations: uses scratch vectors.
 */

import type { EntityAABB } from '../entities/types';

/** Test AABB overlap between two axis-aligned boxes. */
export function aabbOverlap(a: EntityAABB, b: EntityAABB): boolean {
  return (
    a.minX < b.maxX &&
    a.maxX > b.minX &&
    a.minZ < b.maxZ &&
    a.maxZ > b.minZ &&
    a.minY < b.maxY &&
    a.maxY > b.minY
  );
}

/** Compute player AABB at a given position/state (no allocation). */
export function computePlayerAABB(
  x: number,
  y: number,
  z: number,
  isSliding: boolean,
  out: EntityAABB
): void {
  const fullHeight = isSliding ? 0.9 : 1.8;
  out.minX = x - 0.9;
  out.maxX = x + 0.9;
  out.minZ = z - 0.9;
  out.maxZ = z + 0.9;
  out.minY = y;
  out.maxY = y + fullHeight;
}

/** Compute obstacle AABB (no allocation). */
export function computeObstacleAABB(
  obs: {
    x: number;
    z: number;
    halfWidth: number;
    halfDepth: number;
    halfHeight: number;
    yBase: number;
  },
  out: EntityAABB
): void {
  out.minX = obs.x - obs.halfWidth;
  out.maxX = obs.x + obs.halfWidth;
  out.minZ = obs.z - obs.halfDepth;
  out.maxZ = obs.z + obs.halfDepth;
  out.minY = obs.yBase;
  out.maxY = obs.yBase + obs.halfHeight * 2;
}

/** Compute collectible AABB (no allocation). */
export function computeCollectibleAABB(
  col: {
    x: number;
    z: number;
    halfWidth: number;
    halfDepth: number;
    halfHeight: number;
    yBase: number;
  },
  out: EntityAABB
): void {
  out.minX = col.x - col.halfWidth;
  out.maxX = col.x + col.halfWidth;
  out.minZ = col.z - col.halfDepth;
  out.maxZ = col.z + col.halfDepth;
  out.minY = col.yBase;
  out.maxY = col.yBase + col.halfHeight * 2;
}
