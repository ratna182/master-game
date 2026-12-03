import * as THREE from "three"
import { QualityPreset } from "./quality"

export interface RendererHandle {
  renderer: THREE.WebGLRenderer
  applyQuality: (preset: QualityPreset) => void
  dispose: () => void
}

export function createRenderer(
  container: HTMLElement,
  preset: QualityPreset,
  onVisibilityChange: (hidden: boolean) => void,
  onContextLost: () => void,
  onContextRestored: () => void,
): RendererHandle {
  const renderer = new THREE.WebGLRenderer({
    antialias: false, // SMAA handled in post-processing
    powerPreference: "high-performance",
  })

  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.78
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const applyQuality = (p: QualityPreset) => {
    const dpr = Math.min(window.devicePixelRatio || 1, p.dprCap)
    renderer.setPixelRatio(dpr)
    renderer.setSize(window.innerWidth, window.innerHeight)
    renderer.toneMapping = p.toneMapping
    renderer.toneMappingExposure = p.exposure
    renderer.maxAnisotropy = p.maxAnisotropy
    renderer.shadowMap.size = p.shadowMapSize
  }

  applyQuality(preset)
  container.appendChild(renderer.domElement)

  const handleContextLost = (e: Event) => {
    e.preventDefault()
    onContextLost()
  }
  const handleContextRestored = () => {
    onContextRestored()
  }
  const handleVisibility = () => {
    onVisibilityChange(document.hidden)
  }

  renderer.domElement.addEventListener("webglcontextlost", handleContextLost)
  renderer.domElement.addEventListener("webglcontextrestored", handleContextRestored)
  document.addEventListener("visibilitychange", handleVisibility)

  const dispose = () => {
    renderer.domElement.removeEventListener("webglcontextlost", handleContextLost)
    renderer.domElement.removeEventListener("webglcontextrestored", handleContextRestored)
    document.removeEventListener("visibilitychange", handleVisibility)
    renderer.dispose()
    renderer.domElement.remove()
  }

  return { renderer, applyQuality, dispose }
}
