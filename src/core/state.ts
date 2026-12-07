export type GameState = 'boot' | 'menu' | 'playing' | 'paused' | 'gameover';

type ValidTransition = Readonly<{ from: GameState; to: GameState }>;

const VALID_TRANSITIONS: ReadonlyArray<ValidTransition> = [
  { from: 'boot', to: 'menu' },
  { from: 'menu', to: 'playing' },
  { from: 'playing', to: 'paused' },
  { from: 'paused', to: 'playing' },
  { from: 'playing', to: 'gameover' },
  { from: 'gameover', to: 'menu' },
];

export class StateMachine {
  private currentState: GameState = 'boot';

  get state(): GameState {
    return this.currentState;
  }

  get isBoot(): boolean {
    return this.currentState === 'boot';
  }

  get isMenu(): boolean {
    return this.currentState === 'menu';
  }

  get isPlaying(): boolean {
    return this.currentState === 'playing';
  }

  get isPaused(): boolean {
    return this.currentState === 'paused';
  }

  get isGameOver(): boolean {
    return this.currentState === 'gameover';
  }

  transition(to: GameState): boolean {
    const allowed = VALID_TRANSITIONS.some((t) => t.from === this.currentState && t.to === to);
    if (!allowed) {
      return false;
    }
    this.currentState = to;
    return true;
  }

  is(state: GameState): boolean {
    return this.currentState === state;
  }
}
