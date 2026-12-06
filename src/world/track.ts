import * as THREE from 'three';
import type { BiomeConfig } from '../config';
import { GAME, PALETTE } from '../config';
import { SPAWN_AHEAD_Z, DESPAWN_BEHIND_Z, LANE_SPACING } from '../app/constants';

/**
 * A single track segment: a ground plane slab of fixed length.
 * Segments are pooled and recycled (world-shift / floating origin) so the
 * player never travels far from the origin, avoiding float drift.
 */
export interface TrackSegment {
  readonly mesh: THREE.Mesh;
  z: number; // start Z of the segment (world-space, relative to player at Z=0)
  readonly length: number;
  active: boolean;
}

/**
 * Endless track built from pooled, fixed-length segments.
 * - Ground: one PlaneGeometry + one shared MeshStandardMaterial (flat shading).
 * - Lane markers & neon edge strips: shared InstancedMesh across all segments.
 * - shift() moves every segment by deltaZ; segments that pass behind the player
 *   are recycled to the front, keeping a constant active count (zero allocation).
 */
export class Track {
  private readonly segmentLength: number;
  private readonly segmentWidth: number;
  private readonly poolSize: number;

  private readonly segmentGeometry: THREE.PlaneGeometry;
  private readonly segmentMaterial: THREE.MeshStandardMaterial;
  private readonly segments: TrackSegment[] = [];
  private readonly activeSegments: TrackSegment[] = [];

  // Shared InstancedMesh for lane markers (between lanes) and edge strips (track sides)
  private readonly laneMarkers: THREE.InstancedMesh;
  private readonly edgeStrips: THREE.InstancedMesh;
  private readonly laneDummy = new THREE.Object3D();
  private readonly edgeDummy = new THREE.Object3D();
  private readonly laneMarkerCount: number;
  private readonly edgeStripCount: number;

  constructor() {
    this.segmentLength = GAME.trackSegmentLength;
    this.segmentWidth = GAME.trackWidth;
    // Cover the active span (DESPAWN_BEHIND_Z .. SPAWN_AHEAD_Z) plus a small buffer.
    this.poolSize = Math.ceil((SPAWN_AHEAD_Z - DESPAWN_BEHIND_Z) / this.segmentLength) + 4;

    // Shared segment geometry / material (flat shading)
    this.segmentGeometry = new THREE.PlaneGeometry(this.segmentWidth, this.segmentLength);
    this.segmentGeometry.rotateX(-Math.PI / 2);
    this.segmentMaterial = new THREE.MeshStandardMaterial({
      color: 0x333333,
      roughness: 0.8,
      metalness: 0.2,
      flatShading: true,
    });

    // Build the segment pool (all inactive, off-screen initially)
    for (let i = 0; i < this.poolSize; i++) {
      const mesh = new THREE.Mesh(this.segmentGeometry, this.segmentMaterial);
      mesh.receiveShadow = false;
      mesh.position.set(0, 0, -10000);
      this.segments.push({
        mesh,
        z: 0,
        length: this.segmentLength,
        active: false,
      });
    }

    // Lane markers: 2 divider lines per segment (between the 3 lanes)
    this.laneMarkerCount = 2 * this.poolSize;
    const laneMarkerGeo = new THREE.PlaneGeometry(0.2, this.segmentLength);
    laneMarkerGeo.rotateX(-Math.PI / 2);
    this.laneMarkers = new THREE.InstancedMesh(
      laneMarkerGeo,
      new THREE.MeshBasicMaterial({ color: PALETTE.neonCyan }),
      this.laneMarkerCount
    );
    this.laneMarkers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    // Edge strips: 2 neon strips per segment (at track sides)
    this.edgeStripCount = 2 * this.poolSize;
    const edgeStripGeo = new THREE.PlaneGeometry(0.3, this.segmentLength);
    edgeStripGeo.rotateX(-Math.PI / 2);
    this.edgeStrips = new THREE.InstancedMesh(
      edgeStripGeo,
      new THREE.MeshBasicMaterial({ color: PALETTE.neonMagenta }),
      this.edgeStripCount
    );
    this.edgeStrips.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this._placeInitialSegments();
    this._hideAllInstances();
  }

  /** Add every segment mesh and the InstancedMeshes to the scene. */
  addTo(scene: THREE.Scene): void {
    for (const seg of this.segments) {
      scene.add(seg.mesh);
    }
    scene.add(this.laneMarkers);
    scene.add(this.edgeStrips);
  }

