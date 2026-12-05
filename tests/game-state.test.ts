import { describe, it, expect } from 'vitest';
import {
  createGameStats,
  updateStats,
  addScore,
  addCoins,
  addGems,
  activateMultiplier,
  activateShield,
  deactivateShield,
  canRevive,
  useRevive,
  setGameOver,
  resetStats,
} from '../src/systems/game-state';

describe('createGameStats', () => {
  it('initializes with zero score and coins', () => {
    const s = createGameStats();
    expect(s.score).toBe(0);
    expect(s.coins).toBe(0);
    expect(s.gems).toBe(0);
    expect(s.distance).toBe(0);
    expect(s.speed).toBe(14);
    expect(s.multiplier).toBe(1);
    expect(s.shieldActive).toBe(false);
    expect(s.revivesUsed).toBe(0);
    expect(s.gameOver).toBe(false);
  });
});

describe('addScore', () => {
  it('adds points multiplied by multiplier', () => {
    const s = createGameStats();
    s.multiplier = 2;
    const result = addScore(s, 100);
    expect(result.score).toBe(200);
  });

  it('updates best score', () => {
    const s = createGameStats();
    s.bestScore = 50;
    const result = addScore(s, 100);
    expect(result.bestScore).toBe(100);
  });
});

describe('addCoins / addGems', () => {
  it('increments coins', () => {
    const s = createGameStats();
    expect(addCoins(s, 5).coins).toBe(5);
  });

  it('increments gems', () => {
    const s = createGameStats();
    expect(addGems(s, 3).gems).toBe(3);
  });
});

describe('activateMultiplier', () => {
  it('sets multiplier and expiry', () => {
    const s = createGameStats();
    const result = activateMultiplier(s, 10, 8);
    expect(result.multiplier).toBe(2);
    expect(result.multiplierEndsAt).toBe(18);
  });
});

describe('shield', () => {
  it('activates and deactivates', () => {
    const s = createGameStats();
    expect(activateShield(s).shieldActive).toBe(true);
    expect(deactivateShield(activateShield(s)).shieldActive).toBe(false);
  });
});

describe('revive', () => {
  it('can revive once per run', () => {
    const s = createGameStats();
    expect(canRevive(s)).toBe(true);
    const after = useRevive(s);
    expect(canRevive(after)).toBe(false);
    expect(after.revived).toBe(true);
    expect(after.revivesUsed).toBe(1);
  });
});

describe('setGameOver / resetStats', () => {
  it('sets game over flag', () => {
    const s = createGameStats();
    expect(setGameOver(s).gameOver).toBe(true);
  });

  it('resets run but keeps best score', () => {
    const s = createGameStats();
    s.score = 1000;
    s.bestScore = 2000;
    const reset = resetStats(s.bestScore);
    expect(reset.score).toBe(0);
    expect(reset.bestScore).toBe(2000);
    expect(reset.gameOver).toBe(false);
  });
});
