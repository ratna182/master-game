import * as THREE from 'three';
import { PALETTE } from './palette';

/**
 * Blueprint for a prop kind built from Three.js primitives.
 * Geometries/materials are cached and shared across all PropGroups of the same kind.
 * All magic numbers live here (config layer).
 */
export interface PropBlueprint {
  kind: string;
  buildGeometry(): THREE.BufferGeometry;
  buildMaterial(): THREE.Material;
  maxCount: number;
  halfWidth: number;
}

/** Geometry/material cache keyed by prop kind. */
const geomCache = new Map<string, THREE.BufferGeometry>();
const matCache = new Map<string, THREE.Material>();

export function getGeometry(kind: string, build: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = geomCache.get(kind);
  if (!g) {
    g = build();
    geomCache.set(kind, g);
  }
  return g;
}

export function getMaterial(kind: string, build: () => THREE.Material): THREE.Material {
  let m = matCache.get(kind);
  if (!m) {
    m = build();
    matCache.set(kind, m);
  }
  return m;
}

/* ------------------------------------------------------------------ */
/* Primitive builders (one shape per prop kind, kept tiny for mobile) */
/* ------------------------------------------------------------------ */

function buildBox(w: number, h: number, d: number): THREE.BufferGeometry {
  return new THREE.BoxGeometry(w, h, d);
}

function buildCylinder(r: number, h: number, segs = 8): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(r, r, h, segs);
}

function buildCone(r: number, h: number, segs = 8): THREE.BufferGeometry {
  return new THREE.ConeGeometry(r, h, segs);
}

/** Shared lit material for props (reacts to biome lights). */
export function propMaterial(color: string): THREE.Material {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.1 });
}

/** Emissive material for neon signs / waterfall / crystals. */
export function emissiveMaterial(color: string): THREE.Material {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 1.0,
    roughness: 0.3,
    metalness: 0.1,
  });
}

export const PROP_BLUEPRINTS: Record<string, PropBlueprint> = {
  waterTower: {
    kind: 'waterTower',
    maxCount: 16,
    halfWidth: 0.9,
    buildGeometry: () => buildCylinder(0.5, 4),
    buildMaterial: () => propMaterial(PALETTE.rooftopPurple),
  },
  acUnit: {
    kind: 'acUnit',
    maxCount: 24,
    halfWidth: 0.5,
    buildGeometry: () => buildBox(1, 0.6, 0.6),
    buildMaterial: () => propMaterial(PALETTE.rooftopBuilding),
  },
  neonSign: {
    kind: 'neonSign',
    maxCount: 16,
    halfWidth: 0.3,
    buildGeometry: () => buildBox(0.1, 1.2, 2),
    buildMaterial: () => emissiveMaterial(PALETTE.neonCyan),
  },
  fence: {
    kind: 'fence',
    maxCount: 32,
    halfWidth: 0.15,
    buildGeometry: () => buildBox(0.1, 0.8, 0.1),
    buildMaterial: () => propMaterial('#555555'),
  },
  tree: {
    kind: 'tree',
    maxCount: 16,
    halfWidth: 1.0,
    buildGeometry: () => buildCylinder(0.4, 5),
    buildMaterial: () => propMaterial(PALETTE.jungleDeepGreen),
  },
  stoneRuins: {
    kind: 'stoneRuins',
    maxCount: 16,
    halfWidth: 1.2,
    buildGeometry: () => buildBox(2.4, 1.6, 2.4),
    buildMaterial: () => propMaterial(PALETTE.jungleStone),
  },
  waterfall: {
    kind: 'waterfall',
    maxCount: 8,
    halfWidth: 0.5,
    buildGeometry: () => buildBox(0.1, 4, 0.1),
    buildMaterial: () => emissiveMaterial(PALETTE.jungleWater),
  },
  vine: {
    kind: 'vine',
    maxCount: 24,
    halfWidth: 0.1,
    buildGeometry: () => buildBox(0.1, 2, 0.1),
    buildMaterial: () => propMaterial(PALETTE.jungleDeepGreen),
  },
  pineTree: {
    kind: 'pineTree',
    maxCount: 16,
    halfWidth: 0.8,
    buildGeometry: () => buildCone(0.7, 5),
    buildMaterial: () => propMaterial('#1a4a1a'),
  },
  iceArch: {
    kind: 'iceArch',
    maxCount: 8,
    halfWidth: 1.5,
    buildGeometry: () => new THREE.TorusGeometry(1.4, 0.15, 8, 16, Math.PI),
    buildMaterial: () => propMaterial(PALETTE.iceBlue),
  },
  iceCrystal: {
    kind: 'iceCrystal',
    maxCount: 16,
    halfWidth: 0.4,
    buildGeometry: () => buildCone(0.3, 2),
    buildMaterial: () => emissiveMaterial(PALETTE.iceBlue),
  },
  snowRock: {
    kind: 'snowRock',
    maxCount: 24,
    halfWidth: 0.9,
    buildGeometry: () => buildBox(1.8, 1.2, 1.8),
    buildMaterial: () => propMaterial(PALETTE.snowWhite),
  },
};

/** Dispose all cached geometries/materials (call on app dispose). */
export function disposePropCaches(): void {
  for (const g of geomCache.values()) g.dispose();
  for (const m of matCache.values()) m.dispose();
  geomCache.clear();
  matCache.clear();
}
