import * as THREE from 'three';
import type { BiomeConfig } from '../config';
import { PALETTE } from '../config';

/**
 * The endless track: a long ground plane with lane markings.
 * Built once; segments are recycled by shifting Z as the player runs.
 */

export class Track {
  private readonly mesh: THREE.Mesh;
  private readonly laneLines: THREE.Mesh[] = [];

  constructor() {
    // Ground plane
    const geometry = new THREE.PlaneGeometry(12, 2000);
    geometry.rotateX(-Math.PI / 2);
    const material = new THREE.MeshStandardMaterial({
      color: 0x333333,
      roughness: 0.8,
      metalness: 0.2,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.position.set(0, 0, -1000);
    this.mesh.receiveShadow = false;

    // Lane divider lines (between 3 lanes = 2 lines)
    const lineGeo = new THREE.PlaneGeometry(0.2, 2000);
    lineGeo.rotateX(-Math.PI / 2);
    const lineMat = new THREE.MeshBasicMaterial({ color: PALETTE.neonCyan });

    for (let i = 0; i < 2; i++) {
      const line = new THREE.Mesh(lineGeo, lineMat);
      // Lines at x = -1.75 and x = 1.75 (between lanes spaced 3.5 apart)
      const x = (i === 0 ? -1 : 1) * 1.75;
      line.position.set(x, 0.03, -1000);
      this.laneLines.push(line);
    }
  }

  addTo(scene: THREE.Scene): void {
    scene.add(this.mesh);
    for (const line of this.laneLines) {
      scene.add(line);
    }
  }

  /** Shift the track by deltaZ to simulate forward motion (recycle segments). */
  shift(deltaZ: number): void {
    this.mesh.position.z += deltaZ;
    for (const line of this.laneLines) {
      line.position.z += deltaZ;
    }
    // Wrap when we've moved past half the track length
    if (this.mesh.position.z > 0) {
      this.mesh.position.z = -1000;
      for (const line of this.laneLines) {
        line.position.z = -1000;
      }
    }
  }

  setBiomeColor(biome: BiomeConfig): void {
    const color = new THREE.Color(biome.fogColor as string);
    // Slightly lighter than fog for ground
    (this.mesh.material as THREE.MeshStandardMaterial).color.setHex(color.getHex() & 0xffffff);
  }

  dispose(): void {
    (this.mesh.geometry as THREE.BufferGeometry).dispose();
    (this.mesh.material as THREE.Material).dispose();
    for (const line of this.laneLines) {
      (line.geometry as THREE.BufferGeometry).dispose();
      (line.material as THREE.Material).dispose();
    }
  }
}