  /**
   * Shift every active segment by deltaZ (negative = world moves toward player).
   * Segments whose far end passes DESPAWN_BEHIND_Z are recycled just ahead of
   * the furthest active segment, keeping the track endless.
   */
  shift(deltaZ: number): void {
    let furthestEnd = -Infinity;

    for (let i = 0; i < this.activeSegments.length; i++) {
      const seg = this.activeSegments[i];
      seg.z += deltaZ;
      seg.mesh.position.z += deltaZ;
      const end = seg.z + seg.length;
      if (end > furthestEnd) furthestEnd = end;

      // Recycle segments that have passed behind the player
      if (end < DESPAWN_BEHIND_Z) {
        this._recycleSegment(seg, furthestEnd);
        // After recycle, seg.z is now ahead; recompute furthestEnd
        furthestEnd = seg.z + seg.length;
      }
    }

    this._updateInstanceMatrices();
  }

  /** Recolor the ground for the current biome. */
  setBiomeColor(biome: BiomeConfig): void {
    const color = new THREE.Color(biome.fogColor as string);
    this.segmentMaterial.color.setHex(color.getHex() & 0xffffff);
  }

  /** Update InstancedMesh matrices from segment positions (call once per frame). */
  updateMatrices(): void {
    this._updateInstanceMatrices();
    this.laneMarkers.instanceMatrix.needsUpdate = true;
    this.edgeStrips.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.segmentGeometry.dispose();
    this.segmentMaterial.dispose();
    (this.laneMarkers.geometry as THREE.BufferGeometry).dispose();
    (this.laneMarkers.material as THREE.Material).dispose();
    (this.edgeStrips.geometry as THREE.BufferGeometry).dispose();
    (this.edgeStrips.material as THREE.Material).dispose();
  }

  /* ---------- private ---------- */

  /** Place all pool segments contiguously across the active span and mark active. */
  private _placeInitialSegments(): void {
    let cursor = DESPAWN_BEHIND_Z;
    for (let i = 0; i < this.poolSize; i++) {
      const seg = this.segments[i];
      seg.z = cursor;
      seg.active = true;
      seg.mesh.position.set(0, 0, cursor);
      this.activeSegments.push(seg);
      cursor += this.segmentLength;
    }
  }

  /** Recycle a segment that passed behind the player to just after furthestEnd. */
  private _recycleSegment(seg: TrackSegment, furthestEnd: number): void {
    seg.z = furthestEnd;
    seg.mesh.position.set(0, 0, furthestEnd);
  }

  /** Hide all InstancedMesh instances off-screen. */
  private _hideAllInstances(): void {
    for (let i = 0; i < this.laneMarkerCount; i++) {
      this.laneDummy.position.set(0, -1000, 0);
      this.laneDummy.updateMatrix();
      this.laneMarkers.setMatrixAt(i, this.laneDummy.matrix);
    }
    for (let i = 0; i < this.edgeStripCount; i++) {
      this.edgeDummy.position.set(0, -1000, 0);
      this.edgeDummy.updateMatrix();
      this.edgeStrips.setMatrixAt(i, this.edgeDummy.matrix);
    }
    this.laneMarkers.instanceMatrix.needsUpdate = true;
    this.edgeStrips.instanceMatrix.needsUpdate = true;
  }

  /** Write InstancedMesh matrices for all active segments. */
  private _updateInstanceMatrices(): void {
    let laneIdx = 0;
    let edgeIdx = 0;
    const halfLen = this.segmentLength / 2;
    const laneX = LANE_SPACING / 2; // |x| = 1.75 (divider between lanes)
    const edgeX = this.segmentWidth / 2; // |x| = 5 (track edge)
    const y = 0.03; // slightly above ground

    for (let i = 0; i < this.activeSegments.length; i++) {
      const seg = this.activeSegments[i];
      const cz = seg.z + halfLen;

      // Lane markers at +/- laneX
      this.laneDummy.position.set(-laneX, y, cz);
      this.laneDummy.updateMatrix();
      this.laneMarkers.setMatrixAt(laneIdx++, this.laneDummy.matrix);

      this.laneDummy.position.set(laneX, y, cz);
      this.laneDummy.updateMatrix();
      this.laneMarkers.setMatrixAt(laneIdx++, this.laneDummy.matrix);

      // Edge strips at +/- edgeX
      this.edgeDummy.position.set(-edgeX, y, cz);
      this.edgeDummy.updateMatrix();
      this.edgeStrips.setMatrixAt(edgeIdx++, this.edgeDummy.matrix);

      this.edgeDummy.position.set(edgeX, y, cz);
      this.edgeDummy.updateMatrix();
      this.edgeStrips.setMatrixAt(edgeIdx++, this.edgeDummy.matrix);
    }

    // Hide any spare instances beyond active count
    for (let i = laneIdx; i < this.laneMarkerCount; i++) {
      this.laneDummy.position.set(0, -1000, 0);
      this.laneDummy.updateMatrix();
      this.laneMarkers.setMatrixAt(i, this.laneDummy.matrix);
    }
    for (let i = edgeIdx; i < this.edgeStripCount; i++) {
      this.edgeDummy.position.set(0, -1000, 0);
      this.edgeDummy.updateMatrix();
      this.edgeStrips.setMatrixAt(i, this.edgeDummy.matrix);
    }
  }
}
