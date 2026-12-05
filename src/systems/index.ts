export {
  aabbOverlap,
  computePlayerAABB,
  computeObstacleAABB,
  computeCollectibleAABB,
} from './collision';
export { spawnPattern, nextSpawnDistance, type SpawnedPattern } from './spawner';
export {
  createGameStats,
  updateStats,
  addScore,
  addCoins,
  addGems,
  activateMultiplier,
  activateShield,
  deactivateShield,
  canRevive,
  useRevive,
  setGameOver,
  resetStats,
  type GameStats,
} from './game-state';
