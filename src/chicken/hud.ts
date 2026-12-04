type Point = { x: number; y: number }

const panel = "background:rgba(67,56,110,0.85);border:1px solid rgba(255,255,255,0.55);border-radius:999px;box-shadow:0 6px 20px rgba(0,0,0,0.3);"

function el(tag: string, css: string, html = ""): HTMLElement {
  const node = document.createElement(tag)
  node.style.cssText = css
  node.innerHTML = html
  return node
}

export class ChickenHud {
  private readonly host: HTMLElement
  private readonly balanceEl: HTMLElement
  private readonly multiplierEl: HTMLElement
  private readonly profileBalance: HTMLElement
  private readonly progressFill: HTMLElement
  private readonly tutorial: HTMLElement
  private readonly flash: HTMLElement
  private readonly victory: HTMLElement
  private readonly victoryScore: HTMLElement
  private readonly notes: HTMLElement

  constructor(host: HTMLElement, onStart: () => void, onRestart: () => void) {
    this.host = host

    host.appendChild(el("div", `position:absolute;left:3%;top:3%;z-index:5;padding:6px 12px;border:2px solid #fbbf24;border-radius:12px;background:linear-gradient(135deg,rgba(30,41,90,0.9),rgba(67,56,110,0.85));color:#fff;font-weight:900;letter-spacing:0.5px;font-size:clamp(11px,3vw,18px);text-shadow:0 2px 6px #000;`, "CHICKEN ROAD 2"))

    this.balanceEl = el("div", `position:absolute;right:3%;top:3%;z-index:5;padding:8px 16px;${panel}color:#fff;font-weight:900;font-variant-numeric:tabular-nums;font-size:clamp(15px,4.6vw,26px);`, "€ 1.00")
    host.appendChild(this.balanceEl)

    this.multiplierEl = el("div", `position:absolute;right:3%;top:calc(3% + 46px);z-index:5;padding:4px 14px;${panel}color:#bfdbfe;font-weight:800;font-size:clamp(12px,3.2vw,18px);transition:transform 120ms ease-out;`, "X1")
    host.appendChild(this.multiplierEl)

    host.appendChild(el("div", `position:absolute;right:3%;top:calc(3% + 88px);z-index:5;width:74px;padding:6px;background:rgba(15,23,42,0.75);border:1px solid rgba(255,255,255,0.3);border-radius:12px;color:#fff;text-align:center;font-size:10px;`, `<div style="font-size:20px">🦙</div><div style="opacity:0.7">SALDO</div><div id="chicken-profile-balance" style="color:#fbbf24;font-weight:800;font-size:12px">1.00</div>`))
    this.profileBalance = host.querySelector("#chicken-profile-balance") as HTMLElement

    host.appendChild(el("div", `position:absolute;left:3%;right:3%;bottom:3%;height:8px;z-index:5;background:rgba(15,23,42,0.6);border:1px solid rgba(255,255,255,0.4);border-radius:999px;overflow:hidden;`, `<div id="chicken-progress" style="height:100%;width:0%;background:linear-gradient(90deg,#fbbf24,#f59e0b);transition:width 120ms linear"></div>`))
    this.progressFill = host.querySelector("#chicken-progress") as HTMLElement

    this.tutorial = el("div", `position:absolute;left:0;right:0;bottom:12%;z-index:6;display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none;color:#fff;font-weight:700;text-shadow:0 2px 6px #000;`, `<div style="font-size:clamp(13px,3.6vw,20px)">Geser untuk menghindar &amp; mengumpulkan</div><div id="chicken-hand" style="font-size:clamp(34px,10vw,60px);filter:drop-shadow(0 4px 8px rgba(0,0,0,0.45))">👈</div>`)
    host.appendChild(this.tutorial)

    this.flash = el("div", `position:absolute;inset:0;z-index:8;pointer-events:none;opacity:0;background:radial-gradient(circle,transparent 45%,rgba(239,68,68,0.75) 100%);transition:opacity 120ms ease-out;`)
    host.appendChild(this.flash)

    this.notes = el("div", `position:absolute;inset:0;z-index:7;pointer-events:none;overflow:hidden;`)
    host.appendChild(this.notes)

    this.victory = el("div", `position:absolute;inset:0;z-index:10;display:none;align-items:center;justify-content:center;flex-direction:column;gap:14px;overflow:hidden;background:radial-gradient(circle at 50% 40%,rgba(253,224,71,0.95),rgba(180,83,9,0.9) 60%,rgba(30,17,5,0.95));`)
    this.victory.innerHTML = `
      <div id="chicken-rays" style="position:absolute;width:180%;height:180%;background:conic-gradient(from 0deg,rgba(255,255,255,0.25) 0deg 12deg,transparent 12deg 24deg);animation:chicken-spin 18s linear infinite;"></div>
      <div id="chicken-rain" style="position:absolute;inset:0;pointer-events:none;"></div>
      <div style="position:relative;transform:rotate(45deg);width:min(60vw,230px);height:min(60vw,230px);background:linear-gradient(135deg,#fbbf24,#ea580c);border:8px solid #fde68a;box-shadow:0 12px 40px rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;">
        <div style="transform:rotate(-45deg);text-align:center;color:#fff;font-weight:900;font-size:clamp(18px,5vw,34px);line-height:1.05;text-shadow:0 3px 0 #9a3412;">GRAN<br>GANANCIA<div style="font-size:clamp(10px,2.6vw,16px);letter-spacing:2px">BIG WIN</div></div>
      </div>
      <div id="chicken-final-score" style="position:relative;padding:10px 26px;background:rgba(15,23,42,0.7);border:2px solid #fbbf24;border-radius:16px;color:#fde68a;font-weight:900;font-size:clamp(24px,7vw,48px);font-variant-numeric:tabular-nums;">0</div>
      <button id="chicken-play-again" style="position:relative;padding:12px 36px;border:none;border-radius:999px;background:#fbbf24;color:#1c1917;font-weight:900;font-size:clamp(16px,4vw,24px);box-shadow:0 8px 24px rgba(0,0,0,0.4);">PLAY AGAIN</button>
    `
    host.appendChild(this.victory)
    this.victoryScore = this.victory.querySelector("#chicken-final-score") as HTMLElement
    this.victory.style.setProperty("--unused", "")
    if (!document.getElementById("chicken-keyframes")) {
      const style = document.createElement("style")
      style.id = "chicken-keyframes"
      style.textContent = `
        @keyframes chicken-spin { to { transform: rotate(360deg); } }
        @keyframes chicken-hand { 0%,100% { transform: translateX(-38px); } 50% { transform: translateX(38px); } }
        @keyframes chicken-fall { to { transform: translateY(110vh) rotate(720deg); } }
        #chicken-hand { animation: chicken-hand 1.8s ease-in-out infinite; }
      `
      document.head.appendChild(style)
    }
    this.victory.querySelector("#chicken-play-again")!.addEventListener("click", onRestart)
    host.addEventListener("pointerdown", onStart, { once: false })
  }

