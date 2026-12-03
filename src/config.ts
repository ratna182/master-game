import { GameConfig, ItemType, ItemData, PlayerData } from "./types"

export const DEFAULT_CONFIG: GameConfig = {
  spawnInterval: 800,
  minSpeed: 150,
  maxSpeed: 300,
  minSpawnY: 0,
  maxSpawnY: 160,
  itemWidth: 56,
  itemHeight: 44,
  basketWidth: 180,
  basketHeight: 140,
  livesStart: 3,
  timeLimit: 120,
  pointsPerItem: {
    [ItemType.Apple]: 10,
    [ItemType.Banana]: 20,
    [ItemType.Cherry]: 5,
    [ItemType.Orange]: 15,
    [ItemType.Pineapple]: 25,
  },
  colors: {
    [ItemType.Apple]: 0xff0000,
    [ItemType.Banana]: 0xffa500,
    [ItemType.Cherry]: 0xff1493,
    [ItemType.Orange]: 0xffa500,
    [ItemType.Pineapple]: 0xffd92f,
  },
}

export const ITEM_TYPES: ItemData[] = [
  { type: ItemType.Apple, score: 10, color: 0xff0000 },
  { type: ItemType.Banana, score: 20, color: 0xffa500 },
  { type: ItemType.Cherry, score: 5, color: 0xff1493 },
  { type: ItemType.Orange, score: 15, color: 0xffa500 },
  { type: ItemType.Pineapple, score: 25, color: 0xffd92f },
]