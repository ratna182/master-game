import * as PIXI from "pixi.js"
import { Vec2, GameState, GameConfig, ItemData } from "../types"
import { computeScale, ScaleResult } from "../core/scaler"
import { enableKioskPointer, disableScroll, enableScroll } from "../core/input"
import { AudioManager } from "../core/audio"
import { GameStorage } from "../core/storage"
import { StateMachine } from "../core/stateMachine"
import { Player } from "./player"
import { Pool } from "./pool"
import { rectIntersect } from "./collision"
import { DEFAULT_CONFIG } from "../config"

export class Game {
  private app: PIXI.Application | undefined
  private readonly logicalWidth = 1080
  private readonly logicalHeight = 1920
  private scaleResult: ScaleResult = { canvasWidth: 1080, canvasHeight: 1920, scale: 1, offsetX: 0, offsetY: 0, logicalWidth: 1080, logicalHeight: 1920, cssWidth: 1080, cssHeight: 1920, dpRatio: 1 }
  private readonly player: Player
  private pool: Pool
  private readonly audio: AudioManager
  private readonly storage: GameStorage
  private tickerDelta: number = 0
  private gameOverTimer: number = 0

  private readonly stateMachine: StateMachine
  private score: number = 0
  private lives: number = 3
  private remainingTime: number = 120
  private lastSpawn: number = 0

  private readonly uiScore: HTMLDivElement
  private readonly uiHighScore: HTMLDivElement
  private readonly uiLives: HTMLSpanElement
  private readonly uiStartScreen: HTMLDivElement
  private readonly uiGameOver: HTMLDivElement
  private uiRestartBtn: HTMLButtonElement

  private readonly container: HTMLDivElement
  private pixiReady: boolean = false
  private readonly onTick = (ticker: PIXI.Ticker): void => {
    this.gameLoop(ticker.deltaMS / 1000)
  }

  constructor(
    container: HTMLDivElement,
    config: GameConfig = DEFAULT_CONFIG,
  ) {
    this.container = container
    enableKioskPointer()
    disableScroll()

    this.audio = new AudioManager()
    this.storage = new GameStorage()
    this.pool = new Pool(this.logicalWidth, this.logicalHeight, config)
    this.player = new Player(
      { width: config.basketWidth, height: config.basketHeight, hitback: 0 },
      this.logicalWidth,
      this.logicalHeight,
    )

    this.uiScore = document.createElement("div")
    this.uiHighScore = document.createElement("div")
    this.uiLives = document.createElement("span")
    this.uiStartScreen = document.createElement("div")
    this.uiGameOver = document.createElement("div")
    this.uiRestartBtn = document.createElement("button")

    this.stateMachine = new StateMachine(GameState.Idle, 15000)
    this.scaleResult = computeScale(this.logicalWidth, this.logicalHeight, window.innerWidth, window.innerHeight)

    this.initUI()
    this.initEventHandlers()
    this.restoreState()
    void this.initPixi()

    this.stateMachine.onEnterState(GameState.Playing, () => this.onPlayingEnter())
    this.stateMachine.onEnterState(GameState.Gameover, () => this.onGameoverEnter())
    this.stateMachine.onEnterState(GameState.AutoReset, () => this.onAutoResetEnter())
  }

  private async initPixi(): Promise<void> {
    try {
      const app = new PIXI.Application()
      await app.init({
        backgroundColor: 0x16213e,
        width: this.scaleResult.cssWidth,
        height: this.scaleResult.cssHeight,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
        autoDensity: true,
      })

      this.app = app
      this.container.appendChild(app.canvas)
      app.canvas.style.display = "block"
      app.canvas.style.margin = "0 auto"
      app.canvas.style.border = "2px solid #2a3a5e"

      app.stage.scale.set(this.scaleResult.scale)
      app.stage.addChild(this.player.sprite)
      for (const item of this.pool.getAllItems()) {
        app.stage.addChild(item.sprite)
      }

      this.pixiReady = true
      if (this.stateMachine.getCurrent() === GameState.Playing) {
        this.startGameLoop()
      }
    } catch (err) {
      console.error("Failed to initialize PixiJS:", err)
    }
  }