  setBalance(value: number): void {
    const text = `€ ${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    this.balanceEl.textContent = text
    this.profileBalance.textContent = value.toFixed(2)
    this.balanceEl.style.transform = "scale(1.14)"
    window.setTimeout(() => { this.balanceEl.style.transform = "scale(1)" }, 110)
  }

  setMultiplier(value: number): void {
    this.multiplierEl.textContent = `X${value}`
    this.multiplierEl.style.color = value >= 10 ? "#fbbf24" : "#bfdbfe"
    this.multiplierEl.style.transform = "scale(1.25)"
    window.setTimeout(() => { this.multiplierEl.style.transform = "scale(1)" }, 130)
  }

  setProgress(value: number): void {
    this.progressFill.style.width = `${Math.max(0, Math.min(1, value)) * 100}%`
  }

  hideTutorial(): void {
    this.tutorial.style.display = "none"
  }

  flashHit(): void {
    this.flash.style.opacity = "1"
    window.setTimeout(() => { this.flash.style.opacity = "0" }, 180)
  }

  flyBanknote(from: Point): void {
    const rect = this.host.getBoundingClientRect()
    const targetX = rect.width * 0.84
    const targetY = rect.height * 0.07
    const note = el("div", `position:absolute;left:${from.x}px;top:${from.y}px;z-index:7;padding:4px 8px;background:#86efac;border:2px solid #166534;border-radius:4px;color:#14532d;font-weight:900;font-size:14px;box-shadow:0 4px 10px rgba(0,0,0,0.35);`, "5€")
    this.notes.appendChild(note)
    const start = performance.now()
    const duration = 620
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const cx = (from.x + targetX) / 2
      const cy = Math.min(from.y, targetY) - rect.height * 0.22
      const u = 1 - t
      const x = u * u * from.x + 2 * u * t * cx + t * t * targetX
      const y = u * u * from.y + 2 * u * t * cy + t * t * targetY
      note.style.transform = `translate(${x - from.x}px,${y - from.y}px) scale(${1 + t * 0.35})`
      note.style.opacity = String(1 - t * 0.35)
      if (t < 1) requestAnimationFrame(step)
      else note.remove()
    }
    requestAnimationFrame(step)
  }

  showVictory(total: number): void {
    this.victory.style.display = "flex"
    const rain = this.victory.querySelector("#chicken-rain") as HTMLElement
    for (let i = 0; i < 34; i++) {
      const coin = el("div", `position:absolute;left:${Math.random() * 100}%;top:-12%;width:22px;height:22px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fef08a,#f59e0b 70%);border:2px solid #b45309;animation:chicken-fall ${1.8 + Math.random() * 1.6}s linear ${Math.random() * 1.2}s infinite;`)
      rain.appendChild(coin)
    }
    const start = performance.now()
    const duration = 1100
    const target = total
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      this.victoryScore.textContent = Math.round(target * eased).toLocaleString("en-US")
      if (t < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }

  hideVictory(): void {
    this.victory.style.display = "none"
    const rain = this.victory.querySelector("#chicken-rain") as HTMLElement
    rain.innerHTML = ""
  }
}
