import { GameConfig } from "./types"
import { Game3D } from "./game/game3d"

document.addEventListener("DOMContentLoaded", () => {
  const gameContainer = document.getElementById("game-root") as HTMLDivElement | null
  if (!gameContainer) {
    console.error("Game container not found")
    return
  }

  const config: GameConfig = {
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
      apple: 10,
      banana: 20,
      cherry: 5,
      orange: 15,
      pineapple: 25,
    },
    colors: {
      apple: 0xff0000,
      banana: 0xffa500,
      cherry: 0xff1493,
      orange: 0xffa500,
      pineapple: 0xffd92f,
    },
  }

  new Game3D(gameContainer, config)
})
