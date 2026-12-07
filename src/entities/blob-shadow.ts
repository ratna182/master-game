import * as THREE from 'three';
import { BLOB_SHADOW } from '../config/player';
import { PLAYER_VOXEL_SIZE } from '../config/player';

export class BlobShadow {
  private mesh: THREE.Mesh;
  private material: THREE.MeshBasicMaterial;

  constructor() {
    const radius = BLOB_SHADOW.radiusVoxels * PLAYER_VOXEL_SIZE;
    const geometry = new THREE.CircleGeometry(radius, 24);
    geometry.rotateX(-Math.PI / 2);

    this.material = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: BLOB_SHADOW.opacity,
      depthWrite: false,
    });

    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.name = 'blob-shadow';
    this.mesh.renderOrder = -1;
  }

  get object(): THREE.Mesh {
    return this.mesh;
  }

  // heightVoxels: how high the runner is above the ground.
  update(heightVoxels: number): void {
    const clamped = Math.max(0, Math.min(BLOB_SHADOW.maxJumpHeightVoxels, heightVoxels));
    const k = clamped / BLOB_SHADOW.maxJumpHeightVoxels;
    const scale = BLOB_SHADOW.maxScale - k * (BLOB_SHADOW.maxScale - BLOB_SHADOW.minScale);
    this.mesh.scale.set(scale, 1, scale);
    this.material.opacity = BLOB_SHADOW.opacity * (1 - k * 0.6);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
