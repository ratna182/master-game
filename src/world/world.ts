import * as THREE from 'three';
import type { BiomeConfig } from '../config';
import { GameRenderer } from '../core';
import { BiomeManager, BlobShadow } from './biome-manager';
import { Track } from './track';

/**
 * World assembly: scene, camera, track, biome manager, blob shadow.
 * Owns all Three.js scene graph nodes for the game world.
 */

export class World {
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly biomeManager: BiomeManager;
  private readonly track: Track;
  private readonly blobShadow: BlobShadow;

  constructor(renderer: GameRenderer) {
    this.scene = renderer.threeScene;
    this.camera = renderer.threeCamera;

    this.biomeManager = new BiomeManager(this.scene);
    this.track = new Track();
    this.track.addTo(this.scene);
    this.blobShadow = new BlobShadow(this.scene);

    // Add a grid helper for visual reference (can be removed later)
    const grid = new THREE.GridHelper(100, 20, 0x444444, 0x222222);
    grid.position.y = 0.01;
    this.scene.add(grid);
    this.biomeManager.track(grid);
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
    return this.blobShadow;
  }

  /** Apply a biome configuration (fog, lights, sky, props). */
  setBiome(biome: BiomeConfig): void {
    this.biomeManager.setBiome(biome);
    this.track.setBiomeColor(biome);
  }

  /** Update blob shadow position under the player. */
  updateShadow(x: number, z: number): void {
    this.blobShadow.setPosition(x, z);
  }

  /** Shift the track by deltaZ (forward motion). */
  shiftTrack(deltaZ: number): void {
    this.track.shift(deltaZ);
  }

  dispose(): void {
    this.track.dispose();
    this.blobShadow.dispose();
    this.biomeManager.disposeAll();
  }
}
