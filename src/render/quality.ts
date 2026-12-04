export type QualityTier = "low" | "medium" | "high" | "ultra"

export interface QualityPreset {
  tier: QualityTier
  dprCap: number
  shadowMapSize: number
  grassCount: number
}

const PRESETS: Record<QualityTier, QualityPreset> = {
  low: { tier: "low", dprCap: 1.0, shadowMapSize: 512, grassCount: 120 },
  medium: { tier: "medium", dprCap: 1.25, shadowMapSize: 1024, grassCount: 250 },
  high: { tier: "high", dprCap: 1.5, shadowMapSize: 1536, grassCount: 450 },
  ultra: { tier: "ultra", dprCap: 2.0, shadowMapSize: 2048, grassCount: 700 },
}

export function detectDefaultQuality(): QualityTier {
  const ua = navigator.userAgent || ""
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (navigator.maxTouchPoints > 1 && window.innerWidth < 1024)
  return isMobile ? "medium" : "high"
}

export function getQualityPreset(tier: QualityTier): QualityPreset {
  return PRESETS[tier]
}
