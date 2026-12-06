import * as THREE from 'three';
import type { BiomeConfig } from '../config';
import { GAME, PALETTE } from '../config';
import { Sky } from './sky';
import { BlobShadow } from './blob-shadow';
import { PropManager } from './props';

/**
 * BiomeManager: fog, lights, sky gradient, and props per biome.
 *
 * Biomes are config objects (no separate code paths). When the player crosses a
 * distance threshold, fog/sky/light crossfade over GAME.biomeCrossfadeSeconds (~3s)
 * so there is no visible pop-in at the fog edge. Props (InstancedMesh) are
 * activated only for the current biome's propSet and disposed on swap.
 */
export class BiomeManager {
  private readonly scene: THREE.Scene;
  private readonly sky: Sky;
  private readonly blobShadow: BlobShadow;
  private readonly propManager: PropManager;

  // Persistent lights (colors/intensities interpolated during crossfade)
  private readonly ambient: THREE.AmbientLight;
  private readonly hemi: THREE.HemisphereLight;
  private readonly dir: THREE.DirectionalLight;

  private currentBiome: BiomeConfig | null = null;
  private targetBiome: BiomeConfig | null = null;
  private crossfadeElapsed = 0;
  private crossfadeDuration = GAME.biomeCrossfadeSeconds;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.sky = new Sky(scene);
    this.blobShadow = new BlobShadow(scene);
    this.propManager = new PropManager(scene);
    this.propManager.registerAll();

    // Create lights once; updated during crossfade
    this.ambient = new THREE.AmbientLight('#ffffff', 0.4);
    this.ambient.name = 'ambient-light';
    scene.add(this.ambient);

