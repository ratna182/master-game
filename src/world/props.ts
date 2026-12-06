import * as THREE from 'three';
import { PROP_BLUEPRINTS, getGeometry, getMaterial } from '../config/props';
import { GAME } from '../config';
import { SPAWN_AHEAD_Z, DESPAWN_BEHIND_Z } from '../app/constants';

/** Running instance of a prop in the InstancedMesh pool. */
export interface PropInstance {
  active: boolean;
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  rotation: number; // radians around Y
}

/**
 * One InstancedMesh pool for a single prop kind.
 * Instances are activated/deactivated; matrices updated once per frame.
 */
export class PropGroup {
  readonly kind: string;
  readonly instancedMesh: THREE.InstancedMesh;
  private readonly instances: PropInstance[];
  private readonly dummy = new THREE.Object3D();
  private activeCount = 0;
  private matrixNeedsUpdate = true;

  constructor(kind: string, maxCount: number) {
    const bp = PROP_BLUEPRINTS[kind];
    if (!bp) throw new Error(`PropGroup: unknown kind "${kind}"`);
    this.kind = kind;

    const geometry = getGeometry(kind, bp.buildGeometry);
    const material = getMaterial(kind, bp.buildMaterial);
    this.instancedMesh = new THREE.InstancedMesh(geometry, material, maxCount);
    this.instancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.instancedMesh.visible = false;

    this.instances = [];
    for (let i = 0; i < maxCount; i++) {
      this.instances.push({ active: false, x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1, rotation: 0 });
    }
    this._hideAll();
  }

  /** Activate an instance at the given pose. Returns instance index or -1 if full. */
  spawn(
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    rotation: number
  ): number {
    if (this.activeCount >= this.instances.length) return -1;
    for (let i = 0; i < this.instances.length; i++) {
      const inst = this.instances[i];
      if (!inst.active) {
        inst.active = true;
        inst.x = x;
        inst.y = y;
        inst.z = z;
        inst.sx = sx;
        inst.sy = sy;
        inst.sz = sz;
        inst.rotation = rotation;
        this.activeCount++;
        this.matrixNeedsUpdate = true;
        return i;
      }
    }
    return -1;
  }

  /** Deactivate every instance. */
  clear(): void {
    for (let i = 0; i < this.instances.length; i++) {
      this.instances[i].active = false;
    }
    this.activeCount = 0;
    this.matrixNeedsUpdate = true;
    this._hideAll();
  }

  /** Set visibility of the whole group. */
  setVisible(visible: boolean): void {
    this.instancedMesh.visible = visible;
  }

  /**
   * Shift every active instance by deltaZ; recycle ones behind behindZ to aheadZ.
   * placeFn re-randomizes the recycled instance's side/pose.
   */
  shiftAndRecycle(
    deltaZ: number,
    behindZ: number,
    aheadZ: number,
    placeFn: (inst: PropInstance) => void
  ): void {
    let recycleZ = aheadZ;
    for (let i = 0; i < this.instances.length; i++) {
      const inst = this.instances[i];
      if (!inst.active) continue;
      inst.z += deltaZ;
      if (inst.z < behindZ) {
        inst.z = recycleZ;
        recycleZ += GAME.trackSegmentLength;
        placeFn(inst);
      }
      this.matrixNeedsUpdate = true;
    }
  }

  /** Write InstancedMesh matrices from active instances. */
  updateMatrices(): void {
    if (!this.matrixNeedsUpdate && this.activeCount === 0) return;

    let index = 0;
    for (let i = 0; i < this.instances.length; i++) {
      const inst = this.instances[i];
      if (!inst.active) continue;
      this.dummy.position.set(inst.x, inst.y, inst.z);
      this.dummy.rotation.y = inst.rotation;
      this.dummy.scale.set(inst.sx, inst.sy, inst.sz);
      this.dummy.updateMatrix();
      this.instancedMesh.setMatrixAt(index++, this.dummy.matrix);
    }

    // Hide spare slots
    for (let i = index; i < this.instances.length; i++) {
      this.dummy.position.set(0, -1000, 0);
      this.dummy.updateMatrix();
      this.instancedMesh.setMatrixAt(i, this.dummy.matrix);
    }

    this.instancedMesh.instanceMatrix.needsUpdate = true;
    this.matrixNeedsUpdate = false;
  }