  private initUI(): void {
    // Score display
    this.uiScore.style.position = "absolute"
    this.uiScore.style.left = "20px"
    this.uiScore.style.top = "20px"
    this.uiScore.style.color = "#fff"
    this.uiScore.style.fontFamily = "sans-serif"
    this.uiScore.style.fontSize = "24px"
    this.uiScore.style.textShadow = "0 0 4px rgba(0,0,0,0.8)"
    this.uiScore.innerText = `Score: ${this.score}`
    document.body.appendChild(this.uiScore)

    // High score display
    const highScore = GameStorage.getHighScore()
    this.uiHighScore.style.position = "absolute"
    this.uiHighScore.style.right = "20px"
    this.uiHighScore.style.top = "20px"
    this.uiHighScore.style.color = "#ffd700"
    this.uiHighScore.style.fontFamily = "sans-serif"
    this.uiHighScore.style.fontSize = "20px"
    this.uiHighScore.style.textShadow = "0 0 4px rgba(0,0,0,0.8)"
    this.uiHighScore.innerText = `High: ${highScore}`
    document.body.appendChild(this.uiHighScore)

    // Lives display
    this.uiLives.style.position = "absolute"
    this.uiLives.style.left = "20px"
    this.uiLives.style.top = "60px"
    this.uiLives.style.color = "#fff"
    this.uiLives.style.fontFamily = "sans-serif"
    this.uiLives.style.fontSize = "20px"
    this.uiLives.style.textShadow = "0 0 4px rgba(0,0,0,0.8)"
    this.uiLives.innerText = `Lives: ${this.lives}`
    document.body.appendChild(this.uiLives)

    // Start screen
    this.uiStartScreen.style.position = "absolute"
    this.uiStartScreen.style.width = "100%"
    this.uiStartScreen.style.height = "100%"
    this.uiStartScreen.style.background = "#1a1a2e"
    this.uiStartScreen.style.display = "flex"
    this.uiStartScreen.style.flexDirection = "column"
    this.uiStartScreen.style.alignItems = "center"
    this.uiStartScreen.style.justifyContent = "center"
    this.uiStartScreen.style.gap = "20px"
    this.uiStartScreen.style.zIndex = "10"
    this.uiStartScreen.style.cursor = "pointer"
    this.uiStartScreen.innerHTML = `
      <div style="font-size:48px;color:#fff;font-weight:bold;">Fruit Catcher</div>
      <div style="font-size:24px;color:#ccc;">Touch or click to start</div>
    `
    this.uiStartScreen.addEventListener("pointerdown", () => this.handleStartOrRestart())
    document.body.appendChild(this.uiStartScreen)

    // Game over screen
    this.uiGameOver.style.position = "absolute"
    this.uiGameOver.style.width = "100%"
    this.uiGameOver.style.height = "100%"
    this.uiGameOver.style.background = "rgba(0,0,0,0.8)"
    this.uiGameOver.style.display = "none"
    this.uiGameOver.style.flexDirection = "column"
    this.uiGameOver.style.alignItems = "center"
    this.uiGameOver.style.justifyContent = "center"
    this.uiGameOver.style.gap = "20px"
    this.uiGameOver.innerHTML = `
      <div style="font-size:48px;color:#fff;">Game Over</div>
      <div style="font-size:24px;color:#ccc;">Final Score: ${this.score}</div>
      <button style="font-size:20px;padding:12px 24px;">Restart</button>
    `
    document.body.appendChild(this.uiGameOver)

    this.uiRestartBtn = this.uiGameOver.querySelector("button") as HTMLButtonElement
    this.uiRestartBtn.addEventListener("click", () => this.restart())
  }

