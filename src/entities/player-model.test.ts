import { describe, it, expect } from 'vitest';
import { PLAYER_MODEL, PLAYER_PARTS } from './player-model';
import { meshModel } from '../voxel/mesher';
import { createPose, computePose } from './player-anim';

describe('PLAYER_MODEL', () => {
  it('has all 9 required parts', () => {
    const names = PLAYER_MODEL.parts.map((p) => p.name);
    expect(names).toEqual([
      'head',
      'ponytail',
      'torso',
      'cloak',
      'armL',
      'armR',
      'legL',
      'legR',
      'satchel',
    ]);
  });

  it('every part uses chars defined in the palette', () => {
    for (const part of PLAYER_MODEL.parts) {
      for (const layer of part.layers) {
        for (const row of layer) {
          for (const ch of row) {
            if (ch === '.') continue;
            expect(PLAYER_MODEL.palette[ch]).toBeDefined();
          }
        }
      }
    }
  });

  it('meshes every part to a non-empty geometry', () => {
    const meshed = meshModel(PLAYER_MODEL);
    expect(meshed.length).toBe(PLAYER_MODEL.parts.length);
    for (const part of meshed) {
      expect(part.triangleCount).toBeGreaterThan(0);
    }
  });

  it('has the expected part name map', () => {
    expect(PLAYER_PARTS.head).toBe('head');
    expect(PLAYER_PARTS.satchel).toBe('satchel');
  });
});

describe('computePose', () => {
  it('run swings arms opposite to legs', () => {
    const pose = createPose();
    computePose('run', 0.1, 0, 0, pose);
    expect(Math.sign(pose.armL.x)).toBe(-Math.sign(pose.legL.x));
  });

  it('slide leans back with legs forward', () => {
    const pose = createPose();
    computePose('slide', 0, 0, 0, pose);
    expect(pose.rootPitch).toBeLessThan(0);
    expect(pose.legL.x).toBeLessThan(0);
  });

  it('stumble pitches the root back', () => {
    const pose = createPose();
    computePose('stumble', 0, 1, 0, pose);
    expect(pose.rootPitch).toBeLessThan(0);
  });

  it('lean rolls the root', () => {
    const pose = createPose();
    computePose('lean', 0, 0, 1, pose);
    expect(pose.rootRoll).not.toBe(0);
  });

  it('reset clears previous pose between states', () => {
    const pose = createPose();
    computePose('run', 0.2, 0, 0, pose);
    const runY = pose.rootY;
    computePose('idle', 0, 0, 0, pose);
    expect(pose.rootPitch).toBe(0);
    expect(runY).toBeGreaterThanOrEqual(0);
  });
});
