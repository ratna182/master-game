import { describe, it, expect } from 'vitest';
import { computeSpeed, getDifficultyTier, getSpawnInterval, getMaxObstacles } from '../src/config/game';

describe('computeSpeed', () => {
  it('starts at base speed', () => {
    expect(computeSpeed(0)).toBe(14);
  });

  it('reaches max speed at ramp duration', () => {
    expect(computeSpeed(240)).toBe(32);
  });

  it('clamps at max speed beyond ramp duration', () => {
    expect(computeSpeed(1000)).toBe(32);
  });

  it('ease-out curve: halfway is more than linear midpoint', () => {
    const half = computeSpeed(120);
    const linearMid = (14 + 32) / 2; // 23
    expect(half).toBeGreaterThan(linearMid);
    expect(half).toBeLessThanOrEqual(32);
  });
});

describe('getDifficultyTier', () => {
  it('easy below 400', () => {
    expect(getDifficultyTier(0)).toBe('easy');
    expect(getDifficultyTier(399)).toBe('easy');
  });

  it('medium from 400 to 1000', () => {
    expect(getDifficultyTier(400)).toBe('medium');
    expect(getDifficultyTier(999)).toBe('medium');
  });

  it('hard from 1000', () => {
    expect(getDifficultyTier(1000)).toBe('hard');
    expect(getDifficultyTier(2000)).toBe('hard');
  });
});

describe('getSpawnInterval', () => {
  it('decreases with difficulty', () => {
    expect(getSpawnInterval('easy')).toBeGreaterThan(getSpawnInterval('medium'));
    expect(getSpawnInterval('medium')).toBeGreaterThan(getSpawnInterval('hard'));
  });
});

describe('getMaxObstacles', () => {
  it('increases with difficulty', () => {
    expect(getMaxObstacles('easy')).toBeLessThan(getMaxObstacles('medium'));
    expect(getMaxObstacles('medium')).toBeLessThan(getMaxObstacles('hard'));
  });
});
