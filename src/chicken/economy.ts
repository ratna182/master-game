export const MULTIPLIERS = [1, 2, 5, 6, 9, 10] as const

export type GamePhase = "IDLE_TUTORIAL" | "RUNNING" | "VICTORY_BIG_WIN"

export interface ChickenState {
  phase: GamePhase
  balance: number
  multiplier: number
  distance: number
  coinStreak: number
}

export function createState(): ChickenState {
  return { phase: "IDLE_TUTORIAL", balance: 1, multiplier: 1, distance: 0, coinStreak: 0 }
}

export function coinBaseValue(progress: number): number {
  const p = Math.max(0, Math.min(1, progress))
  if (p < 0.3) return 0.2 + (p / 0.3) * 4.8
  if (p < 0.7) return 5 + ((p - 0.3) / 0.4) * 20
  return 25 + Math.pow((p - 0.7) / 0.3, 2) * 245
}

export function collectCoin(state: ChickenState, progress: number): number {
  const value = coinBaseValue(progress) * state.multiplier
  state.balance = Math.round((state.balance + value) * 100) / 100
  state.coinStreak++
  return value
}

export function setMultiplier(state: ChickenState, value: number): void {
  state.multiplier = Math.min(10, Math.max(1, value))
}

export function hitObstacle(state: ChickenState): void {
  state.multiplier = 1
  state.coinStreak = 0
}

export function grandWin(state: ChickenState): number {
  return Math.round(state.balance * 10)
}

export function formatEuro(value: number): string {
  return `€ ${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