    this.hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 0.3);
    this.hemi.name = 'hemisphere-light';
    scene.add(this.hemi);

    this.dir = new THREE.DirectionalLight('#ffffff', 1.0);
    this.dir.name = 'directional-light';
    scene.add(this.dir);
  }

  /** Get the biome fully active (after any crossfade completes). */
  get biome(): BiomeConfig | null {
    return this.currentBiome;
  }

  /** Get the sky instance (world wires sun updates). */
  get skyInstance(): Sky {
    return this.sky;
  }

  /** Get the blob shadow. */
  get shadow(): BlobShadow {
    return this.blobShadow;
  }

  /** Get the prop manager. */
  get props(): PropManager {
    return this.propManager;
  }

  /**
   * Instantly apply a biome (boot / restart). No crossfade.
   */
  setBiome(biome: BiomeConfig): void {
    this.currentBiome = biome;
    this.targetBiome = null;
    this.crossfadeElapsed = 0;
    this._applyBiome(biome);
    this.propManager.setActiveKinds(biome.propSet);
    this.propManager.seedAll();
  }

  /**
   * Begin crossfade to a new biome (called when distance crosses a threshold).
   */
  setTargetBiome(biome: BiomeConfig): void {
    if (this.currentBiome && this.currentBiome.id === biome.id) return;
    this.targetBiome = biome;
    this.crossfadeElapsed = 0;
  }

  /** Fixed-timestep update: advance crossfade timer and interpolate visuals. */
  update(dt: number): void {
    if (!this.targetBiome || !this.currentBiome) return;

    this.crossfadeElapsed += dt;
    const t = Math.min(this.crossfadeElapsed / this.crossfadeDuration, 1);

    this._crossfade(this.currentBiome, this.targetBiome, t);

    if (t >= 1) {
      this.currentBiome = this.targetBiome;
      this.targetBiome = null;
      this.crossfadeElapsed = 0;
      this.propManager.setActiveKinds(this.currentBiome.propSet);
      this.propManager.seedAll();
    }
  }

  /** Clear all prop instances (called before re-seeding on biome swap). */
  clearProps(): void {
    this.propManager.clearAll();
  }

  disposeAll(): void {
    this.sky.dispose();
    this.blobShadow.dispose();
    this.propManager.dispose();
    this.scene.remove(this.ambient);
    this.scene.remove(this.hemi);
    this.scene.remove(this.dir);
    this.scene.fog = null;
    this.scene.background = null;
  }

  /* ---------- private ---------- */

  private _applyBiome(biome: BiomeConfig): void {
    // Fog
    this.scene.fog = new THREE.Fog(biome.fogColor as string, biome.fogNear, biome.fogFar);

    // Background (sky top color handled by Sky; keep a solid fallback)
    this.scene.background = new THREE.Color(biome.skyColor as string);

    // Ambient
    this.ambient.color.set(biome.ambientLightColor as string);
    this.ambient.intensity = biome.ambientLightIntensity;

    // Hemisphere
    this.hemi.color.set(biome.hemisphereLightColor as string);
    this.hemi.groundColor.set(biome.hemisphereLightColor as string);
    this.hemi.intensity = biome.hemisphereLightIntensity;

    // Directional
    this.dir.color.set(biome.directionalLightColor as string);
    this.dir.intensity = biome.directionalLightIntensity;
    this.dir.position.set(...biome.directionalLightPosition);

    // Sky gradient + sun
    this.sky.setSkyColors(PALETTE.sunsetSkyTop, PALETTE.sunsetSkyBottom);
    this.sky.updateSun(
      this.dir.position.x,
      this.dir.position.y,
      this.dir.position.z,
      biome.directionalLightColor as string,
      biome.directionalLightIntensity
    );
  }

  private _crossfade(from: BiomeConfig, to: BiomeConfig, t: number): void {
    // Fog color
    const fogC = new THREE.Color(from.fogColor as string).lerp(
      new THREE.Color(to.fogColor as string),
      t
    );
    // Fog near/far
    const fogNear = from.fogNear + (to.fogNear - from.fogNear) * t;
    const fogFar = from.fogFar + (to.fogFar - from.fogFar) * t;
    this.scene.fog = new THREE.Fog(fogC.getHex(), fogNear, fogFar);

    // Ambient
    this.ambient.color
      .copy(new THREE.Color(from.ambientLightColor as string))
      .lerp(new THREE.Color(to.ambientLightColor as string), t);
    this.ambient.intensity =
      from.ambientLightIntensity + (to.ambientLightIntensity - from.ambientLightIntensity) * t;

    // Hemisphere
    this.hemi.color
      .copy(new THREE.Color(from.hemisphereLightColor as string))
      .lerp(new THREE.Color(to.hemisphereLightColor as string), t);
    this.hemi.groundColor.copy(this.hemi.color);
    this.hemi.intensity =
      from.hemisphereLightIntensity +
      (to.hemisphereLightIntensity - from.hemisphereLightIntensity) * t;

    // Directional
    this.dir.color
      .copy(new THREE.Color(from.directionalLightColor as string))
      .lerp(new THREE.Color(to.directionalLightColor as string), t);
    this.dir.intensity =
      from.directionalLightIntensity +
      (to.directionalLightIntensity - from.directionalLightIntensity) * t;
    this.dir.position.set(
      from.directionalLightPosition[0] +
        (to.directionalLightPosition[0] - from.directionalLightPosition[0]) * t,
      from.directionalLightPosition[1] +
        (to.directionalLightPosition[1] - from.directionalLightPosition[1]) * t,
      from.directionalLightPosition[2] +
        (to.directionalLightPosition[2] - from.directionalLightPosition[2]) * t
    );

    // Sky gradient: blend top/bottom colors
    const topC = new THREE.Color(PALETTE.sunsetSkyTop).lerp(
      new THREE.Color(PALETTE.sunsetSkyBottom),
      t
    );
    const bottomC = new THREE.Color(PALETTE.sunsetSkyBottom).lerp(
      new THREE.Color(PALETTE.sunsetSkyTop),
      t
    );
    this.sky.setSkyColors(topC.getHexString(), bottomC.getHexString());
    this.sky.updateSun(
      this.dir.position.x,
      this.dir.position.y,
      this.dir.position.z,
      `#${this.dir.color.getHexString()}`,
      this.dir.intensity
    );
  }
}
