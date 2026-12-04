import "./chicken/styles.css"
import { ChickenRoad } from "./chicken/game"

document.addEventListener("DOMContentLoaded", () => {
  const root = document.getElementById("game-root") as HTMLDivElement | null
  if (!root) {
    console.error("Game container not found")
    return
  }
  const shell = document.createElement("div")
  shell.id = "game-shell"
  root.appendChild(shell)
  new ChickenRoad(shell)
})
