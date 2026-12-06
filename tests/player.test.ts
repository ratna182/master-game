import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Player } from '../src/entities/player';
import { GAME } from '../src/config/game';

const scene = new THREE.Scene();

describe('Player state machine', () => {
  it('jump reaches apex then lands back on running', () => {
    const player = new Player(scene);
    player.jump();
    expect(player.stateName).toBe('jumping');

    // jump apex
    player.update(GAME.playerJumpApexSeconds);
    expect(player.positionY).toBeCloseTo(GAME.playerJumpHeight, 1e-1);

    // landing
    player.update(GAME.playerJumpApexSeconds + 0.01);
    expect(player.stateName).toBe('running');
    expect(player.positionY).toBe(0);
  });

  it('slide auto-ends after playerSlideSeconds', () => {
    const player = new Player(scene);
    player.slide();
    expect(player.stateName).toBe('sliding');

    player.update(GAME.playerSlideSeconds + 0.01);
    expect(player.stateName).toBe('running');
  });

  it('cannot jump while jumping or dead', () => {
    const player = new Player(scene);
    player.jump();
    player.jump(); // should be ignored
    expect(player.stateName).toBe('jumping');

    player.die();
    player.jump();
    expect(player.isDead).toBe(true);
    expect(player.stateName).toBe('dead');
  });

  it('lane change tween reaches the target lane', () => {
    const player = new Player(scene);
    player.requestLaneChange(1);

    player.update(GAME.playerLaneChangeDuration + 0.01);
    expect(player.laneIndex).toBe(2);
    expect(player.positionX).toBeCloseTo(GAME.laneSpacing, 1e-6);
  });

  it('shadow scale dips below 1 at jump apex', () => {
    const player = new Player(scene);
    expect(player.shadowScale).toBe(1);

    player.jump();
    player.update(GAME.playerJumpApexSeconds);
    expect(player.shadowScale).toBeLessThan(1);
    expect(player.shadowScale).toBeGreaterThan(0);
  });

  it('reset returns to running state', () => {
    const player = new Player(scene);
    player.die();
    expect(player.isDead).toBe(true);

    player.reset();
    expect(player.isDead).toBe(false);
    expect(player.stateName).toBe('running');
    expect(player.positionX).toBe(0);
    expect(player.laneIndex).toBe(1);
  });
});
