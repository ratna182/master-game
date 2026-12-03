import { ItemType, GameConfig, Vec2, Rect } from "../types"
import { PointData, Graphics } from "pixi.js"

export class Item {
  public readonly sprite: Graphics
  public readonly type: ItemType
  public readonly score: number
  public velocity: Vec2 = { x: 0, y: 0 }
  private readonly width: number
  private readonly height: number
  private active: boolean = false

  getWidth(): number { return this.width }
  getHeight(): number { return this.height }
  isActive(): boolean { return this.active }
  setActive(value: boolean): void {
    this.active = value
    this.sprite.visible = value
  }

  constructor(type: ItemType, x: number, y: number, logicalWidth: number, logicalHeight: number, config: GameConfig) {
    this.type = type
    this.score = config.pointsPerItem[type] ?? 10

    this.width = config.itemWidth
    this.height = config.itemHeight

    this.sprite = new Graphics()
    this.drawFruit(type, config.colors[type])
    this.sprite.visible = false

    this.reset(x, y, logicalWidth, logicalHeight, config)
    this.setActive(false)
  }

  private drawFruit(type: ItemType, color: number): void {
    const w = this.width
    const h = this.height
    const cx = w / 2
    const cy = h / 2

    if (type === "apple") {
      this.sprite.circle(cx, cy + 2, Math.min(w, h) * 0.42).fill({ color })
      this.sprite.rect(cx - 2, 2, 4, 8).fill({ color: 0x6b3e26 })
      this.sprite.ellipse(cx + 6, 6, 6, 3).fill({ color: 0x4caf50 })
    } else if (type === "banana") {
      this.sprite.ellipse(cx, cy, w * 0.45, h * 0.28).fill({ color: 0xffe135 })
      this.sprite.rect(cx - w * 0.45, cy - 3, 5, 6).fill({ color: 0x6b3e26 })
    } else if (type === "cherry") {
      this.sprite.circle(cx - 10, cy + 6, 10).fill({ color })
      this.sprite.circle(cx + 10, cy + 8, 10).fill({ color })
      this.sprite.moveTo(cx - 10, cy - 2).lineTo(cx, 4).lineTo(cx + 10, cy).stroke({ color: 0x4caf50, width: 3 })
    } else if (type === "orange") {
      this.sprite.circle(cx, cy, Math.min(w, h) * 0.44).fill({ color })
      this.sprite.circle(cx + 5, cy - 6, 3).fill({ color: 0xffffff, alpha: 0.35 })
      this.sprite.ellipse(cx, 5, 5, 3).fill({ color: 0x4caf50 })
    } else {
      // pineapple
      this.sprite.roundRect(cx - w * 0.3, cy - h * 0.2, w * 0.6, h * 0.65, 10).fill({ color })
      this.sprite.poly([cx - 10, cy - h * 0.2, cx, 2, cx + 10, cy - h * 0.2]).fill({ color: 0x2e7d32 })
    }
  }

  reset(x: number, y: number, logicalWidth: number, logicalHeight: number, config: GameConfig): void {
    this.setActive(true)
    this.sprite.x = x
    this.sprite.y = y

    // Random horizontal spread
    const spread = 80
    const startX = Math.max(this.width / 2, Math.min(logicalWidth - this.width / 2, x + (Math.random() - 0.5) * spread))
    this.sprite.x = startX

    // Speed based on config
    const speed = config.minSpeed + Math.random() * (config.maxSpeed - config.minSpeed)
    const dirY = 1 + Math.random() * 0.5
    this.velocity = { x: (Math.random() - 0.5) * 50, y: speed * dirY }

    // Reset when off-screen bottom
    this.sprite.y = -this.height
  }

  update(delta: number, logicalHeight: number): void {
    if (!this.active) return

    this.sprite.x += this.velocity.x * delta
    this.sprite.y += this.velocity.y * delta

    // Deactivate when off-screen
    if (this.sprite.y > logicalHeight + this.height) {
      this.setActive(false)
    }
  }

  get rect(): Rect {
    return {
      x: this.sprite.x,
      y: this.sprite.y,
      width: this.width,
      height: this.height,
    }
  }

  dispose(): void {
    this.sprite.destroy()
  }
}