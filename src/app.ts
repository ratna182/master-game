/**
 * City Run — main game controller.
 * Wires core, world, entities, systems, and UI together.
 * Runs fixed-timestep simulation (1/60s) separate from render with interpolation.
 * Zero allocations in the frame loop; object pools + scratch vectors.
 * Player stays at fixed Z; world and obstacles move backward toward the player.
 */

import * as THREE from 'three';
import { FixedLoop, InputManager, GameRenderer } from './core';
import { World } from './world';
import { DomUI } from './ui';
import { lockPortrait, wireAutoPause } from './platform';
import { getBiomeAtDistance } from './config';
import { Player, InstancedGroup, type Obstacle, type Collectible } from './entities';
import { createGameStats, type GameStats } from './systems/game-state';
import { MAX_OBSTACLES, MAX_COLLECTIBLES, SPAWN_AHEAD_Z } from './app/constants';
import { onSimTick } from './app/simulation';
import { startRun, resumeRun, showMenu } from './app/game-flow';

export class CityRunGame {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: GameRenderer;
  readonly world: World;
  readonly input: InputManager;
  readonly ui: DomUI;
  readonly loop: FixedLoop;
  readonly player: Player;
  readonly obstacleGroup: InstancedGroup;
  readonly collectibleGroup: InstancedGroup;

  readonly obstacleGeom: THREE.BufferGeometry;
  readonly obstacleMat: THREE.Material;
  readonly collectibleGeom: THREE.BufferGeometry;
  readonly collectibleMat: THREE.Material;

  // Active entities (relative Z to player; player stays at Z=0)
  obstacles: Obstacle[] = [];
  collectibles: Collectible[] = [];

  // Game state
  stats: GameStats = createGameStats();
  nextObstacleId = 1;
  nextCollectibleId = 1;
  lastSpawnRelZ = SPAWN_AHEAD_Z;
  currentBiomeId = '';

  // Scratch AABBs (no allocation in frame loop)
  readonly playerAabb = { minX: 0, maxX: 0, minZ: 0, maxZ: 0, minY: 0, maxY: 0 };
  readonly obsAabb = { minX: 0, maxX: 0, minZ: 0, maxZ: 0, minY: 0, maxY: 0 };
  readonly colAabb = { minX: 0, maxX: 0, minZ: 0, maxZ: 0, minY: 0, maxY: 0 };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    lockPortrait();

    this.renderer = new GameRenderer(canvas);
    this.world = new World(this.renderer);
    this.world.setBiome(getBiomeAtDistance(0));
    this.currentBiomeId = 'city-rooftops';

    this.player = new Player(this.world.threeScene);

    this.obstacleGeom = new THREE.BoxGeometry(1, 1, 1);
    this.obstacleMat = new THREE.MeshStandardMaterial({ color: 0xff5722 });
    this.collectibleGeom = new THREE.IcosahedronGeometry(0.5, 0);
    this.collectibleMat = new THREE.MeshStandardMaterial({ color: 0xffd600 });

    this.obstacleGroup = new InstancedGroup(
      this.world.threeScene,
      this.obstacleGeom,
      this.obstacleMat,
      MAX_OBSTACLES
    );
    this.collectibleGroup = new InstancedGroup(
      this.world.threeScene,
      this.collectibleGeom,
      this.collectibleMat,
      MAX_COLLECTIBLES
    );

    this.ui = new DomUI({
      onPlay: () => startRun(this),
      onResume: () => resumeRun(this),
      onRestart: () => startRun(this),
      onMainMenu: () => showMenu(this),
      onShop: () => {
        /* disabled in MVP */
      },
      onStats: () => {
        /* disabled in MVP */
      },
      onToggleSound: () => {},
      onToggleMusic: () => {},
    });
    this.ui.onLaneRequest((dir) => {
      this.player.requestLaneChange(dir);
    });

    this.input = new InputManager(canvas);

    this.loop = new FixedLoop({
      onSimTick: (dt, state) => onSimTick(this, dt, state),
      onRender: () => this._onRender(),
    });

    wireAutoPause(this.loop, () => {
      if (this.ui.screen === 'hud') this.ui.show('pause');
    });

    window.addEventListener('resize', () => this._onResize());
    this._onResize();

    this.loop.start();
    this.loop.setPaused(true);
    this.ui.show('menu');
  }

  private _onResize(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    this.renderer.resize(w, h);
  }

  private _onRender(): void {
    this.ui.updateHUD(
      this.stats.score,
      this.stats.coins,
      this.stats.multiplier,
      this.stats.shieldActive
    );
    this.renderer.render();
  }

  dispose(): void {
    this.loop.stop();
    this.ui.destroy();
    this.world.dispose();
    this.player.dispose();
    this.obstacleGroup.dispose();
    this.collectibleGroup.dispose();
    this.renderer.dispose();
  }
}
