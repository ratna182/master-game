import * as THREE from 'three';

/**
 * Blob shadow: a projected circle decal under the player.
 * No realtime shadows in MVP.
 */
export class BlobShadow {
  private readonly mesh: THREE.Mesh;
  private visible = true;

  constructor(scene: THREE.Scene) {
    const geometry = new THREE.CircleGeometry(0.9, 16);
    geometry.rotateX(-Math.PI / 2);
    const material = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.position.y = 0.02; // slightly above floor
    this.mesh.visible = this.visible;
    scene.add(this.mesh);
  }

  setPosition(x: number, z: number, scale: number = 1): void {
    this.mesh.position.set(x, 0.02, z);
    this.mesh.scale.set(scale, scale, scale);
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
    this.mesh.visible = visible;
  }

  dispose(): void {
    (this.mesh.geometry as THREE.BufferGeometry).dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
