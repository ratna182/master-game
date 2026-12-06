import type { ColorRepresentation } from 'three';

/**
 * Biome configuration. Each biome is a data object, not a separate code path.
 * The renderer reads these values to set fog, lights, and prop selection.
 */
export interface BiomeConfig {
  id: string;
  name: string;
  // Distance range where this biome is active (in world units)
  startDistance: number;
  endDistance: number;
  // Palette references (keys into PALETTE)
  skyColor: ColorRepresentation;
  fogColor: ColorRepresentation;
  fogNear: number;
  fogFar: number;
  ambientLightColor: ColorRepresentation;
  ambientLightIntensity: number;
  hemisphereLightColor: ColorRepresentation;
  hemisphereLightIntensity: number;
  directionalLightColor: ColorRepresentation;
  directionalLightIntensity: number;
  directionalLightPosition: [number, number, number];
  // Prop set names available in this biome
  propSet: string[];
}

export const BIOMES: BiomeConfig[] = [
  {
    id: 'city-rooftops',
    name: 'City rooftops at sunset',
    startDistance: 0,
    endDistance: 600,
    skyColor: '#FFB74D',
    fogColor: '#4A1C6C',
    fogNear: 80,
    fogFar: 320,
    ambientLightColor: '#FFFFFF',
    ambientLightIntensity: 0.75,
    hemisphereLightColor: '#FF8A65',
    hemisphereLightIntensity: 0.55,
    directionalLightColor: '#FFB74D',
    directionalLightIntensity: 1.0,
    directionalLightPosition: [10, 20, 10],
    propSet: ['waterTower', 'acUnit', 'neonSign', 'fence'],
  },
  {
    id: 'jungle-ruins',
    name: 'Jungle ruins',
    startDistance: 600,
    endDistance: 1400,
    skyColor: '#2E7D32',
    fogColor: '#1B5E20',
    fogNear: 60,
    fogFar: 450,
    ambientLightColor: '#FFFFFF',
    ambientLightIntensity: 0.5,
    hemisphereLightColor: '#2E7D32',
    hemisphereLightIntensity: 0.3,
    directionalLightColor: '#4CAF50',
    directionalLightIntensity: 0.9,
    directionalLightPosition: [5, 15, 5],
    propSet: ['tree', 'stoneRuins', 'waterfall', 'vine'],
  },
  {
    id: 'snowy-pass',
    name: 'Snowy pass with aurora',
    startDistance: 1400,
    endDistance: Infinity,
    skyColor: '#00E676',
    fogColor: '#E3F2FD',
    fogNear: 80,
    fogFar: 500,
    ambientLightColor: '#FFFFFF',
    ambientLightIntensity: 0.6,
    hemisphereLightColor: '#00E676',
    hemisphereLightIntensity: 0.4,
    directionalLightColor: '#B2EBF2',
    directionalLightIntensity: 1.1,
    directionalLightPosition: [-10, 25, -10],
    propSet: ['pineTree', 'iceArch', 'iceCrystal', 'snowRock'],
  },
] as const;

/**
 * Returns the biome config active at the given distance.
 */
export function getBiomeAtDistance(distance: number): BiomeConfig {
  for (const biome of BIOMES) {
    if (distance >= biome.startDistance && distance < biome.endDistance) {
      return biome;
    }
  }
  return BIOMES[BIOMES.length - 1];
}

/**
 * Returns the index of the biome active at the given distance.
 */
export function getBiomeIndexAtDistance(distance: number): number {
  for (let i = 0; i < BIOMES.length; i++) {
    if (distance >= BIOMES[i].startDistance && distance < BIOMES[i].endDistance) {
      return i;
    }
  }
  return BIOMES.length - 1;
}
