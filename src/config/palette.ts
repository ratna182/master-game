/**
 * Palette hex values extracted from /reference images.
 * All magic color values live here; no other file may define colors.
 */
export const PALETTE = {
  // Neon accents
  neonCyan: '#00E5FF',
  neonMagenta: '#FF00FF',

  // Biome 1: City rooftops at sunset
  sunsetSkyTop: '#FFB74D',
  sunsetSkyBottom: '#FB8C00',
  rooftopPurple: '#4A1C6C',
  rooftopBuilding: '#3E2723',
  laneLineNeon: '#00E5FF',

  // Biome 2: Jungle ruins
  jungleTreeGreen: '#4CAF50',
  jungleDeepGreen: '#2E7D32',
  jungleStone: '#795548',
  jungleWater: '#009688',

  // Biome 3: Snowy pass with aurora
  snowWhite: '#FFFFFF',
  iceBlue: '#B2EBF2',
  snowPassBlue: '#E3F2FD',
  auroraGreen: '#00E676',
  auroraPurple: '#D500F9',

  // Collectibles
  coinGold: '#FFD600',
  gemPremium: '#00C853',

  // UI
  uiBgPurple: '#4527A0',
  uiPanel: '#303F9F',
  textLight: '#FFFFFF',
  textDark: '#212121',

  // Power-up / state colors
  shieldCyan: '#00E5FF',
  multiplierAmber: '#FFD600',
  magnetPurple: '#D500F9',

  // Buttons
  resumeGreen: '#4CAF50',
  restartOrange: '#FB8C00',
  mainMenuRed: '#F44336',

  // Misc
  obstacleCaution: '#FF5722',
  floorGap: '#1A1A1A',
} as const;

export type PaletteKey = keyof typeof PALETTE;
