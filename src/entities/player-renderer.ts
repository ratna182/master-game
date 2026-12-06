import * as THREE from 'three';
import type { PlayerState } from './player';
import { GAME, PALETTE } from '../config';

/**
 * Builds and animates the player's low-poly mesh from Three.js primitives.
 * Owns the scene graph; Player owns the state machine.
 * Zero allocations in applyPose/reset.
 */
export class PlayerRenderer {
  readonly root: THREE.Group;

  // Limb meshes
  readonly body: THREE.Mesh;
  readonly head: THREE.Mesh;
  readonly ponytail: THREE.Mesh;
  readonly leftArm: THREE.Mesh;
  readonly rightArm: THREE.Mesh;
  readonly leftLeg: THREE.Mesh;
  readonly rightLeg: THREE.Mesh;
  readonly jacketAccent: THREE.Mesh;

  private readonly scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    scene.add(this.root);

    // ---------- body (cropped purple hoodie) ----------
    this.body = this._mesh(
      new THREE.BoxGeometry(0.86, 1.0, 0.52),
      new THREE.MeshStandardMaterial({ color: 0x6a1b9a, roughness: 0.6 }),
      0,
      0.05,
      0
    );
    this.root.add(this.body);

    // ---------- head ----------
    this.head = this._mesh(
      new THREE.BoxGeometry(0.56, 0.56, 0.56),
      new THREE.MeshStandardMaterial({ color: 0xe0ac69, roughness: 0.7 }),
      0,
      0.68,
      0
    );
    this.body.add(this.head);

    // ---------- ponytail ----------
    this.ponytail = this._mesh(
      new THREE.ConeGeometry(0.17, 0.72, 8),
      new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.7 }),
      -0.1,
      0.06,
      0.34
    );
    this.ponytail.rotation.x = -0.5;
    this.head.add(this.ponytail);

    // ---------- jacket accent (neon magenta waist/hood trim) ----------
    this.jacketAccent = this._mesh(
      new THREE.BoxGeometry(0.9, 0.14, 0.56),
      new THREE.MeshStandardMaterial({
        color: 0xff4081,
        emissive: 0xff4081,
        emissiveIntensity: 1.1,
      }),
      0,
      -0.42,
      0
    );
    this.body.add(this.jacketAccent);

    // ---------- arms ----------
    const armMat = new THREE.MeshStandardMaterial({ color: 0x7b1fa2, roughness: 0.6 });
    this.leftArm = this._mesh(new THREE.BoxGeometry(0.2, 0.68, 0.2), armMat, -0.54, 0.16, 0);
    this.leftArm.rotation.z = 0.2;
    this.body.add(this.leftArm);

    this.rightArm = this._mesh(new THREE.BoxGeometry(0.2, 0.68, 0.2), armMat, 0.54, 0.16, 0);
    this.rightArm.rotation.z = -0.2;
    this.body.add(this.rightArm);

    // ---------- legs (dark leggings + neon sneaker soles) ----------
    const legMat = new THREE.MeshStandardMaterial({ color: 0x1e1e2e, roughness: 0.7 });
    const soleMat = new THREE.MeshStandardMaterial({
      color: PALETTE.neonCyan,
      emissive: PALETTE.neonCyan,
      emissiveIntensity: 1.0,
    });
    this.leftLeg = this._mesh(new THREE.BoxGeometry(0.24, 0.88, 0.24), legMat, -0.2, -0.65, 0);
    this.leftLeg.add(this._mesh(new THREE.BoxGeometry(0.26, 0.1, 0.3), soleMat, 0, -0.44, 0.02));
    this.body.add(this.leftLeg);

    this.rightLeg = this._mesh(new THREE.BoxGeometry(0.24, 0.88, 0.24), legMat, 0.2, -0.65, 0);
    this.rightLeg.add(this._mesh(new THREE.BoxGeometry(0.26, 0.1, 0.3), soleMat, 0, -0.44, 0.02));
    this.body.add(this.rightLeg);
  }

  private _mesh(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    return mesh;
  }

  /** Reset all limbs to the neutral standing pose. Zero allocations. */
  reset(): void {
    this.body.rotation.set(0, 0, 0);
    this.body.position.set(0, 0, 0);
    this.head.rotation.set(0, 0, 0);
    this.head.position.set(0, 0.65, 0);
    this.ponytail.rotation.set(-0.5, 0, 0);
    this.ponytail.position.set(-0.12, 0.05, 0.34);
    this.jacketAccent.rotation.set(0, 0, 0);
    this.jacketAccent.position.set(0, 0.05, 0.31);
    this.leftArm.rotation.set(0, 0, 0.2);
    this.leftArm.position.set(-0.58, 0.2, 0);
    this.rightArm.rotation.set(0, 0, -0.2);
    this.rightArm.position.set(0.58, 0.2, 0);
    this.leftLeg.rotation.set(0, 0, 0);
    this.leftLeg.position.set(-0.22, -0.65, 0);
    this.rightLeg.rotation.set(0, 0, 0);
    this.rightLeg.position.set(0.22, -0.65, 0);
  }

  /**
   * Apply the procedural pose for the current state.
   * Called each fixed tick; zero allocations.
   */
  applyPose(state: PlayerState, animTime: number): void {
    // Reset limb transforms each frame (no accumulation)
    this.body.rotation.set(0, 0, 0);
    this.body.position.set(0, 0, 0);
    this.leftArm.rotation.set(0, 0, 0);
    this.rightArm.rotation.set(0, 0, 0);
    this.leftLeg.rotation.set(0, 0, 0);
    this.rightLeg.rotation.set(0, 0, 0);
    this.leftLeg.position.set(-0.22, -0.65, 0);
    this.rightLeg.position.set(0.22, -0.65, 0);

    const t = animTime;
    const runFreq = GAME.playerRunFrequency;
    const s = Math.sin(t * runFreq);

    if (state === 'running') {
      // Body bob
      this.body.position.y = s * GAME.playerRunAmp;
      // Arm swing (opposite arms)
      this.leftArm.rotation.z = s * GAME.playerArmSwing;
      this.rightArm.rotation.z = -s * GAME.playerArmSwing;
      // Leg swing (opposite legs, slight forward/back kick)
      this.leftLeg.rotation.x = -s * GAME.playerLegSwing;
      this.rightLeg.rotation.x = s * GAME.playerLegSwing;
      this.leftLeg.position.z = s * 0.15;
      this.rightLeg.position.z = -s * 0.15;
    } else if (state === 'jumping') {
      // Arms up, legs together
      this.leftArm.rotation.z = -0.45;
      this.rightArm.rotation.z = -0.45;
      this.leftLeg.rotation.x = 0.25;
      this.rightLeg.rotation.x = 0.25;
    } else if (state === 'sliding') {
      // Lean forward, legs forward
      this.body.rotation.x = 0.5;
      this.leftLeg.rotation.x = 0.95;
      this.rightLeg.rotation.x = 0.95;
      this.leftLeg.position.z = 0.3;
      this.rightLeg.position.z = 0.3;
    } else {
      // dead: slump forward
      this.body.rotation.x = -0.3;
      this.leftLeg.rotation.x = 0.6;
      this.rightLeg.rotation.x = 0.6;
    }
  }

  dispose(): void {
    for (const mesh of [
      this.body,
      this.head,
      this.ponytail,
      this.jacketAccent,
      this.leftArm,
      this.rightArm,
      this.leftLeg,
      this.rightLeg,
    ]) {
      (mesh.geometry as THREE.BufferGeometry).dispose();
      (mesh.material as THREE.Material).dispose();
    }
    this.scene.remove(this.root);
  }
}
