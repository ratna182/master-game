import * as THREE from "three"

export type QualityTier = "low" | "medium" | "high" | "ultra"

export interface QualityPreset {
  tier: QualityTier
  dprCap: number
  shadowMapSize: number
  grassCount: number
  bloom: boolean
  smaa: boolean
  vignette: boolean
  chromaticAberration: boolean
  exposure: number
  toneMapping: THREE.ToneMapping
  maxAnisotropy: number
}

const PRESETS: Record<QualityTier, QualityPreset> = {
  low: {
    tier: "low",
    dprCap: 1.0,
    shadowMapSize: 512,
    grassCount: 150,
    bloom: false,
    smaa: false,
    vignette: false,
    chromaticAberration: false,
    exposure: 1.0,
    toneMapping: THREE.NoToneMapping,
    maxAnisotropy: 1,
  },
  medium: {
    tier: "medium",
    dprCap: 1.5,
    shadowMapSize: 1024,
    grassCount: 400,
    bloom: true,
    smaa: true,
    vignette: true,
    chromaticAberration: false,
    exposure: 1.2,
    toneMapping: THREE.ACESFilmicToneMapping,
    maxAnisotropy: 2,
  },
  high: {
    tier: "high",
    dprCap: 2.0,
    shadowMapSize: 2048,
    grassCount: 900,
    bloom: true,
    smaa: true,
    vignette: true,
    chromaticAberration: true,
    exposure: 1.4,
    toneMapping: THREE.ACESFilmicToneMapping,
    maxAnisotropy: 4,
  },
  ultra: {
    tier: "ultra",
    dprCap: 2.0,
    shadowMapSize: 4096,
    grassCount: 1400,
    bloom: true,
    smaa: true,
    vignette: true,
    chromaticAberration: true,
    exposure: 1.6,
    toneMapping: THREE.ACESFilmicToneMapping,
    maxAnisotropy: 8,
  },
}

export function detectDefaultQuality(): QualityTier {
  const ua = navigator.userAgent || ""
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (navigator.maxTouchPoints > 1 && window.innerWidth < 1024)
  return isMobile ? "medium" : "high"
}

export function getQualityPreset(tier: QualityTier): QualityPreset {
  return PRESETS[tier]
}
