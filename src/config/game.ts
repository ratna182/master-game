/**
 * Core game configuration. All magic numbers live here.
 * Speed curve: 14 -> 32 units/s over ~4 minutes (ease-out).
 * Pattern complexity unlocks by distance.
 */

export const GAME = {
  // Lane setup (3 lanes)
  laneCount: 3,
  laneSpacing: 3.5, // world units between lanes
  laneCenterOffset: 0, // center lane is at x = 0

  // Track dimensions
  trackWidth: 10,
  trackSegmentLength: 30, // length of each track segment before recycling

  // Player
  playerRadius: 0.9, // AABB half-extent for collision
  playerHeight: 1.8,
  playerSlideHeight: 0.9,
  // Animation / state timings
  playerLaneChangeDuration: 0.12, // seconds, ease-out lane-change tween
  playerJumpApexSeconds: 0.55, // time to reach jump apex
  playerJumpHeight: 2.2, // world units at jump apex
  playerSlideSeconds: 0.6, // slide duration
  playerRunFrequency: 8, // run-cycle Hz
  playerRunAmp: 0.06, // body bob (world units)
  playerArmSwing: 0.9, // arm swing (radians)
  playerLegSwing: 1.0, // leg swing (radians)
  // Input
  inputBufferMs: 150, // input buffering window (ms)
  swipeThresholdBasePx: 30, // base swipe threshold (scaled by devicePixelRatio)
  swipeMaxTimeMs: 600, // beyond this, not a swipe

  // Speed curve (ease-out): 14 -> 32 over 240 seconds (~4 minutes)
  baseSpeed: 14,
  maxSpeed: 32,
  speedRampDuration: 240, // seconds

  // Biome crossfade duration (seconds) at distance thresholds
  biomeCrossfadeSeconds: 3,

  // Difficulty unlocks by distance
  difficulty: {
    // Distance thresholds for pattern complexity
    easyMaxDistance: 400,
    mediumMaxDistance: 1000,
    hardMaxDistance: 1800,
    // Obstacle spawn rate (seconds between pattern spawns)
    spawnIntervalEasy: 2.2,
    spawnIntervalMedium: 1.6,
    spawnIntervalHard: 1.1,
    // Maximum concurrent obstacles in a pattern
    maxObstaclesEasy: 1,
    maxObstaclesMedium: 2,
    maxObstaclesHard: 3,
  },

  // Collectibles
  coinValue: 10,
  gemValue: 50,
  magnetRadius: 6,
  shieldHits: 1,
  multiplierDuration: 8, // seconds
  multiplierValue: 2,

  // Revive
  maxRevivesPerRun: 1,
  reviveCostHearts: 1,

  // Fixed timestep
  fixedDeltaTime: 1 / 60,
  maxSubSteps: 5,

  // Render
  pixelRatioCap: 2,
  nearPlane: 0.1,
  farPlane: 600,
  fov: 60,
  cameraZ: -7.5,
  cameraY: 4.2,
  cameraDamping: 10, // per-second damping for damped follow
} as const;

export type DifficultyTier = 'easy' | 'medium' | 'hard';

/**
 * Compute current run speed using ease-out curve based on elapsed seconds.
 * Speed goes from baseSpeed to maxSpeed over speedRampDuration.
 */
export function computeSpeed(elapsedSeconds: number): number {
  const t = Math.min(elapsedSeconds / GAME.speedRampDuration, 1);
  // Ease-out: t * (2 - t)
  const easeOutT = t * (2 - t);
  return GAME.baseSpeed + (GAME.maxSpeed - GAME.baseSpeed) * easeOutT;
}

/**
 * Determine difficulty tier based on distance traveled.
 */
export function getDifficultyTier(distance: number): DifficultyTier {
  if (distance < GAME.difficulty.easyMaxDistance) return 'easy';
  if (distance < GAME.difficulty.mediumMaxDistance) return 'medium';
  return 'hard';
}

/**
 * Get spawn interval for the given difficulty tier.
 */
export function getSpawnInterval(tier: DifficultyTier): number {
  switch (tier) {
    case 'easy':
      return GAME.difficulty.spawnIntervalEasy;
    case 'medium':
      return GAME.difficulty.spawnIntervalMedium;
    case 'hard':
      return GAME.difficulty.spawnIntervalHard;
  }
}

/**
 * Get max concurrent obstacles for the given difficulty tier.
 */
export function getMaxObstacles(tier: DifficultyTier): number {
  switch (tier) {
    case 'easy':
      return GAME.difficulty.maxObstaclesEasy;
    case 'medium':
      return GAME.difficulty.maxObstaclesMedium;
    case 'hard':
      return GAME.difficulty.maxObstaclesHard;
  }
}
