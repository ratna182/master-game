import * as THREE from 'three';
import type { BiomeConfig } from '../config';

/**
 * Blob shadow: a projected circle decal under the player.
 * No realtime shadows in MVP.
 */
export class BlobShadow {
  private readonly mesh: THREE.Mesh;
  private visible = true;

  constructor(scene: THREE.Scene) {
    const geometry = new THREE.CircleGeometry(0.9, 16);
    geometry.rotateX(-Math.PI / 2);
    const material = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.position.y = 0.02; // slightly above floor
    this.mesh.visible = this.visible;
    scene.add(this.mesh);
  }

  setPosition(x: number, z: number): void {
    this.mesh.position.set(x, 0.02, z);
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
    this.mesh.visible = visible;
  }

  dispose(): void {
    (this.mesh.geometry as THREE.BufferGeometry).dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

/**
 * Manages biome switching. Disposes geometries/materials/textures on swap.
 * Biomes are config objects; no separate code paths per biome.
 */
export class BiomeManager {
  private readonly scene: THREE.Scene;
  private currentBiome: BiomeConfig | null = null;
  private readonly createdObjects: THREE.Object3D[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  /** Apply a biome: set fog, lights, and prop set. Disposes previous biome resources. */
  setBiome(biome: BiomeConfig): void {
    this.disposeCurrent();

    this.currentBiome = biome;

    // Fog
    this.scene.fog = new THREE.Fog(biome.fogColor as string, biome.fogNear, biome.fogFar);

    // Ambient light
    const ambient = new THREE.AmbientLight(
      biome.ambientLightColor as string,
      biome.ambientLightIntensity
    );
    ambient.name = 'ambient-light';
    this.scene.add(ambient);
    this.createdObjects.push(ambient);

    // Hemisphere light (sky/ground fill)
    const hemi = new THREE.HemisphereLight(
      biome.hemisphereLightColor as string,
      biome.hemisphereLightColor as string,
      biome.hemisphereLightIntensity
    );
    hemi.name = 'hemisphere-light';
    this.scene.add(hemi);
    this.createdObjects.push(hemi);

    // Directional light
    const dir = new THREE.DirectionalLight(
      biome.directionalLightColor as string,
      biome.directionalLightIntensity
    );
    dir.position.set(...biome.directionalLightPosition);
    dir.name = 'directional-light';
    this.scene.add(dir);
    this.createdObjects.push(dir);

    // Background color (sky)
    this.scene.background = new THREE.Color(biome.skyColor as string);
  }

  private disposeCurrent(): void {
    if (!this.currentBiome) return;

    // Remove and dispose lights added by this biome
    for (const obj of this.createdObjects) {
      this.scene.remove(obj);
      if (obj.type === 'Light') {
        (obj as THREE.Light).dispose?.();
      }
    }
    this.createdObjects.length = 0;

    // Remove fog
    this.scene.fog = null;
    this.scene.background = null;
    this.currentBiome = null;
  }

  /** Register an object created for this biome so it can be disposed on swap. */
  track(obj: THREE.Object3D): void {
    this.createdObjects.push(obj);
  }

  disposeAll(): void {
    this.disposeCurrent();
  }

  get biome(): BiomeConfig | null {
    return this.currentBiome;
  }
}
