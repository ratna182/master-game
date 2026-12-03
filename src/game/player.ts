import { Vec2, PlayerData, GameConfig } from "../types"
import { PointData, Graphics } from "pixi.js"

export class Player {
  public readonly sprite: Graphics
  private readonly speed: number = 400
  private readonly lerpFactor: number = 0.15
  private targetPos: Vec2 = { x: 0, y: 0 }
  private readonly width: number
  private readonly height: number

  getWidth(): number { return this.width }
  getHeight(): number { return this.height }

  constructor(config: PlayerData, logicalWidth: number, logicalHeight: number) {
    this.width = config.width
    this.height = config.height

    this.sprite = new Graphics()
    // Basket body
    this.sprite.roundRect(10, 18, this.width - 20, this.height - 24, 16).fill({ color: 0xc68642 })
    // Basket rim
    this.sprite.roundRect(0, 8, this.width, 22, 10).fill({ color: 0xe0a96d })
    // Basket highlight
    this.sprite.roundRect(14, 12, this.width - 28, 6, 3).fill({ color: 0xffe0b2, alpha: 0.6 })

    this.sprite.x = logicalWidth / 2 - this.width / 2
    this.sprite.y = logicalHeight - this.height - 40
  }

  get position(): Vec2 {
    return { x: this.sprite.x, y: this.sprite.y }
  }

  set position(v: Vec2) {
    this.sprite.x = v.x
    this.sprite.y = v.y
  }

  update(delta: number, logicalWidth: number, logicalHeight: number, pointer: Vec2 | null): void {
    // Lerp-smoothed target positioning
    this.targetPos.x = pointer?.x ?? logicalWidth / 2
    this.targetPos.y = logicalHeight - this.height - 40

    const lerpX = this.lerpFactor * this.targetPos.x + (1 - this.lerpFactor) * (this.sprite.x + this.width / 2)
    const lerpY = this.lerpFactor * this.targetPos.y + (1 - this.lerpFactor) * (this.sprite.y + this.height / 2)

    // Clamp to screen bounds (with basket width/height consideration)
    const minX = 0
    const maxX = logicalWidth - this.width
    const minY = 0
    const maxY = logicalHeight - this.height

    this.sprite.x = Math.min(Math.max(lerpX - this.width / 2, minX), maxX)
    this.sprite.y = Math.min(Math.max(lerpY - this.height / 2, minY), maxY)
  }

  dispose(): void {
    this.sprite.destroy()
  }
}