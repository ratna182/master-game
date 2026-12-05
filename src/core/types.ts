/**
 * Shared types used across the simulation core.
 */

import { Vector3 } from 'three';

/** Input intent from the player. Only one lane change per frame. */
export interface InputIntent {
  laneChange: -1 | 0 | 1; // -1 left, 0 none, 1 right
  jump: boolean;
  slide: boolean;
}

/** The fixed-timestep simulation state, updated each tick. */
export interface SimState {
  deltaTime: number;
  elapsedSeconds: number;
  distance: number;
  speed: number;
  paused: boolean;
  gameOver: boolean;
}

/** Lane index: 0 = left, 1 = center, 2 = right. */
export type LaneIndex = 0 | 1 | 2;

/** World-space X coordinate for a given lane index. */
export function laneToX(lane: LaneIndex, laneSpacing: number): number {
  return (lane - 1) * laneSpacing;
}

/** Scratch reusable vectors to avoid allocations in the frame loop. */
export const scratch = {
  v3: new Vector3(),
  v3b: new Vector3(),
  v3c: new Vector3(),
};
