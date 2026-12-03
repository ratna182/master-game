import { GameState } from "../types"

type TransitionHandler = (next: GameState) => void

type OnStateEnter = (state: GameState) => void

type OnStateExit = (state: GameState) => void

export class StateMachine {
  private current: GameState = GameState.Idle
  private readonly transitions: Map<GameState, GameState> = new Map()
  private readonly onEnter: Map<GameState, OnStateEnter> = new Map()
  private readonly onExit: Map<GameState, OnStateExit> = new Map()
  private readonly onTransition: Map<GameState, TransitionHandler> = new Map()
  private inactivityTimer: number | null = null
  private readonly inactivityMs: number

  constructor(initialState: GameState, inactivityMs: number = 15000) {
    this.inactivityMs = inactivityMs
    this.setState(initialState)
  }

  setState(next: GameState): void {
    const previous = this.current
    if (previous === next) return

    const exitHandler = this.onExit.get(previous)
    if (exitHandler) exitHandler(previous)

    this.current = next

    const enterHandler = this.onEnter.get(next)
    if (enterHandler) enterHandler(next)

    this.handleTransition(previous, next)
  }

  private handleTransition(previous: GameState, next: GameState): void {
    const handler = this.onTransition.get(next)
    if (handler) {
      handler(previous)
    }
  }

  getCurrent(): GameState {
    return this.current
  }

  canTransitionTo(next: GameState): boolean {
    const allowed = this.transitions.get(this.current)
    return allowed ? allowed === next : false
  }

  onEnterState(state: GameState, handler: OnStateEnter): this {
    this.onEnter.set(state, handler)
    return this
  }

  onExitState(state: GameState, handler: OnStateExit): this {
    this.onExit.set(state, handler)
    return this
  }

  onTransitionTo(next: GameState, handler: TransitionHandler): this {
    this.onTransition.set(next, handler)
    return this
  }

  startInactivityTimer(): void {
    this.stopInactivityTimer()
    this.inactivityTimer = window.setTimeout(() => {
      this.autoReset()
    }, this.inactivityMs)
  }

  stopInactivityTimer(): void {
    if (this.inactivityTimer !== null) {
      clearTimeout(this.inactivityTimer)
      this.inactivityTimer = null
    }
  }

  private autoReset(): void {
    this.setState(GameState.AutoReset)
  }

  registerTransition(from: GameState, to: GameState): this {
    this.transitions.set(from, to)
    return this
  }
}