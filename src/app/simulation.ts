/**
 * Fixed-timestep simulation step.
 * Handles input, movement, spawning, collision, and collectibles.
 * Zero allocations in the frame loop; uses scratch AABBs on the game instance.
 */

import * as THREE from 'three';
import { CityRunGame } from '../app';
import { SPAWN_AHEAD_Z, DESPAWN_BEHIND_Z, LANE_SPACING } from './constants';
import { getBiomeAtDistance } from '../config';
import {
  aabbOverlap,
  computePlayerAABB,
  computeObstacleAABB,
  computeCollectibleAABB,
} from '../systems/collision';
import { spawnPattern } from '../systems/spawner';
import {
  addScore,
  addCoins,
  addGems,
  activateMultiplier,
  activateShield,
  deactivateShield,
  setGameOver,
  updateStats,
} from '../systems/game-state';
import type { Collectible } from '../entities';

const OBS_COLOR_BARRIER = new THREE.Color(0xff7043);
const OBS_COLOR_WALL = new THREE.Color(0xb0bec5);
const OBS_COLOR_TRAIN = new THREE.Color(0xc62828);
const OBS_COLOR_GAP = new THREE.Color(0x111118);

export function onSimTick(game: CityRunGame, dt: number): void {
  // Advance simulation clock and ramp speed/difficulty over time
  game.stats = updateStats(game.stats, dt, game.loop.stateReadonly.elapsedSeconds);

  const intent = game.input.consumeInput(performance.now());

  if (intent.laneChange !== 0) {
    game.player.requestLaneChange(intent.laneChange);
    game.audio.playSfx('laneChange');
  }
  if (intent.jump) {
    game.player.jump();
    game.audio.playSfx('jump');
  }
  if (intent.slide) game.player.slide();

  const distanceThisTick = game.stats.speed * dt;
  game.stats.distance += distanceThisTick;

  // Move world backward (track shifts toward player)
  game.world.shiftTrack(-distanceThisTick);
  // Advance crossfade timer (fixed timestep)
  game.world.updateSim(dt);

  // Shift all obstacles and collectibles toward player
  for (let i = 0; i < game.obstacles.length; i++) {
    game.obstacles[i].z -= distanceThisTick;
  }
  for (let i = 0; i < game.collectibles.length; i++) {
    game.collectibles[i].z -= distanceThisTick;
  }

  // Update biome if distance crossed threshold
  const newBiome = getBiomeAtDistance(game.stats.distance);
  if (newBiome.id !== game.currentBiomeId) {
    game.world.setBiome(newBiome);
    game.currentBiomeId = newBiome.id;
  }

  // Player stays at Z=0; update jump/lane physics
  game.player.update(dt);
  game.world.updateShadow(game.player.positionX, 0, game.player.shadowScale);

  // Spawn new patterns ahead
  if (game.lastSpawnRelZ < SPAWN_AHEAD_Z) {
    const pattern = spawnPattern(game.nextObstacleId, game.stats.distance, game.lastSpawnRelZ);
    for (const obs of pattern.obstacles) {
      game.obstacles.push(obs);
    }
    for (const col of pattern.collectibles) {
      game.collectibles.push(col);
    }
    game.lastSpawnRelZ = pattern.spawnZ;
    game.nextObstacleId += pattern.obstacles.length;
    game.nextCollectibleId += pattern.collectibles.length;
  }

  // Advance spawn cursor toward player
  game.lastSpawnRelZ -= distanceThisTick;

  // Update obstacle instances
  game.obstacleGroup.clear();
  let obsRemoved = 0;
  for (let i = 0; i < game.obstacles.length; i++) {
    const obs = game.obstacles[i];
    if (obs.z < DESPAWN_BEHIND_Z || obs.z > SPAWN_AHEAD_Z + 60) {
      obs.active = false;
      obsRemoved++;
      continue;
    }
    const x = (obs.lane - 1) * LANE_SPACING;
    const idx = game.obstacleGroup.spawn(
      x,
      obs.yBase,
      obs.z,
      obs.halfWidth * 2,
      obs.halfHeight * 2,
      obs.halfDepth * 2
    );
    if (idx >= 0) {
      const col =
        obs.type === 'train'
          ? OBS_COLOR_TRAIN
          : obs.type === 'tall-wall'
            ? OBS_COLOR_WALL
            : obs.type === 'floor-gap'
              ? OBS_COLOR_GAP
              : OBS_COLOR_BARRIER;
      game.obstacleGroup.setColorAt(idx, col);
    }
  }
  if (obsRemoved > 0) {
    let write = 0;
    for (let i = 0; i < game.obstacles.length; i++) {
      if (game.obstacles[i].active) {
        game.obstacles[write++] = game.obstacles[i];
      }
    }
    game.obstacles.length = write;
  }
  game.obstacleGroup.updateMatrices();

  // Update collectible instances
  game.collectibleGroup.clear();
  let colRemoved = 0;
  for (let i = 0; i < game.collectibles.length; i++) {
    const col = game.collectibles[i];
    if (col.z < DESPAWN_BEHIND_Z || col.z > SPAWN_AHEAD_Z + 60) {
      col.active = false;
      colRemoved++;
      continue;
    }
    const x = (col.lane - 1) * LANE_SPACING;
    game.collectibleGroup.spawn(
      x,
      col.yBase,
      col.z,
      col.halfWidth * 2,
      col.halfHeight * 2,
      col.halfDepth * 2
    );
  }
  if (colRemoved > 0) {
    let write = 0;
    for (let i = 0; i < game.collectibles.length; i++) {
      if (game.collectibles[i].active) {
        game.collectibles[write++] = game.collectibles[i];
      }
    }
    game.collectibles.length = write;
  }
  game.collectibleGroup.updateMatrices();

  // --- Collision: player vs obstacles ---
  computePlayerAABB(
    game.player.positionX,
    game.player.positionY,
    0,
    game.player.stateName === 'sliding',
    game.playerAabb
  );

  let hitObstacle = false;
  for (let i = 0; i < game.obstacles.length; i++) {
    const obs = game.obstacles[i];
    if (!obs.active) continue;
    const obsX = (obs.lane - 1) * LANE_SPACING;
    computeObstacleAABB(
      {
        x: obsX,
        z: obs.z,
        halfWidth: obs.halfWidth,
        halfDepth: obs.halfDepth,
        halfHeight: obs.halfHeight,
        yBase: obs.yBase,
      },
      game.obsAabb
    );
    if (Math.abs(game.obsAabb.minZ) > 6) continue;
    if (aabbOverlap(game.playerAabb, game.obsAabb)) {
      hitObstacle = true;
      break;
    }
  }

  if (hitObstacle) {
    if (game.stats.shieldActive) {
      game.stats = deactivateShield(game.stats);
      for (let i = 0; i < game.obstacles.length; i++) {
        const obs = game.obstacles[i];
        if (!obs.active) continue;
        const obsX = (obs.lane - 1) * LANE_SPACING;
        computeObstacleAABB(
          {
            x: obsX,
            z: obs.z,
            halfWidth: obs.halfWidth,
            halfDepth: obs.halfDepth,
            halfHeight: obs.halfHeight,
            yBase: obs.yBase,
          },
          game.obsAabb
        );
        if (aabbOverlap(game.playerAabb, game.obsAabb)) {
          obs.active = false;
          break;
        }
      }
    } else {
      game.stats = setGameOver(game.stats);
      game.audio.playSfx('gameOver');
      game.loop.setPaused(true);
      game.state.gameOver();
      return;
    }
  }

  // --- Collision: player vs collectibles ---
  for (let i = 0; i < game.collectibles.length; i++) {
    const col = game.collectibles[i];
    if (!col.active) continue;
    const colX = (col.lane - 1) * LANE_SPACING;
    computeCollectibleAABB(
      {
        x: colX,
        z: col.z,
        halfWidth: col.halfWidth,
        halfDepth: col.halfDepth,
        halfHeight: col.halfHeight,
        yBase: col.yBase,
      },
      game.colAabb
    );
    if (Math.abs(game.colAabb.minZ) > 4) continue;
    if (aabbOverlap(game.playerAabb, game.colAabb)) {
      col.active = false;
      onCollect(game, col);
    }
  }
}

function onCollect(game: CityRunGame, col: Collectible): void {
  switch (col.type) {
    case 'coin':
      game.stats = addCoins(game.stats, 1);
      game.stats = addScore(game.stats, col.value);
      game.audio.playSfx('coin');
      break;
    case 'gem':
      game.stats = addGems(game.stats, 1);
      game.stats = addScore(game.stats, col.value);
      break;
    case 'shield':
      game.stats = activateShield(game.stats);
      game.audio.playSfx('shield');
      break;
    case 'multiplier':
      game.stats = activateMultiplier(game.stats, game.loop.stateReadonly.elapsedSeconds, 8);
      break;
    case 'magnet':
      break;
  }
  game.ui.updateHUD(
    game.stats.score,
    game.stats.coins,
    game.stats.multiplier,
    game.stats.shieldActive
  );
}
