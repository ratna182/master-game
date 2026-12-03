export type Vec2 = { x: number; y: number }

export type Rect = { x: number; y: number; width: number; height: number }

export enum GameState {
  Idle = "idle",
  Attract = "attract",
  Playing = "playing",
  Gameover = "gameover",
  AutoReset = "auto-reset",
}

export enum ItemType {
  Apple = "apple",
  Banana = "banana",
  Cherry = "cherry",
  Orange = "orange",
  Pineapple = "pineapple",
  Grape = "grape",
  Peach = "peach",
  Daisy = "daisy",
  Sunflower = "sunflower",
  Tulip = "tulip",
}

export interface ItemData {
  type: ItemType
  score: number
  color: number
}

export interface PlayerData {
  width: number
  height: number
  hitback: number
}

export interface GameConfig {
  spawnInterval: number
  minSpeed: number
  maxSpeed: number
  minSpawnY: number
  maxSpawnY: number
  itemWidth: number
  itemHeight: number
  basketWidth: number
  basketHeight: number
  livesStart: number
  timeLimit: number
  pointsPerItem: Record<ItemType, number>
  colors: Record<ItemType, number>
}