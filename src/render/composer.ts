import * as THREE from "three"
import {
  EffectComposer,
  RenderPass,
  EffectPass,
  BloomEffect,
  SMAAEffect,
  VignetteEffect,
  ChromaticAberrationEffect,
  Effect,
} from "postprocessing"
import { QualityPreset } from "./quality"

export class PostProcessPipeline {
  private readonly composer: EffectComposer
  private readonly camera: THREE.PerspectiveCamera
  private readonly scene: THREE.Scene
  private effectPass: EffectPass | null = null
  private caPass: EffectPass | null = null
  private bloomEffect: BloomEffect | null = null
  private baseBloomIntensity = 0.22

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, preset: QualityPreset) {
    this.scene = scene
    this.camera = camera
    this.composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType })
    this.composer.addPass(new RenderPass(scene, camera))
    this.applyQuality(preset)
  }

  applyQuality(preset: QualityPreset): void {
    if (this.effectPass) {
      this.composer.removePass(this.effectPass)
      this.effectPass.dispose()
      this.effectPass = null
      this.bloomEffect = null
    }
    if (this.caPass) {
      this.composer.removePass(this.caPass)
      this.caPass.dispose()
      this.caPass = null
    }

    const effects: Effect[] = []

    if (preset.smaa) {
      effects.push(new SMAAEffect())
    }
    if (preset.bloom) {
      this.bloomEffect = new BloomEffect({
        intensity: this.baseBloomIntensity,
        luminanceThreshold: 0.85,
        luminanceSmoothing: 0.2,
        mipmapBlur: true,
      })
      effects.push(this.bloomEffect)
    }
    if (preset.vignette) {
      effects.push(new VignetteEffect({ eskil: false, offset: 0.22, darkness: 0.42 }))
    }

    if (effects.length > 0) {
      this.effectPass = new EffectPass(this.camera, ...effects)
      this.composer.addPass(this.effectPass)
    }

    if (preset.chromaticAberration) {
      this.caPass = new EffectPass(
        this.camera,
        new ChromaticAberrationEffect({ offset: new THREE.Vector2(0.0005, 0.0005), radialModulation: true, modulationOffset: 0.2 }),
      )
      this.composer.addPass(this.caPass)
    }
  }

  pulseBloom(): void {
    if (!this.bloomEffect) return
    this.bloomEffect.intensity = 0.45
    setTimeout(() => {
      if (this.bloomEffect) this.bloomEffect.intensity = this.baseBloomIntensity
    }, 120)
  }

  setSize(width: number, height: number): void {
    this.composer.setSize(width, height)
  }

  render(delta: number): void {
    this.composer.render(delta)
  }

  dispose(): void {
    this.composer.dispose()
  }
}
