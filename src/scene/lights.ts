import * as THREE from "three"
import { QualityPreset } from "../render/quality"

export interface LightsHandle {
  sun: THREE.DirectionalLight
  applyQuality: (preset: QualityPreset) => void
}

export function createSceneLights(scene: THREE.Scene, preset: QualityPreset): LightsHandle {
  const hemi = new THREE.HemisphereLight(0xffe9d2, 0x2b3a2e, 0.65)
  scene.add(hemi)

  const sun = new THREE.DirectionalLight(0xffe0b2, 2.2)
  sun.position.set(8, 14, 10)
  sun.castShadow = true
  sun.shadow.camera.left = -10
  sun.shadow.camera.right = 10
  sun.shadow.camera.top = 12
  sun.shadow.camera.bottom = -10
  sun.shadow.camera.near = 1
  sun.shadow.camera.far = 38
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.02
  scene.add(sun)

  // Cool rim light behind the cart
  const rim = new THREE.DirectionalLight(0x93c5fd, 0.75)
  rim.position.set(-7, 5, -10)
  scene.add(rim)

  const applyQuality = (p: QualityPreset) => {
    sun.shadow.mapSize.set(p.shadowMapSize, p.shadowMapSize)
    if (sun.shadow.map) {
      sun.shadow.map.dispose()
      sun.shadow.map = null
    }
  }

  applyQuality(preset)
  return { sun, applyQuality }
}
