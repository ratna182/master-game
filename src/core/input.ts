import type { InputIntent } from './types';
import { GAME } from '../config';

export interface InputEvent {
  type: 'laneChange' | 'jump' | 'slide';
  dir: -1 | 1;
  time: number; // performance.now() timestamp when the input occurred
}

interface PointerState {
  active: boolean;
  startX: number;
  startY: number;
  startTime: number;
}

/**
 * Input handling: pointer swipe + keyboard (arrows/WASD) for desktop testing.
 *
 * Pointer swipes are detected from pointerdown/pointerup deltas, threshold
 * scaled by devicePixelRatio, tiny drags ignored, and pointermove
 * preventDefault stops browser scroll / pull-to-refresh.
 *
 * All inputs are pushed into a queue and consumed once per fixed-timestep
 * tick via consumeInput(now), which applies a 150ms input buffer so rapid
 * swipes are never lost.
 */
export class InputManager {
  private readonly queue: InputEvent[] = [];
  private readonly pointer: PointerState = { active: false, startX: 0, startY: 0, startTime: 0 };
  private readonly pointerThresholdPx: number;
  private readonly devicePixelRatio: number;

  constructor(element: HTMLElement) {
    const win = typeof window !== 'undefined' ? window : null;
    this.devicePixelRatio = win ? Math.min(win.devicePixelRatio ?? 1, GAME.pixelRatioCap) : 1;
    this.pointerThresholdPx = GAME.swipeThresholdBasePx * this.devicePixelRatio;
    element.style.touchAction = 'none';
    this._bindPointer(element);
    this._bindKeyboard(win);
  }

  /** Record a pointer/keyboard input (called by the event handlers). */
  private _push(type: InputEvent['type'], dir: -1 | 1): void {
    this.queue.push({ type, dir, time: performance.now() });
  }

  /**
   * Consume buffered input events within the input-buffer window.
   * Called once per fixed-timestep tick. Zero allocations: reuses the queue.
   * - laneChange: the most recent lane-change event in the window.
   * - jump / slide: the most recent action event wins (mutually exclusive).
   */
  consumeInput(now: number): InputIntent {
    const cutoff = now - GAME.inputBufferMs;
    let laneChange: -1 | 0 | 1 = 0;
    let latestAction: 'jump' | 'slide' | null = null;
    let write = 0;

    for (let i = 0; i < this.queue.length; i++) {
      const ev = this.queue[i];
      if (ev.time < cutoff) continue; // expired
      this.queue[write++] = ev;
      if (ev.type === 'laneChange') {
        laneChange = ev.dir;
      } else if (ev.type === 'jump' || ev.type === 'slide') {
        latestAction = ev.type;
      }
    }
    this.queue.length = write;

    return {
      laneChange,
      jump: latestAction === 'jump',
      slide: latestAction === 'slide',
    };
  }

  /** Clear all buffered input (e.g. on pause / game over). */
  clear(): void {
    this.queue.length = 0;
  }

  /* ---------- pointer ---------- */

  private _bindPointer(element: HTMLElement): void {
    const onPointerDown = (e: PointerEvent) => {
      this.pointer.active = true;
      this.pointer.startX = e.clientX;
      this.pointer.startY = e.clientY;
      this.pointer.startTime = performance.now();
      e.preventDefault();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!this.pointer.active) return;
      this.pointer.active = false;
      const dx = e.clientX - this.pointer.startX;
      const dy = e.clientY - this.pointer.startY;
      const dt = performance.now() - this.pointer.startTime;
      const adx = Math.abs(dx);
      const ady = Math.abs(dy);

      // Too slow to be a swipe
      if (dt > GAME.swipeMaxTimeMs) return;

      // Horizontal swipe -> lane change
      if (adx > this.pointerThresholdPx && adx > ady) {
        this._push('laneChange', dx > 0 ? 1 : -1);
        return;
      }

      // Vertical swipe -> jump (up) / slide (down)
      if (ady > this.pointerThresholdPx && ady > adx) {
        if (dy < 0) this._push('jump', 1);
        else this._push('slide', 1);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      e.preventDefault(); // stop scroll / pull-to-refresh during drag
    };

    const onPointerCancel = () => {
      this.pointer.active = false;
    };

    element.addEventListener('pointerdown', onPointerDown, { passive: false });
    element.addEventListener('pointerup', onPointerUp);
    element.addEventListener('pointercancel', onPointerCancel);
    element.addEventListener('pointermove', onPointerMove, { passive: false });
  }

  /* ---------- keyboard ---------- */

  private _bindKeyboard(win: Window | null): void {
    const onKeyDown = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          e.preventDefault();
          this._push('laneChange', -1);
          break;
        case 'ArrowRight':
        case 'KeyD':
          e.preventDefault();
          this._push('laneChange', 1);
          break;
        case 'ArrowUp':
        case 'KeyW':
        case 'Space':
          e.preventDefault();
          this._push('jump', 1);
          break;
        case 'ArrowDown':
        case 'KeyS':
          e.preventDefault();
          this._push('slide', 1);
          break;
      }
    };
    if (win) win.addEventListener('keydown', onKeyDown);
  }
}
