import * as THREE from 'three';
import { VoxelModelDef, VoxelPaletteEntry, PartDef } from './model';

export interface MeshedPart {
  name: string;
  geometry: THREE.BufferGeometry;
  emissiveGeometry: THREE.BufferGeometry | null;
  bounds: THREE.Box3;
  triangleCount: number;
}

type Vec3 = [number, number, number];

interface FaceSpec {
  n: Vec3;
  t1: Vec3;
  t2: Vec3;
  base: Vec3;
}

// Each face: normal n, tangents t1/t2 chosen so corners (a,b) wind CCW seen
// from outside, and base = the face-plane offset inside the voxel.
const FACES: FaceSpec[] = [
  { n: [1, 0, 0], t1: [0, 1, 0], t2: [0, 0, 1], base: [1, 0, 0] }, // +X
  { n: [-1, 0, 0], t1: [0, 0, 1], t2: [0, 1, 0], base: [0, 0, 0] }, // -X
  { n: [0, 1, 0], t1: [0, 0, 1], t2: [1, 0, 0], base: [0, 1, 0] }, // +Y
  { n: [0, -1, 0], t1: [1, 0, 0], t2: [0, 0, 1], base: [0, 0, 0] }, // -Y
  { n: [0, 0, 1], t1: [1, 0, 0], t2: [0, 1, 0], base: [0, 0, 1] }, // +Z
  { n: [0, 0, -1], t1: [0, 1, 0], t2: [1, 0, 0], base: [0, 0, 0] }, // -Z
];

const CORNER_ORDER: ReadonlyArray<[number, number]> = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

const AO_MIN = 0.3;

function add3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function scale3(v: Vec3, s: number): Vec3 {
  return [v[0] * s, v[1] * s, v[2] * s];
}

function hexToRgb(hex: number): [number, number, number] {
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
}

function colorWithAo(base: [number, number, number], ao: number): [number, number, number] {
  const k = AO_MIN + (1 - AO_MIN) * ao;
  return [base[0] * k, base[1] * k, base[2] * k];
}

function isSolid(grid: string[][], x: number, y: number, z: number): boolean {
  const layer = grid[y];
  if (layer === undefined) return false;
  const row = layer[z];
  if (row === undefined) return false;
  const ch = row[x];
  return ch !== undefined && ch !== '.';
}

interface GeometryBuffers {
  positions: number[];
  normals: number[];
  colors: number[];
  indices: number[];
}

function emitFace(
  buf: GeometryBuffers,
  wx: number,
  wy: number,
  wz: number,
  face: FaceSpec,
  baseColor: [number, number, number],
  grid: string[][],
  aoEnabled: boolean
): void {
  const start = buf.positions.length / 3;
  const cornerAos: number[] = [];

  for (const [a, b] of CORNER_ORDER) {
    const corner = add3(add3(face.base, scale3(face.t1, a)), scale3(face.t2, b));
    buf.positions.push(wx + corner[0], wy + corner[1], wz + corner[2]);
    buf.normals.push(face.n[0], face.n[1], face.n[2]);

    let ao = 1;
    if (aoEnabled) {
      // Corner method: two edge neighbours + diagonal, all in the front layer.
      const d1 = scale3(face.t1, a === 1 ? 1 : -1);
      const d2 = scale3(face.t2, b === 1 ? 1 : -1);
      const p1 = add3(face.n, d1);
      const p2 = add3(face.n, d2);
      const p3 = add3(p1, d2);
      let solid = 0;
      if (isSolid(grid, wx + p1[0], wy + p1[1], wz + p1[2])) solid += 1;
      if (isSolid(grid, wx + p2[0], wy + p2[1], wz + p2[2])) solid += 1;
      if (isSolid(grid, wx + p3[0], wy + p3[1], wz + p3[2])) solid += 1;
      ao = (3 - solid) / 3;
    }
    cornerAos.push(ao);

    const c = colorWithAo(baseColor, ao);
    buf.colors.push(c[0], c[1], c[2]);
  }

  // Quad-diagonal flip: split along the diagonal that keeps AO interpolation
  // smooth, avoiding visible anisotropy on lit quads.
  const ao0 = cornerAos[0] ?? 1;
  const ao1 = cornerAos[1] ?? 1;
  const ao2 = cornerAos[2] ?? 1;
  const ao3 = cornerAos[3] ?? 1;
  if (ao0 + ao2 >= ao1 + ao3) {
    buf.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  } else {
    buf.indices.push(start + 1, start + 2, start + 3, start + 1, start + 3, start);
  }
}

function meshPart(part: PartDef, palette: Record<string, VoxelPaletteEntry>): MeshedPart {
  const layers = part.layers;
  const opaque: GeometryBuffers = { positions: [], normals: [], colors: [], indices: [] };
  const emissive: GeometryBuffers = { positions: [], normals: [], colors: [], indices: [] };

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (let y = 0; y < layers.length; y += 1) {
    const layer = layers[y];
    if (layer === undefined) continue;
    for (let z = 0; z < layer.length; z += 1) {
      const row = layer[z];
      if (row === undefined) continue;
      for (let x = 0; x < row.length; x += 1) {
        const ch = row[x];
        if (ch === undefined || ch === '.') continue;
        const entry = palette[ch];
        if (entry === undefined) continue;

        const base = hexToRgb(entry.color);
        const isEmissive = entry.emissive === true;

        for (const face of FACES) {
          // Hidden-face culling: skip faces whose neighbour is solid.
          if (isSolid(layers, x + face.n[0], y + face.n[1], z + face.n[2])) continue;

          emitFace(isEmissive ? emissive : opaque, x, y, z, face, base, layers, !isEmissive);

          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (z < minZ) minZ = z;
          if (x + 1 > maxX) maxX = x + 1;
          if (y + 1 > maxY) maxY = y + 1;
          if (z + 1 > maxZ) maxZ = z + 1;
        }
      }
    }
  }

  const buildGeometry = (buf: GeometryBuffers): THREE.BufferGeometry => {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(buf.positions, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(buf.normals, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(buf.colors, 3));
    geom.setIndex(buf.indices);
    geom.computeBoundingBox();
    return geom;
  };

  const geometry = opaque.positions.length > 0 ? buildGeometry(opaque) : new THREE.BufferGeometry();
  const emissiveGeometry = emissive.positions.length > 0 ? buildGeometry(emissive) : null;

  const bounds =
    opaque.positions.length > 0
      ? new THREE.Box3(new THREE.Vector3(minX, minY, minZ), new THREE.Vector3(maxX, maxY, maxZ))
      : new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0));

  const triangleCount = opaque.indices.length / 3 + emissive.indices.length / 3;

  return { name: part.name, geometry, emissiveGeometry, bounds, triangleCount };
}

export function meshModel(model: VoxelModelDef): MeshedPart[] {
  return model.parts.map((part) => meshPart(part, model.palette));
}
