/**
 * Game flow: start/resume/menu/game-over.
 * Operates on CityRunGame instance fields (accessible via module scope).
 */

import { CityRunGame } from '../app';
import { getBiomeAtDistance } from '../config';
import { setGameOver, resetStats, canRevive } from '../systems/game-state';
import { SPAWN_AHEAD_Z } from './constants';

export function startRun(game: CityRunGame): void {
  game.stats = resetStats(game.stats.bestScore);
  game.player.reset();
  game.obstacles.length = 0;
  game.collectibles.length = 0;
  game.obstacleGroup.clear();
  game.collectibleGroup.clear();
  game.nextObstacleId = 1;
  game.nextCollectibleId = 1;
  game.lastSpawnRelZ = SPAWN_AHEAD_Z;
  game.world.setBiomeInstant(getBiomeAtDistance(0));
  game.currentBiomeId = 'city-rooftops';
  game.world.shiftTrack(0);
  game.world.updateShadow(0, 0, 1);
  game.ui.updateHUD(0, 0, 1, false);
  game.ui.show('hud');
  game.loop.setPaused(false);
}

export function resumeRun(game: CityRunGame): void {
  game.loop.setPaused(false);
  game.ui.show('hud');
}

export function showMenu(game: CityRunGame): void {
  game.loop.setPaused(true);
  game.ui.show('menu');
}

export function gameOver(game: CityRunGame): void {
  game.stats = setGameOver(game.stats);
  game.loop.setPaused(true);
  const canReviveFlag = canRevive(game.stats);
  game.ui.setGameOver(
    game.stats.score,
    game.stats.bestScore,
    canReviveFlag,
    game.stats.revivesUsed
  );
  game.ui.show('gameover');
}
