import * as THREE from 'three';
import type { BiomeConfig } from '../config';
import { getBiomeAtDistance } from '../config';
import { GameRenderer } from '../core';
import { BiomeManager } from './biome-manager';
import { BlobShadow } from './blob-shadow';
import { Track } from './track';
import { PropManager } from './props';

/**
 * World assembly: scene, camera, track, biome manager, sky, blob shadow, props.
 * Owns all Three.js scene graph nodes for the game world.
 *
 * World-shift / floating origin: the player stays at fixed Z; the track and
 * props shift backward toward the player each tick, recycling segments behind
 * the player to the front. This avoids float drift at large distances.
 */
export class World {
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly biomeManager: BiomeManager;
  private readonly track: Track;

  constructor(renderer: GameRenderer) {
    this.scene = renderer.threeScene;
    this.camera = renderer.threeCamera;

    this.biomeManager = new BiomeManager(this.scene);
    this.track = new Track();
    this.track.addTo(this.scene);

    // Apply the starting biome instantly (no crossfade at boot)
    const startBiome = getBiomeAtDistance(0);
    this.biomeManager.setBiome(startBiome);

    // Sky sun: wire to directional light direction
    this._bindSunToLight();
  }

  get threeScene(): THREE.Scene {
    return this.scene;
  }

  get threeCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }

  get trackInstance(): Track {
    return this.track;
  }

  get shadow(): BlobShadow {
    return this.biomeManager.shadow;
  }

  get biome(): BiomeConfig | null {
    return this.biomeManager.biome;
  }

  get props(): PropManager {
    return this.biomeManager.props;
  }

  /** Apply a biome configuration (fog, lights, sky, props). Crossfade if different. */
  setBiome(biome: BiomeConfig): void {
    if (this.biome && this.biome.id === biome.id) return;
    this.biomeManager.setTargetBiome(biome);
    this.track.setBiomeColor(biome);
  }

  /** Instant biome apply (boot / restart). */
  setBiomeInstant(biome: BiomeConfig): void {
    this.biomeManager.setBiome(biome);
    this.track.setBiomeColor(biome);
  }

  /** Update blob shadow position + scale under the player. */
  updateShadow(x: number, z: number, scale: number): void {
    this.biomeManager.shadow.setPosition(x, z, scale);
  }

  /** Fixed-timestep sim update: advance crossfade timer; shift track + props. */
  updateSim(dt: number): void {
    this.biomeManager.update(dt);
  }

  /** Shift the track and props by deltaZ (forward motion, floating origin). */
  shiftTrack(deltaZ: number): void {
    this.track.shift(deltaZ);
    this.biomeManager.props.shift(deltaZ);
    this.track.updateMatrices();
    this.biomeManager.props.updateMatrices();
  }

  /** Render-phase visual update: position the sun from the directional light. */
  updateRender(): void {
    const biome = this.biome;
    const dir = this.biomeManager['dir'];
    if (biome && dir) {
      this.biomeManager.skyInstance.updateSun(
        dir.position.x,
        dir.position.y,
        dir.position.z,
        dir.color.getHexString(),
        dir.intensity
      );
    }
  }

  dispose(): void {
    this.track.dispose();
    this.biomeManager.disposeAll();
    this.scene.background = null;
  }

  /* ---------- private ---------- */

  private _bindSunToLight(): void {
    // Initial sun alignment (refined each frame in updateRender)
    const startBiome = this.biome;
    if (startBiome) {
      const pos = startBiome.directionalLightPosition;
      this.biomeManager.skyInstance.updateSun(
        pos[0],
        pos[1],
        pos[2],
        startBiome.directionalLightColor as string,
        startBiome.directionalLightIntensity
      );
    }
  }
}
