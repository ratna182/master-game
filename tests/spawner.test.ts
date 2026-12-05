import { describe, it, expect } from 'vitest';
import { spawnPattern, type SpawnedPattern } from '../src/systems/spawner';

/** Check that a pattern leaves at least one lane fully clear of obstacles. */
function isSolvable(pattern: SpawnedPattern): boolean {
  const lanes = [0, 1, 2];
  for (const lane of lanes) {
    const blocked = pattern.obstacles.some((o) => o.lane === lane);
    if (!blocked) return true;
  }
  return false;
}

describe('spawnPattern', () => {
  it('always produces a solvable pattern at easy difficulty', () => {
    for (let seed = 0; seed < 200; seed++) {
      const p = spawnPattern(seed, 100, 400);
      expect(isSolvable(p)).toBe(true);
    }
  });

  it('always produces a solvable pattern at hard difficulty', () => {
    for (let seed = 0; seed < 200; seed++) {
      const p = spawnPattern(seed, 2000, 400);
      expect(isSolvable(p)).toBe(true);
    }
  });

  it('spawns at least one obstacle', () => {
    for (let seed = 0; seed < 50; seed++) {
      const p = spawnPattern(seed, 100, 400);
      expect(p.obstacles.length).toBeGreaterThan(0);
    }
  });

  it('uses valid obstacle types', () => {
    const validTypes = ['low-barrier', 'tall-wall', 'train', 'floor-gap'];
    for (let seed = 0; seed < 50; seed++) {
      const p = spawnPattern(seed, 100, 400);
      for (const o of p.obstacles) {
        expect(validTypes).toContain(o.type);
      }
    }
  });
});
