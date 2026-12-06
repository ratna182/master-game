import * as THREE from 'three';

/**
 * Sky: gradient background + sun (built from scratch, no external assets).
 *
 * - Gradient: vertical CanvasTexture (top color -> bottom color) set as scene.background.
 * - Sun: additive Sprite aligned with the directional light's direction, placed at sky distance.
 * - Aurora mood: carried by the sky gradient colors per biome (no extra mesh, zero perf cost).
 *
 * All colors are supplied by the caller (BiomeManager during crossfade), so this stays
 * a pure view layer with no biome-specific code paths.
 */
export class Sky {
  private readonly scene: THREE.Scene;
  private readonly sun: THREE.Sprite;
  private readonly sunTex: THREE.CanvasTexture;
  private readonly sunLightDir = new THREE.Vector3();
  private gradientCanvas: HTMLCanvasElement | null = null;
  private gradientCtx: CanvasRenderingContext2D | null = null;
  private gradientTex: THREE.CanvasTexture | null = null;

  // Sky distance (sun sits on the far plane)
  private readonly skyDistance = 400;

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    // Radial glow texture for the sun disc (generated once, no square sprite artifacts)
    const sunCanvas = document.createElement('canvas');
    sunCanvas.width = 128;
    sunCanvas.height = 128;
    const sctx = sunCanvas.getContext('2d');
    if (sctx && typeof sctx.createRadialGradient === 'function') {
      const rad = sctx.createRadialGradient(64, 64, 4, 64, 64, 64);
      rad.addColorStop(0, 'rgba(255, 255, 240, 1)');
      rad.addColorStop(0.25, 'rgba(255, 214, 120, 0.9)');
      rad.addColorStop(0.6, 'rgba(255, 140, 60, 0.3)');
      rad.addColorStop(1, 'rgba(255, 100, 40, 0)');
      sctx.fillStyle = rad;
      sctx.fillRect(0, 0, 128, 128);
    }
    this.sunTex = new THREE.CanvasTexture(sunCanvas);

    // Sun sprite (additive, glows toward the light direction)
    const sunMat = new THREE.SpriteMaterial({
      map: this.sunTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.sun = new THREE.Sprite(sunMat);
    this.sun.scale.set(64, 64, 1);
    this.sun.position.set(0, this.skyDistance, 0);
    this.sun.visible = false;
    scene.add(this.sun);
  }

  /** Build / rebuild the gradient texture from top/bottom colors. */
  private _buildGradient(top: string, bottom: string): void {
    if (!this.gradientCanvas) {
      this.gradientCanvas = document.createElement('canvas');
      this.gradientCanvas.width = 2;
      this.gradientCanvas.height = 256;
      this.gradientCtx = this.gradientCanvas.getContext('2d')!;
    }
    const ctx = this.gradientCtx!;
    const c = this.gradientCanvas;
    const grad = ctx.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, top.startsWith('#') ? top : `#${top}`);
    grad.addColorStop(1, bottom.startsWith('#') ? bottom : `#${bottom}`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    if (!this.gradientTex) {
      this.gradientTex = new THREE.CanvasTexture(c);
      this.gradientTex.needsUpdate = true;
      this.scene.background = this.gradientTex;
    } else {
      this.gradientTex.needsUpdate = true;
    }
  }

  /** Apply sky colors (called each frame during crossfade). */
  setSkyColors(topColor: string, bottomColor: string): void {
    this._buildGradient(topColor, bottomColor);
  }

  /** Position + color the sun from the directional light. */
  updateSun(dirX: number, dirY: number, dirZ: number, color: string, intensity: number): void {
    // Sun sits opposite the light direction (light shines from sun toward scene)
    this.sunLightDir.set(-dirX, -dirY, -dirZ).normalize();
    this.sun.position.set(
      this.sunLightDir.x * this.skyDistance,
      this.sunLightDir.y * this.skyDistance,
      this.sunLightDir.z * this.skyDistance
    );
    // Always above the horizon slightly
    if (this.sun.position.y < 0) this.sun.position.y = Math.abs(this.sun.position.y) * 0.5;

    const mat = this.sun.material as THREE.SpriteMaterial;
    mat.color.set(color);
    mat.opacity = Math.min(0.9, 0.4 + intensity * 0.3);
    this.sun.visible = true;
  }

  hideSun(): void {
    this.sun.visible = false;
  }

  dispose(): void {
    this.scene.remove(this.sun);
    (this.sun.material as THREE.Material).dispose();
    this.sunTex.dispose();
    if (this.gradientTex) {
      this.gradientTex.dispose();
    }
    if (this.gradientCanvas) {
      // no-op: canvas is GC'd
    }
    this.scene.background = null;
  }
}
