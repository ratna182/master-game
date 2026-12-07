import * as THREE from 'three';
import { VoxelModelDef } from './model';
import { meshModel, MeshedPart } from './mesher';
import { VOXEL_SIZE } from './factory';

interface InstancedModelOptions {
  count: number;
  color?: number;
}

function appendPart(
  buf: {
    pos: number[];
    nor: number[];
    col: number[];
    idx: number[];
    offset: number;
  },
  geom: THREE.BufferGeometry
): number {
  const pos = geom.attributes['position'];
  const nor = geom.attributes['normal'];
  const col = geom.attributes['color'];
  const idx = geom.index;
  if (pos === undefined || nor === undefined || col === undefined) {
    return buf.offset;
  }
  for (let i = 0; i < pos.count; i += 1) {
    buf.pos.push(pos.getX(i), pos.getY(i), pos.getZ(i));
  }
  for (let i = 0; i < nor.count; i += 1) {
    buf.nor.push(nor.getX(i), nor.getY(i), nor.getZ(i));
  }
  for (let i = 0; i < col.count; i += 1) {
    buf.col.push(col.getX(i), col.getY(i), col.getZ(i));
  }
  if (idx !== null) {
    for (let i = 0; i < idx.count; i += 1) {
      buf.idx.push(idx.getX(i) + buf.offset);
    }
  }
  return buf.offset + pos.count;
}

function mergeParts(parts: MeshedPart[]): THREE.BufferGeometry {
  const buf = {
    pos: [] as number[],
    nor: [] as number[],
    col: [] as number[],
    idx: [] as number[],
    offset: 0,
  };
  for (const part of parts) {
    buf.offset = appendPart(buf, part.geometry);
    if (part.emissiveGeometry !== null) {
      buf.offset = appendPart(buf, part.emissiveGeometry);
    }
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(buf.nor, 3));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 3));
  merged.setIndex(buf.idx);
  merged.computeBoundingBox();
  return merged;
}

export class VoxelInstancedMesh {
  private mesh: THREE.InstancedMesh;
  private dummy: THREE.Object3D;
  private colorAttribute: THREE.InstancedBufferAttribute | null = null;
  private count: number;

  constructor(model: VoxelModelDef, options: InstancedModelOptions) {
    this.count = options.count;
    this.dummy = new THREE.Object3D();

    const meshedParts = meshModel(model);
    const merged = mergeParts(meshedParts);

    const material = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
    this.mesh = new THREE.InstancedMesh(merged, material, this.count);
    this.mesh.scale.set(VOXEL_SIZE, VOXEL_SIZE, VOXEL_SIZE);
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;

    if (options.color !== undefined) {
      this.setAllColors(options.color);
    }
  }

  private setAllColors(hex: number): void {
    const r = ((hex >> 16) & 255) / 255;
    const g = ((hex >> 8) & 255) / 255;
    const b = (hex & 255) / 255;
    const colors = new Float32Array(this.count * 3);
    for (let i = 0; i < this.count; i += 1) {
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
    }
    this.colorAttribute = new THREE.InstancedBufferAttribute(colors, 3);
    this.mesh.geometry.setAttribute('instanceColor', this.colorAttribute);
  }

  setInstanceColor(index: number, hex: number): void {
    if (this.colorAttribute === null) return;
    const r = ((hex >> 16) & 255) / 255;
    const g = ((hex >> 8) & 255) / 255;
    const b = (hex & 255) / 255;
    this.colorAttribute.setXYZ(index, r, g, b);
    this.colorAttribute.needsUpdate = true;
  }

  setInstanceTransform(
    index: number,
    x: number,
    y: number,
    z: number,
    sx = 1,
    sy = 1,
    sz = 1
  ): void {
    this.dummy.position.set(x, y, z);
    this.dummy.scale.set(sx, sy, sz);
    this.dummy.updateMatrix();
    this.mesh.setMatrixAt(index, this.dummy.matrix);
  }

  setInstanceMatrix(index: number, matrix: THREE.Matrix4): void {
    this.mesh.setMatrixAt(index, matrix);
  }

  markMatricesNeedsUpdate(): void {
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  get instancedMesh(): THREE.InstancedMesh {
    return this.mesh;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    if (this.colorAttribute !== null) {
      this.colorAttribute.dispose();
    }
    const mat = this.mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => m.dispose());
    } else {
      mat.dispose();
    }
  }
}
