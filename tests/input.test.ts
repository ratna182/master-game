import { describe, it, expect } from 'vitest';
import { InputManager } from '../src/core/input';
import { GAME } from '../src/config/game';

const fakeElement = {
  addEventListener: () => {},
  style: { touchAction: '' },
} as unknown as HTMLElement;

function queueEvent(
  input: InputManager,
  type: 'laneChange' | 'jump' | 'slide',
  dir: -1 | 1,
  time: number,
): void {
  (input as any).queue.push({ type, dir, time });
}

describe('InputManager', () => {
  it('consumes a buffered jump within the input buffer window', () => {
    const input = new InputManager(fakeElement);
    const t0 = 1000000;
    queueEvent(input, 'jump', 1, t0);

    const out = input.consumeInput(t0 + 50);
    expect(out.jump).toBe(true);
    expect(out.slide).toBe(false);
    expect(out.laneChange).toBe(0);
  });

  it('expires events beyond inputBufferMs', () => {
    const input = new InputManager(fakeElement);
    const t0 = 1000000;
    queueEvent(input, 'jump', 1, t0);

    input.consumeInput(t0 + GAME.inputBufferMs + 10);
    expect(input.consumeInput(t0 + GAME.inputBufferMs + 20).jump).toBe(false);
  });

  it('the most recent lane change wins', () => {
    const input = new InputManager(fakeElement);
    const t0 = 1000000;
    queueEvent(input, 'laneChange', -1, t0);
    queueEvent(input, 'laneChange', 1, t0 + 10);

    const out = input.consumeInput(t0 + 50);
    expect(out.laneChange).toBe(1);
  });

  it('the latest action wins between jump and slide', () => {
    const input = new InputManager(fakeElement);
    const t0 = 1000000;
    queueEvent(input, 'jump', 1, t0);
    queueEvent(input, 'slide', 1, t0 + 10);

    const out = input.consumeInput(t0 + 50);
    expect(out.jump).toBe(false);
    expect(out.slide).toBe(true);
  });

  it('clear empties the queue', () => {
    const input = new InputManager(fakeElement);
    const t0 = 1000000;
    queueEvent(input, 'jump', 1, t0);
    input.clear();

    expect(input.consumeInput(t0).jump).toBe(false);
  });

  it('lane change and jump can be combined', () => {
    const input = new InputManager(fakeElement);
    const t0 = 1000000;
    queueEvent(input, 'laneChange', -1, t0);
    queueEvent(input, 'jump', 1, t0 + 5);

    const out = input.consumeInput(t0 + 50);
    expect(out.laneChange).toBe(-1);
    expect(out.jump).toBe(true);
  });
});
