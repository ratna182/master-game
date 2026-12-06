import * as THREE from 'three';
import { Pool } from '../core';

/**
 * Manages an InstancedMesh for repeated props of a single type.
 * Instances are activated/deactivated via a pool; no per-frame allocations.
 * Max instances is fixed at construction to avoid reallocation.
 */

export interface InstanceData {
  id: number;
  active: boolean;
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
}

export class InstancedGroup {
  private readonly mesh: THREE.InstancedMesh;
  private readonly dummy: THREE.Object3D;
  private readonly pool: Pool<InstanceData>;
  private readonly maxCount: number;
  private nextId: number = 0;
  private activeCount: number = 0;
  private matrixNeedsUpdate: boolean = false;

  constructor(
    scene: THREE.Scene,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    maxCount: number
  ) {
    this.maxCount = maxCount;
    this.mesh = new THREE.InstancedMesh(geometry, material, maxCount);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.dummy = new THREE.Object3D();
    scene.add(this.mesh);

    this.pool = new Pool<InstanceData>(
      () => ({ id: 0, active: false, x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1 }),
      (item) => {
        item.active = false;
        item.x = 0;
        item.y = 0;
        item.z = 0;
        item.sx = 1;
        item.sy = 1;
        item.sz = 1;
      },
      maxCount
    );

    // Initialize all instance matrices to off-screen
    for (let i = 0; i < maxCount; i++) {
      this.dummy.position.set(0, -1000, 0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /** Spawn an instance at the given position/scale. Returns instance id or -1 if full. */
  spawn(x: number, y: number, z: number, sx: number, sy: number, sz: number): number {
    if (this.activeCount >= this.maxCount) return -1;
    const item = this.pool.acquire();
    item.id = this.nextId++;
    item.active = true;
    item.x = x;
    item.y = y;
    item.z = z;
    item.sx = sx;
    item.sy = sy;
    item.sz = sz;
    this.activeCount++;
    this.matrixNeedsUpdate = true;
    return item.id;
  }

  /** Deactivate an instance by id. */
  despawn(id: number): void {
    // Linear search is fine because active count is small; could use a map if needed
    this.pool.forEachActive((item) => {
      if (item.id === id) {
        this.pool.release(item);
        this.activeCount--;
        this.matrixNeedsUpdate = true;
      }
    });
  }

  /** Deactivate all instances. */
  clear(): void {
    this.pool.releaseAll();
    this.activeCount = 0;
    this.matrixNeedsUpdate = true;
  }

  /** Set instance color (zero-allocation). */
  setColorAt(index: number, color: THREE.Color): void {
    this.mesh.setColorAt(index, color);
    if (this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  /** Update instance matrices from pool data. Call once per frame before render. */
  updateMatrices(): void {
    if (!this.matrixNeedsUpdate && this.activeCount === 0) return;

    let index = 0;
    this.pool.forEachActive((item) => {
      this.dummy.position.set(item.x, item.y, item.z);
      this.dummy.scale.set(item.sx, item.sy, item.sz);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(index, this.dummy.matrix);
      // Hide inactive instances off-screen (pool already only iterates active)
      index++;
    });

    // Hide remaining slots
    for (let i = index; i < this.maxCount; i++) {
      this.dummy.position.set(0, -1000, 0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }

    this.mesh.instanceMatrix.needsUpdate = true;
    this.matrixNeedsUpdate = false;
  }

  /** Get AABB for an active instance by id (for collision). */
  getInstanceAABB(
    id: number
  ): { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number } | null {
    let result: {
      minX: number;
      maxX: number;
      minZ: number;
      maxZ: number;
      minY: number;
      maxY: number;
    } | null = null;
    this.pool.forEachActive((item) => {
      if (item.id === id) {
        const geometry = this.mesh.geometry as THREE.BufferGeometry;
        const posAttr = geometry.attributes.position;
        let minX = Infinity,
          maxX = -Infinity;
        let minY = Infinity,
          maxY = -Infinity;
        let minZ = Infinity,
          maxZ = -Infinity;
        for (let i = 0; i < posAttr.count; i++) {
          const px = posAttr.getX(i) * item.sx + item.x;
          const py = posAttr.getY(i) * item.sy + item.y;
          const pz = posAttr.getZ(i) * item.sz + item.z;
          if (px < minX) minX = px;
          if (px > maxX) maxX = px;
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;
          if (pz < minZ) minZ = pz;
          if (pz > maxZ) maxZ = pz;
        }
        result = { minX, maxX, minZ, maxZ, minY, maxY };
      }
    });
    return result;
  }

  get count(): number {
    return this.activeCount;
  }

  get threeMesh(): THREE.InstancedMesh {
    return this.mesh;
  }

  dispose(): void {
    this.pool.releaseAll();
    (this.mesh.geometry as THREE.BufferGeometry).dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
