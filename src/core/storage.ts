export interface StorageData {
  highScore: number
  lastPlayed: number
}

export class GameStorage {
  private static readonly HIGH_SCORE_KEY = "game-inter-high-score"
  private static readonly LAST_PLAYED_KEY = "game-inter-last-played"

  static getHighScore(): number {
    try {
      const raw = localStorage.getItem(this.HIGH_SCORE_KEY)
      return raw !== null ? parseInt(raw, 10) : 0
    } catch (e) {
      console.warn("Failed to read high score from localStorage", e)
      return 0
    }
  }

  static setHighScore(score: number): void {
    try {
      localStorage.setItem(this.HIGH_SCORE_KEY, String(score))
    } catch (e) {
      console.warn("Failed to write high score to localStorage", e)
    }
  }

  static getLastPlayed(): number {
    try {
      const raw = localStorage.getItem(this.LAST_PLAYED_KEY)
      return raw !== null ? parseInt(raw, 10) : 0
    } catch (e) {
      console.warn("Failed to read last played from localStorage", e)
      return 0
    }
  }

  static setLastPlayed(timestamp: number): void {
    try {
      localStorage.setItem(this.LAST_PLAYED_KEY, String(timestamp))
    } catch (e) {
      console.warn("Failed to write last played to localStorage", e)
    }
  }

  static clear(): void {
    try {
      localStorage.removeItem(this.HIGH_SCORE_KEY)
      localStorage.removeItem(this.LAST_PLAYED_KEY)
    } catch (e) {
      console.warn("Failed to clear localStorage", e)
    }
  }

  static getSnapshot(): StorageData {
    return {
      highScore: this.getHighScore(),
      lastPlayed: this.getLastPlayed(),
    }
  }
}