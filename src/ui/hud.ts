import { QualityTier } from "../render/quality"

export class GameHUD {
  private readonly uiScore: HTMLDivElement
  private readonly uiHighScore: HTMLDivElement
  private readonly uiLives: HTMLDivElement
  private readonly uiStartScreen: HTMLDivElement
  private readonly uiGameOver: HTMLDivElement
  private readonly uiFps: HTMLDivElement
  private readonly qualitySelect: HTMLSelectElement

  constructor(
    initialTier: QualityTier,
    onStart: () => void,
    onRestart: () => void,
    onQualityChange: (tier: QualityTier) => void,
  ) {
    const glass =
      "background:#0f172a;border:1px solid rgba(255,255,255,0.14);border-radius:10px;padding:8px 14px;color:#f8fafc;font-family:system-ui,sans-serif;font-variant-numeric:tabular-nums;z-index:10;"

    this.uiScore = document.createElement("div")
    this.uiScore.style.cssText = `position:fixed;left:max(16px,env(safe-area-inset-left));top:max(16px,env(safe-area-inset-top));font-size:clamp(15px,4vw,20px);font-weight:700;pointer-events:none;${glass}`
    this.uiScore.textContent = "Score: 0"
    document.body.appendChild(this.uiScore)

    this.uiLives = document.createElement("div")
    this.uiLives.style.cssText = `position:fixed;left:max(16px,env(safe-area-inset-left));top:calc(max(16px,env(safe-area-inset-top)) + 48px);font-size:clamp(12px,3vw,15px);font-weight:600;pointer-events:none;${glass}`
    this.uiLives.textContent = "Lives: 3 | 120s"
    document.body.appendChild(this.uiLives)

    this.uiHighScore = document.createElement("div")
    this.uiHighScore.style.cssText = `position:fixed;right:max(16px,env(safe-area-inset-right));top:max(16px,env(safe-area-inset-top));font-size:clamp(13px,3.5vw,16px);font-weight:700;color:#fbbf24;pointer-events:none;${glass}`
    this.uiHighScore.textContent = "High: 0"
    document.body.appendChild(this.uiHighScore)

    this.qualitySelect = document.createElement("select")
    this.qualitySelect.name = "quality"
    this.qualitySelect.style.cssText = `position:fixed;right:max(16px,env(safe-area-inset-right));top:calc(max(16px,env(safe-area-inset-top)) + 48px);max-width:46vw;font-size:16px;min-height:44px;min-width:44px;touch-action:manipulation;cursor:pointer;${glass}`
    for (const t of ["low", "medium", "high", "ultra"] as QualityTier[]) {
      const opt = document.createElement("option")
      opt.value = t
      opt.textContent = `Quality: ${t.toUpperCase()}`
      opt.selected = t === initialTier
      this.qualitySelect.appendChild(opt)
    }
    this.qualitySelect.onchange = () => onQualityChange(this.qualitySelect.value as QualityTier)
    document.body.appendChild(this.qualitySelect)

    this.uiFps = document.createElement("div")
    this.uiFps.style.cssText =
      "position:fixed;left:max(16px,env(safe-area-inset-left));bottom:max(12px,env(safe-area-inset-bottom));font-family:monospace;font-size:12px;color:#94a3b8;pointer-events:none;z-index:10;"
    document.body.appendChild(this.uiFps)

    this.uiStartScreen = document.createElement("div")
    this.uiStartScreen.style.cssText =
      "position:fixed;inset:0;background:rgba(15,23,42,0.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;z-index:20;cursor:pointer;"
    this.uiStartScreen.innerHTML = `
      <div style="font-size:clamp(26px,7vw,44px);color:#fff;font-weight:800;letter-spacing:-0.5px;">Fruit Catcher 3D</div>
      <div style="font-size:clamp(14px,4vw,18px);color:#e2e8f0;">Touch or click to start</div>
      <div style="font-size:12px;color:#64748b;opacity:0.7;">Biore Edition</div>
    `
    this.uiStartScreen.addEventListener("pointerdown", onStart)
    document.body.appendChild(this.uiStartScreen)

    this.uiGameOver = document.createElement("div")
    this.uiGameOver.style.cssText =
      "position:fixed;inset:0;background:rgba(15,23,42,0.94);display:none;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;z-index:20;"
    this.uiGameOver.innerHTML = `
      <div style="font-size:clamp(26px,7vw,42px);color:#fff;font-weight:800;">Game Over</div>
      <div style="font-size:clamp(16px,5vw,22px);color:#fbbf24;font-variant-numeric:tabular-nums;" id="hudFinalScore">Final Score: 0</div>
      <button style="font-size:18px;padding:12px 28px;background:#fbbf24;color:#0f172a;border:none;border-radius:8px;cursor:pointer;font-weight:700;">Restart</button>
    `
    const btn = this.uiGameOver.querySelector("button") as HTMLButtonElement
    btn.addEventListener("click", onRestart)
    document.body.appendChild(this.uiGameOver)
  }

  private setText(el: HTMLElement, text: string): void {
    if (el.textContent !== text) el.textContent = text
  }

  setScore(score: number): void {
    this.setText(this.uiScore, `Score: ${score}`)
  }

  setHighScore(high: number): void {
    this.setText(this.uiHighScore, `High: ${high}`)
  }

  setLivesAndTime(lives: number, timeSec: number): void {
    this.setText(this.uiLives, `Lives: ${lives} | ${Math.max(0, Math.ceil(timeSec))}s`)
  }

  setFps(fps: number): void {
    this.setText(this.uiFps, `${fps} FPS`)
  }

  showStart(): void {
    this.uiStartScreen.style.display = "flex"
    this.uiGameOver.style.display = "none"
  }

  hideOverlays(): void {
    this.uiStartScreen.style.display = "none"
    this.uiGameOver.style.display = "none"
  }

  showGameOver(score: number): void {
    const el = this.uiGameOver.querySelector("#hudFinalScore")
    if (el) this.setText(el as HTMLElement, `Final Score: ${score}`)
    this.uiGameOver.style.display = "flex"
  }
}
