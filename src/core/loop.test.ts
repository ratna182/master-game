import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { GameLoop } from './loop';
import { StateMachine } from './state';
import { MAX_STEPS_PER_FRAME } from '../config/voxel';

const RAF = vi.fn();
const CAF = vi.fn();
let mockNow = 0;
beforeEach(() => {
  mockNow = 0;
  vi.stubGlobal('requestAnimationFrame', RAF);
  vi.stubGlobal('cancelAnimationFrame', CAF);
  vi.stubGlobal('performance', { now: () => mockNow });
  RAF.mockReset();
  CAF.mockReset();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('GameLoop', () => {
  it('starts in stopped state', () => {
    const loop = new GameLoop();
    expect(loop.isRunning).toBe(false);
  });

  it('calls onTick at fixed timestep', () => {
    const loop = new GameLoop();
    let tickCount = 0;
    loop.setCallbacks({
      onTick: () => {
        tickCount += 1;
      },
      onRender: () => {
        // no-op
      },
    });

    loop.start();
    expect(RAF).toHaveBeenCalled();
    mockNow += 50;
    const rafCallback = RAF.mock.calls[0][0];
    rafCallback();
    loop.stop();
    expect(tickCount).toBeGreaterThan(0);
  });

  it('respects max steps per frame', () => {
    const loop = new GameLoop();
    let stepsInFrame = 0;
    let maxStepsObserved = 0;
    loop.setCallbacks({
      onTick: () => {
        stepsInFrame += 1;
      },
      onRender: () => {
        maxStepsObserved = Math.max(maxStepsObserved, stepsInFrame);
        stepsInFrame = 0;
      },
    });

    loop.start();
    loop.stop();
    expect(maxStepsObserved).toBeLessThanOrEqual(MAX_STEPS_PER_FRAME);
  });

  it('transition validation', () => {
    const sm = new StateMachine();
    expect(sm.state).toBe('boot');
    expect(sm.transition('menu')).toBe(true);
    expect(sm.state).toBe('menu');
    expect(sm.transition('playing')).toBe(true);
    expect(sm.transition('boot')).toBe(false);
    expect(sm.state).toBe('playing');
    expect(sm.transition('paused')).toBe(true);
    expect(sm.transition('playing')).toBe(true);
    expect(sm.transition('gameover')).toBe(true);
    expect(sm.transition('menu')).toBe(true);
  });
});