  dispose(): void {
    // geometry/material are cached and shared; disposed by PropManager
  }

  get count(): number {
    return this.activeCount;
  }

  private _hideAll(): void {
    for (let i = 0; i < this.instances.length; i++) {
      this.dummy.position.set(0, -1000, 0);
      this.dummy.updateMatrix();
      this.instancedMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.instancedMesh.instanceMatrix.needsUpdate = true;
  }
}

/**
 * Manages all prop groups for the current biome.
 * Props live only at track sides (outside the lanes) and stream with the track.
 */
export class PropManager {
  private readonly groups: Map<string, PropGroup> = new Map();
  private readonly activeKinds: string[] = [];
  private scene: THREE.Scene | null = null;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  /** Register every prop kind's InstancedMesh with the scene (done once at boot). */
  registerAll(): void {
    for (const kind of Object.keys(PROP_BLUEPRINTS)) {
      const bp = PROP_BLUEPRINTS[kind];
      const group = new PropGroup(kind, bp.maxCount);
      this.groups.set(kind, group);
      if (this.scene) this.scene.add(group.instancedMesh);
    }
  }

  /** Activate only the prop kinds in the given biome's propSet; hide the rest. */
  setActiveKinds(propSet: string[]): void {
    const next = new Set(propSet);
    this.activeKinds.length = 0;
    for (const kind of propSet) {
      const group = this.groups.get(kind);
      if (group) {
        group.setVisible(true);
        this.activeKinds.push(kind);
      }
    }
    for (const [kind, group] of this.groups) {
      if (!next.has(kind)) group.setVisible(false);
    }
  }

  /** Place `count` props of `kind` across the active span, at track sides. */
  seed(kind: string, count: number): void {
    const group = this.groups.get(kind);
    if (!group) return;
    const bp = PROP_BLUEPRINTS[kind];
    const trackHalf = GAME.trackWidth / 2 + bp.halfWidth + 0.5; // outside the track
    const span = SPAWN_AHEAD_Z - DESPAWN_BEHIND_Z;
    const step = span / Math.max(count, 1);
    let z = DESPAWN_BEHIND_Z;
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * trackHalf;
      const y = bp.halfWidth > 1 ? bp.halfWidth : 0.5; // sit on ground roughly
      const sx = 0.8 + Math.random() * 0.4;
      const sy = 0.8 + Math.random() * 0.4;
      const sz = 0.8 + Math.random() * 0.4;
      const rotation = (Math.random() * Math.PI * 2) / 4; // small random yaw
      group.spawn(x, y, z + i * step, sx, sy, sz, rotation);
    }
  }

  /** Seed all active biome kinds with a modest number of props. */
  seedAll(): void {
    const perKind = 6;
    for (const kind of this.activeKinds) {
      this.seed(kind, perKind);
    }
  }

  /** Shift every active prop by deltaZ; recycle behind-player props ahead. */
  shift(deltaZ: number): void {
    for (const kind of this.activeKinds) {
      const group = this.groups.get(kind);
      if (!group) continue;
      const bp = PROP_BLUEPRINTS[kind];
      const trackHalf = GAME.trackWidth / 2 + bp.halfWidth + 0.5;
      group.shiftAndRecycle(deltaZ, DESPAWN_BEHIND_Z, SPAWN_AHEAD_Z, (inst) => {
        const side = Math.random() < 0.5 ? -1 : 1;
        inst.x = side * trackHalf;
        inst.y = bp.halfWidth > 1 ? bp.halfWidth : 0.5;
        inst.sx = 0.8 + Math.random() * 0.4;
        inst.sy = 0.8 + Math.random() * 0.4;
        inst.sz = 0.8 + Math.random() * 0.4;
        inst.rotation = (Math.random() * Math.PI * 2) / 4;
      });
    }
  }

  /** Update InstancedMesh matrices for all active groups. */
  updateMatrices(): void {
    for (const kind of this.activeKinds) {
      const group = this.groups.get(kind);
      if (group) group.updateMatrices();
    }
  }

  /** Clear all instances (used on biome swap before re-seeding). */
  clearAll(): void {
    for (const group of this.groups.values()) group.clear();
  }

  dispose(): void {
    // geometries/materials are cached in config/props; dispose the caches there
    this.groups.clear();
    this.activeKinds.length = 0;
    this.scene = null;
  }
}
