import { Item } from "./item"
import { ItemType, Vec2 } from "../types"
import { PointData } from "pixi.js"

export class Pool {
  private readonly items: Map<string, Item> = new Map()
  private readonly spawnQueue: Array<{ type: string; x: number; y: number }> = []
  private activeIds: Set<string> = new Set()
  public config: any

  constructor(private readonly logicalWidth: number, private readonly logicalHeight: number, config: any) {
    this.config = config
    // Pre-create items
    for (let i = 0; i < 20; i++) {
      const type: ItemType = Object.keys(config.pointsPerItem)[i % Object.keys(config.pointsPerItem).length] as ItemType
      const item = new Item(type, 0, 0, this.logicalWidth, this.logicalHeight, config)
      this.items.set(String(i), item)
    }
  }

  spawn(type: string, x: number, y: number): void {
    for (const [id, item] of this.items.entries()) {
      if (!item.isActive() && item.type === type) {
        item.reset(x, y, this.logicalWidth, this.logicalHeight, this.config)
        this.activeIds.add(id)
        return
      }
    }
    // Fallback: any inactive item
    for (const [id, item] of this.items.entries()) {
      if (!item.isActive()) {
        item.reset(x, y, this.logicalWidth, this.logicalHeight, this.config)
        this.activeIds.add(id)
        return
      }
    }
  }

  update(delta: number): number {
    let missed = 0
    for (const [id, item] of this.items.entries()) {
      if (this.activeIds.has(id)) {
        item.update(delta, this.logicalHeight)
        if (!item.isActive()) {
          this.activeIds.delete(id)
          missed++
        }
      }
    }
    return missed
  }

  getActive(): Item[] {
    const result: Item[] = []
    for (const id of this.activeIds) {
      const item = this.items.get(id)
      if (item && item.isActive()) {
        result.push(item)
      }
    }
    return result
  }

  getAllItems(): Item[] {
    return Array.from(this.items.values())
  }

  dispose(): void {
    for (const item of this.items.values()) {
      item.dispose()
    }
    this.items.clear()
    this.activeIds.clear()
    this.spawnQueue.length = 0
  }
}