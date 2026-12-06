/**
 * Game state machine skeleton.
 * States: boot → menu → playing → (paused | gameover) → menu
 */

export type GameState = 'boot' | 'menu' | 'playing' | 'paused' | 'gameover';

export interface StateMachineCallbacks {
  onEnterMenu: () => void;
  onEnterPlaying: () => void;
  onEnterPaused: () => void;
  onEnterGameOver: () => void;
  onEnterBoot: () => void;
}

export class StateMachine {
  private state: GameState = 'boot';
  private readonly callbacks: StateMachineCallbacks;
  private readonly allowedTransitions: Record<GameState, GameState[]> = {
    boot: ['menu'],
    menu: ['playing'],
    playing: ['paused', 'gameover'],
    paused: ['playing', 'menu'],
    gameover: ['menu'],
  };

  constructor(callbacks: StateMachineCallbacks) {
    this.callbacks = callbacks;
    this.enter('boot');
  }

  get current(): GameState {
    return this.state;
  }

  get isPlaying(): boolean {
    return this.state === 'playing';
  }

  get isPaused(): boolean {
    return this.state === 'paused';
  }

  get isGameOver(): boolean {
    return this.state === 'gameover';
  }

  get isMenu(): boolean {
    return this.state === 'menu';
  }

  /** Transition to a new state if allowed. */
  transition(next: GameState): boolean {
    const allowed = this.allowedTransitions[this.state];
    if (!allowed.includes(next)) {
      console.warn(`StateMachine: invalid transition ${this.state} → ${next}`);
      return false;
    }
    this.exit();
    this.state = next;
    this.enter(next);
    return true;
  }

  /** Convenience transitions. */
  startGame(): boolean {
    return this.transition('playing');
  }

  pause(): boolean {
    return this.transition('paused');
  }

  resume(): boolean {
    return this.transition('playing');
  }

  gameOver(): boolean {
    return this.transition('gameover');
  }

  returnToMenu(): boolean {
    return this.transition('menu');
  }

  private enter(state: GameState): void {
    switch (state) {
      case 'boot':
        this.callbacks.onEnterBoot?.();
        break;
      case 'menu':
        this.callbacks.onEnterMenu?.();
        break;
      case 'playing':
        this.callbacks.onEnterPlaying?.();
        break;
      case 'paused':
        this.callbacks.onEnterPaused?.();
        break;
      case 'gameover':
        this.callbacks.onEnterGameOver?.();
        break;
    }
  }

  private exit(): void {
    // Hook for exit-side cleanup if needed later
  }
}
