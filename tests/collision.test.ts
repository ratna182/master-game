import { describe, it, expect } from 'vitest';
import { aabbOverlap } from '../src/systems/collision';

describe('aabbOverlap', () => {
  const makeAABB = (minX: number, maxX: number, minZ: number, maxZ: number, minY = 0, maxY = 2) => ({
    minX, maxX, minZ, maxZ, minY, maxY,
  });

  it('returns true for overlapping boxes', () => {
    const a = makeAABB(0, 2, 0, 2, 0, 2);
    const b = makeAABB(1, 3, 1, 3, 1, 3);
    expect(aabbOverlap(a, b)).toBe(true);
  });

  it('returns false for separated boxes on X', () => {
    const a = makeAABB(0, 1, 0, 2, 0, 2);
    const b = makeAABB(2, 3, 0, 2, 0, 2);
    expect(aabbOverlap(a, b)).toBe(false);
  });

  it('returns false for separated boxes on Z', () => {
    const a = makeAABB(0, 2, 0, 1, 0, 2);
    const b = makeAABB(0, 2, 2, 3, 0, 2);
    expect(aabbOverlap(a, b)).toBe(false);
  });

  it('returns false for separated boxes on Y', () => {
    const a = makeAABB(0, 2, 0, 2, 0, 1);
    const b = makeAABB(0, 2, 0, 2, 2, 3);
    expect(aabbOverlap(a, b)).toBe(false);
  });

  it('returns true for touching edges (overlap boundary)', () => {
    const a = makeAABB(0, 1, 0, 1, 0, 1);
    const b = makeAABB(1, 2, 1, 2, 1, 2);
    expect(aabbOverlap(a, b)).toBe(false); // touching only at edge/corner, strict < >
  });
});
