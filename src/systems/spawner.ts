import type { LaneIndex } from '../core';
import type { Obstacle, Collectible } from '../entities';
import {
  createLowBarrier,
  createTallWall,
  createTrain,
  createFloorGap,
  createCoin,
  createGem,
} from '../entities/entity-factory';
import { getDifficultyTier, getSpawnInterval, getMaxObstacles } from '../config/game';

/**
 * Pattern spawner.
 * Generates obstacle/collectible patterns ahead of the player.
 * Every spawned pattern must be solvable (at least one clear lane/path).
 */

export interface SpawnedPattern {
  obstacles: Obstacle[];
  collectibles: Collectible[];
  spawnZ: number; // Z position where pattern starts
}

const LANES: LaneIndex[] = [0, 1, 2];

/**
 * Spawn a pattern at the given Z distance.
 * Ensures at least one lane is clear for the player to pass.
 */
export function spawnPattern(idSeed: number, distance: number, aheadZ: number): SpawnedPattern {
  const tier = getDifficultyTier(distance);
  const maxObs = getMaxObstacles(tier);

  const obstacles: Obstacle[] = [];
  const collectibles: Collectible[] = [];

  let id = idSeed;

  // Always leave at least one lane completely clear
  const clearLane = LANES[idSeed % 3];

  // Decide number of obstacles (1 to maxObs)
  const obsCount = 1 + (idSeed % maxObs);

  let blockedLanes = new Set<LaneIndex>();

  for (let i = 0; i < obsCount; i++) {
    const lane = LANES[(idSeed + i) % 3] as LaneIndex;
    // Don't block the clear lane
    if (lane === clearLane) continue;

    const z = aheadZ + 40 + i * 15;
    blockedLanes.add(lane);

    const typeIndex = (idSeed + i) % 4;
    switch (typeIndex) {
      case 0:
        obstacles.push(createLowBarrier(id++, lane, z));
        break;
      case 1:
        obstacles.push(createTallWall(id++, lane, z));
        break;
      case 2:
        obstacles.push(createTrain(id++, lane, z));
        break;
      case 3:
        obstacles.push(createFloorGap(id++, lane, z));
        break;
    }
  }

  // Ensure at least one obstacle was placed (if possible)
  if (obstacles.length === 0 && maxObs > 0) {
    const lane = LANES[(idSeed + 1) % 3] as LaneIndex;
    if (lane !== clearLane) {
      obstacles.push(createLowBarrier(id++, lane, aheadZ + 40));
      blockedLanes.add(lane);
    }
  }

  // Add collectibles on safe lanes (not blocked), forming an arc
  const coinCount = 3 + (idSeed % 3);
  for (let i = 0; i < coinCount; i++) {
    const lane = LANES[(idSeed + i * 2) % 3] as LaneIndex;
    if (blockedLanes.has(lane)) continue;
    const z = aheadZ + 20 + i * 12;
    collectibles.push(createCoin(id++, lane, z));
  }

  // Rare gem
  if (idSeed % 15 === 0) {
    const lane = clearLane;
    collectibles.push(createGem(id++, lane, aheadZ + 30));
  }

  return { obstacles, collectibles, spawnZ: aheadZ };
}

export function nextSpawnDistance(distance: number): number {
  const tier = getDifficultyTier(distance);
  const interval = getSpawnInterval(tier);
  // Distance = speed * interval; use base speed for estimation
  return 16 * interval;
}