  private initEventHandlers(): void {
    // Pointer/touch handling for player
    const onPointer = (e: PointerEvent | TouchEvent) => {
      if (this.stateMachine.getCurrent() !== GameState.Playing) return
      const touch = (e as TouchEvent).touches?.[0]
      const clientX = touch ? touch.clientX : (e as PointerEvent).clientX
      const clientY = touch ? touch.clientY : (e as PointerEvent).clientY

      let logicalX = clientX
      let logicalY = clientY
      if (this.app?.canvas) {
        const rect = this.app.canvas.getBoundingClientRect()
        logicalX = (clientX - rect.left) / this.scaleResult.scale
        logicalY = (clientY - rect.top) / this.scaleResult.scale
      }

      this.player.update(0, this.logicalWidth, this.logicalHeight, { x: logicalX, y: logicalY })
    }

    window.addEventListener("pointerdown", onPointer)
    window.addEventListener("pointermove", onPointer)
    window.addEventListener("pointerup", onPointer)

    // Keyboard fallback (desktop)
    window.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        this.player.update(0, this.logicalWidth, this.logicalHeight, { x: this.player.sprite.x - 50, y: 0 })
      } else if (e.key === "ArrowRight") {
        this.player.update(0, this.logicalWidth, this.logicalHeight, { x: this.player.sprite.x + 50, y: 0 })
      } else if (e.key === "Enter" || e.key === " ") {
        this.handleStartOrRestart()
      }
    })
  }

  private restoreState(): void {
    const highScore = GameStorage.getHighScore()
    if (highScore > this.score) {
      // Already displayed in UI
    }
    this.lives = 3
    this.remainingTime = 120
    this.uiLives.innerText = `Lives: ${this.lives}`
  }

  private onPlayingEnter(): void {
    this.lastSpawn = performance.now()
    this.uiStartScreen.style.display = "none"
    this.audio.playStart()
    this.startGameLoop()
    this.stateMachine.startInactivityTimer()
  }

  private onGameoverEnter(): void {
    this.uiGameOver.style.display = "flex"
    this.uiGameOver.style.zIndex = "10"
    const scoreEl = this.uiGameOver.querySelector("div:nth-child(2)")
    if (scoreEl) {
      scoreEl.textContent = `Final Score: ${this.score}`
    }
    this.audio.playGameOver()
    this.stopGameLoop()
    this.stateMachine.stopInactivityTimer()

    const finalHighScore = GameStorage.getHighScore()
    if (this.score > finalHighScore) {
      GameStorage.setHighScore(this.score)
      this.uiHighScore.innerText = `High: ${this.score}`
    }

    // Auto-reset after 3s if no interaction
    this.gameOverTimer = setTimeout(() => {
      this.setState(GameState.AutoReset)
    }, 3000)
  }

  private onAutoResetEnter(): void {
    this.uiGameOver.style.display = "none"
    this.setState(GameState.Idle)
    this.uiStartScreen.style.display = "flex"
  }

  private startGameLoop(): void {
    if (!this.pixiReady || !this.app) return
    this.app.ticker.remove(this.onTick)
    this.app.ticker.add(this.onTick)
  }

  private stopGameLoop(): void {
    if (!this.app) return
    this.app.ticker.remove(this.onTick)
  }

  private gameLoop(delta: number): void {
    // Update time
    this.remainingTime -= delta
    this.uiLives.innerText = `Lives: ${this.lives} | Time: ${Math.max(0, Math.ceil(this.remainingTime))}s`

    // Check time limit
    if (this.remainingTime <= 0) {
      this.endGame()
      return
    }

    // Spawn items
    const now = performance.now()
    if (now - this.lastSpawn > this.pool.config.spawnInterval) {
      this.spawnItem()
      this.lastSpawn = now
    }

    // Update pool
    const missed = this.pool.update(delta)
    if (missed > 0) {
      this.lives = Math.max(0, this.lives - missed)
      this.audio.playMiss()
      if (this.lives <= 0) {
        this.uiLives.innerText = `Lives: 0 | Time: ${Math.max(0, Math.ceil(this.remainingTime))}s`
        this.endGame()
        return
      }
    }

    // Collision detection
    this.checkCollisions()

    // Update UI
    this.uiScore.innerText = `Score: ${this.score}`
  }

  private spawnItem(): void {
    const type = Object.keys(this.pool.config.pointsPerItem)[Math.floor(Math.random() * Object.keys(this.pool.config.pointsPerItem).length)] as any
    const x = 80 + Math.random() * (this.logicalWidth - 160)
    this.pool.spawn(type, x, 0)
  }

  private checkCollisions(): void {
    const activeItems = this.pool.getActive()
    const basketRect = {
      x: this.player.sprite.x,
      y: this.player.sprite.y,
      width: this.player.getWidth(),
      height: this.player.getHeight(),
    }

    for (const item of activeItems) {
      const itemRect = {
        x: item.sprite.x - item.getWidth() / 2,
        y: item.sprite.y - item.getHeight() / 2,
        width: item.getWidth(),
        height: item.getHeight(),
      }

      if (rectIntersect(basketRect, itemRect)) {
        this.score += item.score
        item.setActive(false) // Deactivate item
        this.audio.playCatch()

        // Update high score check
        const highScore = GameStorage.getHighScore()
        if (this.score > highScore) {
          GameStorage.setHighScore(this.score)
          this.uiHighScore.innerText = `High: ${this.score}`
        }
      }
    }
  }

  private endGame(): void {
    this.setState(GameState.Gameover)
  }

  restart(): void {
    this.setState(GameState.Idle)
    this.uiStartScreen.style.display = "flex"
    this.score = 0
    this.remainingTime = 120
    this.lives = 3
    this.uiScore.innerText = `Score: ${this.score}`
    this.uiLives.innerText = `Lives: ${this.lives}`
    this.pool.dispose()
    this.pool = new Pool(this.logicalWidth, this.logicalHeight, this.pool.config)
    if (this.app) {
      for (const item of this.pool.getAllItems()) {
        this.app.stage.addChild(item.sprite)
      }
    }
  }

  private setState(next: GameState): void {
    this.stateMachine.setState(next)
  }

  handleStartOrRestart(): void {
    if (this.stateMachine.getCurrent() === GameState.Idle ||
        this.stateMachine.getCurrent() === GameState.AutoReset) {
      this.setState(GameState.Playing)
      this.uiStartScreen.style.display = "none"
      this.lastSpawn = performance.now()
      this.startGameLoop()
      this.stateMachine.startInactivityTimer()
    }
  }
}