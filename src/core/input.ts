/**
 * Input handling: touch swipe + keyboard (arrows/WASD) for desktop testing.
 * Produces normalized InputIntent consumed by the simulation.
 */

import type { InputIntent } from './types';

const TOUCH_DEAD_PX = 30;

/** Tracks touch state for swipe detection. */
interface TouchState {
  startX: number;
  startY: number;
  startTime: number;
  active: boolean;
}

/** Tracks keyboard key state. */
interface KeyState {
  [key: string]: boolean;
}

export class InputManager {
  private readonly intent: InputIntent = { laneChange: 0, jump: false, slide: false };
  private readonly touch: TouchState = { startX: 0, startY: 0, startTime: 0, active: false };
  private readonly keys: KeyState = {};

  private onIntent: ((intent: InputIntent) => void) | null = null;

  constructor(element: HTMLElement) {
    this._bindTouch(element);
    this._bindKeyboard();
  }

  /** Register a callback invoked each frame with the current intent. */
  setIntentCallback(callback: (intent: InputIntent) => void): void {
    this.onIntent = callback;
  }

  /** Call at the start of each frame to consume/reset the intent. */
  consumeIntent(): InputIntent {
    const result = { ...this.intent };
    this.intent.laneChange = 0;
    this.intent.jump = false;
    this.intent.slide = false;
    if (this.onIntent) this.onIntent(result);
    return result;
  }

  private _bindTouch(element: HTMLElement): void {
    element.addEventListener(
      'touchstart',
      (e: TouchEvent) => {
        const t = e.changedTouches[0];
        this.touch.startX = t.clientX;
        this.touch.startY = t.clientY;
        this.touch.startTime = performance.now();
        this.touch.active = true;
      },
      { passive: false }
    );

    element.addEventListener(
      'touchend',
      (e: TouchEvent) => {
        if (!this.touch.active) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - this.touch.startX;
        const dy = t.clientY - this.touch.startY;
        const dt = performance.now() - this.touch.startTime;
        this.touch.active = false;

        // Only treat as swipe if fast enough and past deadzone
        if (dt < 400 && Math.abs(dx) > TOUCH_DEAD_PX && Math.abs(dx) > Math.abs(dy)) {
          this.intent.laneChange = dx > 0 ? 1 : -1;
        } else if (dt < 400 && dy < -TOUCH_DEAD_PX && Math.abs(dy) > Math.abs(dx)) {
          // Swipe up -> jump
          this.intent.jump = true;
        } else if (dt < 400 && dy > TOUCH_DEAD_PX && Math.abs(dy) > Math.abs(dx)) {
          // Swipe down -> slide
          this.intent.slide = true;
        }
      },
      { passive: false }
    );

    // Prevent default touch behavior (scroll/zoom) on the game canvas
    element.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  }

  private _bindKeyboard(): void {
    const keyDown = (e: KeyboardEvent) => {
      this.keys[e.code] = true;
      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          e.preventDefault();
          this.intent.laneChange = -1;
          break;
        case 'ArrowRight':
        case 'KeyD':
          e.preventDefault();
          this.intent.laneChange = 1;
          break;
        case 'ArrowUp':
        case 'KeyW':
        case 'Space':
          e.preventDefault();
          this.intent.jump = true;
          break;
        case 'ArrowDown':
        case 'KeyS':
          e.preventDefault();
          this.intent.slide = true;
          break;
      }
    };

    const keyUp = (e: KeyboardEvent) => {
      this.keys[e.code] = false;
    };

    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
  }
}
