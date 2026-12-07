import { describe, it, expect } from 'vitest';
import { parseVoxelModel, VoxelModelDef } from './model';
import { meshModel } from './mesher';

const PALETTE: Record<string, { color: number; emissive?: boolean }> = {
  a: { color: 0xff0000 },
  b: { color: 0x00ff00, emissive: true },
};

const MODEL: VoxelModelDef = {
  id: 'test',
  voxelSize: 0.125,
  palette: PALETTE,
  parts: [
    {
      name: 'single',
      pivot: [0, 0, 0],
      offset: [0, 0, 0],
      layers: [['a']],
    },
  ],
};

describe('parseVoxelModel', () => {
  it('parses a valid single-voxel model', () => {
    const text = `
id: test
voxelSize: 0.125
palette:
  a #FF0000
part single pivot 0 0 0 offset 0 0 0
layer
a
`;
    const model = parseVoxelModel(text);
    expect(model.id).toBe('test');
    expect(model.voxelSize).toBe(0.125);
    expect(model.parts.length).toBe(1);
    const part = model.parts[0];
    expect(part?.name).toBe('single');
    expect(part?.layers.length).toBe(1);
    expect(part?.layers[0]?.[0]?.[0]).toBe('a');
  });

  it('rejects undefined palette char', () => {
    const text = `
id: test
voxelSize: 0.125
palette:
  a #FF0000
part single pivot 0 0 0 offset 0 0 0
layer
z
`;
    expect(() => parseVoxelModel(text)).toThrow(/Undefined palette char/);
  });

  it('rejects inconsistent row width', () => {
    const text = `
id: test
voxelSize: 0.125
palette:
  a #FF0000
part single pivot 0 0 0 offset 0 0 0
layer
aa
a
`;
    expect(() => parseVoxelModel(text)).toThrow(/Inconsistent layer row width/);
  });
});

describe('meshModel', () => {
  it('single voxel produces 12 triangles', () => {
    const parts = meshModel(MODEL);
    expect(parts.length).toBe(1);
    expect(parts[0]?.triangleCount).toBe(12);
  });

  it('two adjacent voxels remove hidden faces', () => {
    const model: VoxelModelDef = {
      id: 'two',
      voxelSize: 0.125,
      palette: PALETTE,
      parts: [
        {
          name: 'pair',
          pivot: [0, 0, 0],
          offset: [0, 0, 0],
          layers: [['aa']],
        },
      ],
    };
    const parts = meshModel(model);
    // 2 voxels = 12 faces; shared face culled from both sides: 10 faces = 20 triangles
    expect(parts[0]?.triangleCount).toBe(20);
  });

  it('bounds are correct for single voxel', () => {
    const parts = meshModel(MODEL);
    const b = parts[0]?.bounds;
    expect(b?.min.x).toBe(0);
    expect(b?.min.y).toBe(0);
    expect(b?.min.z).toBe(0);
    expect(b?.max.x).toBe(1);
    expect(b?.max.y).toBe(1);
    expect(b?.max.z).toBe(1);
  });

  it('emissive voxel creates separate emissive geometry', () => {
    const model: VoxelModelDef = {
      id: 'emit',
      voxelSize: 0.125,
      palette: PALETTE,
      parts: [
        {
          name: 'emit',
          pivot: [0, 0, 0],
          offset: [0, 0, 0],
          layers: [['b']],
        },
      ],
    };
    const parts = meshModel(model);
    const eg = parts[0]?.emissiveGeometry;
    expect(eg).not.toBeNull();
    expect(eg?.attributes['position']?.count).toBeGreaterThan(0);
  });

  it('isolated voxel has no ambient occlusion', () => {
    // A lone voxel has no neighbours, so every corner AO is 1 (full brightness).
    const parts = meshModel(MODEL);
    const col = parts[0]?.geometry.attributes['color'];
    expect(col).toBeDefined();
    if (col === undefined) return;
    for (let i = 0; i < col.count; i += 1) {
      expect(col.getX(i)).toBeCloseTo(1, 5);
      expect(col.getY(i)).toBeCloseTo(0, 5);
      expect(col.getZ(i)).toBeCloseTo(0, 5);
    }
  });

  it('concave corner produces darker AO than an exposed corner', () => {
    // Step shape: voxel (0,1,0) sits above (0,0,0). The top face of (1,0,0)
    // is exposed, but its corner towards (0,1,0) is diagonally occluded.
    const model: VoxelModelDef = {
      id: 'step',
      voxelSize: 0.125,
      palette: PALETTE,
      parts: [
        {
          name: 'step',
          pivot: [0, 0, 0],
          offset: [0, 0, 0],
          layers: [['aa'], ['a.']],
        },
      ],
    };
    const parts = meshModel(model);
    const col = parts[0]?.geometry.attributes['color'];
    expect(col).toBeDefined();
    if (col === undefined) return;
    let minR = Infinity;
    for (let i = 0; i < col.count; i += 1) {
      minR = Math.min(minR, col.getX(i));
    }
    // Red base is 1.0; occluded corners are darkened below it.
    expect(minR).toBeLessThan(1);
    expect(minR).toBeGreaterThan(0);
  });
});
