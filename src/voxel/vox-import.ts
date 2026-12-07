import { VoxelModelDef, VoxelPaletteEntry } from './model';

const VOXEL_SIZE = 0.125;

interface VoxelSize {
  x: number;
  y: number;
  z: number;
}

interface VoxelVoxel {
  x: number;
  y: number;
  z: number;
  colorIndex: number;
}

interface ParsedVox {
  size: VoxelSize;
  voxels: VoxelVoxel[];
  palette: number[];
}

function parseVox(data: Uint8Array): ParsedVox | null {
  if (data.length < 4) return null;
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const magic = String.fromCharCode(data[0] ?? 0, data[1] ?? 0, data[2] ?? 0, data[3] ?? 0);
  if (magic !== 'VOX ') return null;

  let size: VoxelSize | null = null;
  const voxels: VoxelVoxel[] = [];
  const palette: number[] = [];
  let i = 4;

  while (i + 12 <= data.length) {
    const chunkId = String.fromCharCode(
      data[i] ?? 0,
      data[i + 1] ?? 0,
      data[i + 2] ?? 0,
      data[i + 3] ?? 0
    );
    i += 4;
    if (i + 8 > data.length) break;
    const chunkSize = view.getUint32(i, true);
    i += 4;
    const childSize = view.getUint32(i, true);
    i += 4;

    if (i + chunkSize > data.length) break;

    if (chunkId === 'SIZE') {
      size = {
        x: view.getUint32(i, true),
        y: view.getUint32(i + 4, true),
        z: view.getUint32(i + 8, true),
      };
    } else if (chunkId === 'XYZI') {
      const numVoxels = view.getUint32(i, true);
      let p = i + 4;
      for (let v = 0; v < numVoxels && p + 4 <= data.length; v += 1) {
        const x = data[p] ?? 0;
        const y = data[p + 1] ?? 0;
        const z = data[p + 2] ?? 0;
        const ci = data[p + 3] ?? 0;
        voxels.push({ x, y, z, colorIndex: ci });
        p += 4;
      }
    } else if (chunkId === 'RGBA') {
      let p = i;
      for (let c = 0; c < 256 && p + 4 <= data.length; c += 1) {
        const r = data[p] ?? 0;
        const g = data[p + 1] ?? 0;
        const b = data[p + 2] ?? 0;
        palette.push(((r << 16) | (g << 8) | b) >>> 0);
        p += 4;
      }
    }

    i += chunkSize;
    i += childSize;
  }

  if (size === null) return null;
  return { size, voxels, palette };
}

export function voxToModelDef(data: Uint8Array, modelId: string): VoxelModelDef {
  const parsed = parseVox(data);
  if (parsed === null) {
    throw new Error('Failed to parse .vox file: invalid format');
  }

  const { size, voxels, palette: rawPalette } = parsed;

  const palette: Record<string, VoxelPaletteEntry> = {};
  const usedIndices = new Set<number>();
  for (const v of voxels) {
    if (v.colorIndex === 0) continue;
    usedIndices.add(v.colorIndex);
  }
  for (const ci of usedIndices) {
    const hex = rawPalette[ci] !== undefined ? rawPalette[ci] : 0x8c8a99;
    palette[String(ci)] = { color: hex, emissive: false };
  }

  const grid: string[][][] = [];
  for (let y = 0; y < size.y; y += 1) {
    const zGrid: string[][] = [];
    for (let z = 0; z < size.z; z += 1) {
      const row: string[] = [];
      for (let x = 0; x < size.x; x += 1) {
        row.push('.');
      }
      zGrid.push(row);
    }
    grid.push(zGrid);
  }

  for (const v of voxels) {
    if (v.colorIndex === 0) continue;
    const zGrid = grid[v.y];
    if (zGrid === undefined) continue;
    const row = zGrid[v.z];
    if (row === undefined) continue;
    if (v.x >= row.length) continue;
    row[v.x] = String(v.colorIndex);
  }

  const layers: string[][] = [];
  for (let y = 0; y < grid.length; y += 1) {
    const zGrid = grid[y];
    if (zGrid === undefined) continue;
    const zRows: string[] = [];
    for (let z = 0; z < zGrid.length; z += 1) {
      const row = zGrid[z];
      if (row === undefined) continue;
      zRows.push(row.join(''));
    }
    layers.push(zRows);
  }

  return {
    id: modelId,
    voxelSize: VOXEL_SIZE,
    palette,
    parts: [
      {
        name: 'body',
        pivot: [0, 0, 0],
        offset: [0, 0, 0],
        layers,
      },
    ],
  };
}
