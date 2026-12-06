/**
 * City Run — main game controller.
 * Wires core, world, entities, systems, and UI together.
 * Runs fixed-timestep simulation (1/60s) separate from render with interpolation.
 * Zero allocations in the frame loop; object pools + scratch vectors.
 * Player stays at fixed Z; world and obstacles move backward toward the player.
 */

import * as THREE from 'three';
import {
  FixedLoop,
  InputManager,
  GameRenderer,
  ChaseCamera,
  DevOverlay,
  StateMachine,
  type SimState,
} from './core';
import { World } from './world';
import { DomUI } from './ui';
import { lockPortrait, wireAutoPause } from './platform';
import { getBiomeAtDistance } from './config';
import { Player, InstancedGroup, type Obstacle, type Collectible } from './entities';
import { createGameStats, type GameStats } from './systems/game-state';
import { MAX_OBSTACLES, MAX_COLLECTIBLES, SPAWN_AHEAD_Z } from './app/constants';
import { onSimTick } from './app/simulation';
import {
  startRun as flowStartRun,
  resumeRun as flowResumeRun,
  showMenu as flowShowMenu,
} from './app/game-flow';
import { AudioManager } from './audio';

export class CityRunGame {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: GameRenderer;
  readonly world: World;
  readonly input: InputManager;
  readonly loop: FixedLoop;
  readonly camera: ChaseCamera;
  readonly ui: DomUI;
  readonly devOverlay: DevOverlay;
  readonly state: StateMachine;
  readonly audio: AudioManager;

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

    this.renderer = new GameRenderer(canvas, {
      onContextLost: () => this.loop.setPaused(true),
      onContextRestored: () => {
        this.renderer.handleOrientationChange();
        this.loop.setPaused(false);
      },
    });

    this.world = new World(this.renderer);
    this.world.setBiome(getBiomeAtDistance(0));
    this.currentBiomeId = 'city-rooftops';

    this.player = new Player(this.world.threeScene);

    this.obstacleGeom = new THREE.BoxGeometry(1, 1, 1);
    this.obstacleMat = new THREE.MeshStandardMaterial({
      color: 0xff6d00,
      roughness: 0.5,
      metalness: 0.15,
      flatShading: true,
    });
    this.collectibleGeom = new THREE.CylinderGeometry(0.45, 0.45, 0.14, 8);
    this.collectibleGeom.rotateX(Math.PI / 2);
    this.collectibleMat = new THREE.MeshStandardMaterial({
      color: 0xffd600,
      emissive: 0xffa000,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.6,
      flatShading: true,
    });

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

    // Chase camera follows player X position
    this.camera = new ChaseCamera(this.renderer.threeCamera);
    this.camera.setTargetX(this.player.positionX);

    this.ui = new DomUI({
      onPlay: () => this.handlePlay(),
      onResume: () => this.handleResume(),
      onRestart: () => this.handleRestart(),
      onMainMenu: () => this.handleMainMenu(),
      onShop: () => {
        /* disabled in MVP */
      },
      onStats: () => {
        /* disabled in MVP */
      },
      onToggleSound: () => this.audio.toggleSound(),
      onToggleMusic: () => this.audio.toggleMusic(),
    });
    this.ui.onLaneRequest((dir) => {
      this.player.requestLaneChange(dir);
    });

    this.input = new InputManager(canvas);

    this.devOverlay = new DevOverlay();

    this.audio = new AudioManager();

    this.loop = new FixedLoop({
      onSimTick: (dt) => onSimTick(this, dt),
      onRender: (_alpha, simState) => this._onRender(simState),
    });

    this.state = new StateMachine({
      onEnterBoot: () => {
        this.loop.setPaused(true);
        this.ui.show('menu');
      },
      onEnterMenu: () => {
        this.loop.setPaused(true);
        this.ui.show('menu');
      },
      onEnterPlaying: () => {
        this.loop.setPaused(false);
        this.ui.show('hud');
      },
      onEnterPaused: () => {
        this.loop.setPaused(true);
        this.ui.show('pause');
      },
      onEnterGameOver: () => {
        this.loop.setPaused(true);
        this.ui.show('gameover');
      },
    });

    wireAutoPause(this.loop, () => {
      if (this.state.isPlaying) {
        this.state.pause();
      }
    });

    window.addEventListener('resize', () => this._onResize());
    window.addEventListener('orientationchange', () => {
      this.renderer.handleOrientationChange();
    });
    this._onResize();

    this.loop.start();
    this.state.transition('menu');
  }

  /* ---------- game flow handlers ---------- */

  private handlePlay(): void {
    this.audio.init();
    flowStartRun(this);
    this.state.startGame();
  }

  private handleResume(): void {
    flowResumeRun(this);
    this.state.resume();
  }

  private handleRestart(): void {
    flowStartRun(this);
    this.state.startGame();
  }

  private handleMainMenu(): void {
    flowShowMenu(this);
    this.state.returnToMenu();
  }

  /* ---------- core loop ---------- */

  private _onResize(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    this.renderer.resize(w, h);
  }

  private _onRender(simState: SimState): void {
    // Camera damped follow of player X
    this.camera.update(simState.deltaTime);

    // Dev overlay (FPS, draw calls, triangles)
    this.devOverlay.tick(this.renderer.drawCalls, this.renderer.triangles);

    // UI HUD update
    if (this.state.isPlaying) {
      this.ui.updateHUD(
        this.stats.score,
        this.stats.coins,
        this.stats.multiplier,
        this.stats.shieldActive
      );
    }

    // Sun position (render-phase, follows interpolated light direction)
    this.world.updateRender();

    this.renderer.render();
  }

  dispose(): void {
    this.loop.stop();
    this.ui.destroy();
    this.devOverlay.destroy();
    this.world.dispose();
    this.player.dispose();
    this.obstacleGroup.dispose();
    this.collectibleGroup.dispose();
    this.renderer.dispose();
  }
}
