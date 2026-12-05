/**
 * Game state system: scoring, coins, gems, revive, difficulty.
 * Pure logic, no rendering.
 */

import type { DifficultyTier } from '../config/game';
import { getDifficultyTier, computeSpeed } from '../config/game';

export interface GameStats {
  score: number;
  coins: number;
  gems: number;
  distance: number;
  speed: number;
  multiplier: number;
  multiplierEndsAt: number;
  shieldActive: boolean;
  revivesUsed: number;
  maxRevives: number;
  bestScore: number;
  difficulty: DifficultyTier;
  gameOver: boolean;
  revived: boolean;
}

export function createGameStats(): GameStats {
  return {
    score: 0,
    coins: 0,
    gems: 0,
    distance: 0,
    speed: 14,
    multiplier: 1,
    multiplierEndsAt: 0,
    shieldActive: false,
    revivesUsed: 0,
    maxRevives: 1,
    bestScore: 0,
    difficulty: 'easy',
    gameOver: false,
    revived: false,
  };
}

export function updateStats(stats: GameStats, _dt: number, elapsedSeconds: number): GameStats {
  // Update speed based on elapsed time
  const speed = computeSpeed(elapsedSeconds);
  const difficulty = getDifficultyTier(stats.distance);

  // Expire multiplier
  let multiplier = stats.multiplier;
  let multiplierEndsAt = stats.multiplierEndsAt;
  if (elapsedSeconds >= multiplierEndsAt && multiplier > 1) {
    multiplier = 1;
  }

  // Expire shield
  let shieldActive = stats.shieldActive;

  return {
    ...stats,
    speed,
    difficulty,
    multiplier,
    multiplierEndsAt,
    shieldActive,
  };
}

export function addScore(stats: GameStats, points: number): GameStats {
  const added = Math.floor(points * stats.multiplier);
  const score = stats.score + added;
  return {
    ...stats,
    score,
    bestScore: Math.max(stats.bestScore, score),
  };
}

export function addCoins(stats: GameStats, count: number): GameStats {
  return { ...stats, coins: stats.coins + count };
}

export function addGems(stats: GameStats, count: number): GameStats {
  return { ...stats, gems: stats.gems + count };
}

export function activateMultiplier(
  stats: GameStats,
  elapsedSeconds: number,
  duration: number
): GameStats {
  return {
    ...stats,
    multiplier: 2,
    multiplierEndsAt: elapsedSeconds + duration,
  };
}

export function activateShield(stats: GameStats): GameStats {
  return { ...stats, shieldActive: true };
}

export function deactivateShield(stats: GameStats): GameStats {
  return { ...stats, shieldActive: false };
}

export function canRevive(stats: GameStats): boolean {
  return stats.revivesUsed < stats.maxRevives && !stats.revived;
}

export function useRevive(stats: GameStats): GameStats {
  return {
    ...stats,
    revivesUsed: stats.revivesUsed + 1,
    revived: true,
    gameOver: false,
  };
}

export function setGameOver(stats: GameStats): GameStats {
  return { ...stats, gameOver: true };
}

export function resetStats(bestScore: number): GameStats {
  const s = createGameStats();
  s.bestScore = bestScore;
  return s;
}
