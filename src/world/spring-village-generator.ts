import * as THREE from 'three';
import { VoxelModelDef } from '../voxel/model';
import { VOXEL_SIZE, LANE_WIDTH_VOXELS } from '../config/voxel';
import { SPRING_CAUSEWAY_SEGMENT, SPRING_BRIDGE_SEGMENT, getSegmentModel, SegmentPool, type SegmentPoolEntry } from './spring-village-segments';
import { paletteForBiome } from '../config/palette';
import { PLAYER_VOXEL_SIZE } from '../config/player';

const SEGMENT_LENGTH = 30; // units per segment
const POOL_INITIAL = 15;

/**
 * Biome-specific configuration for Spring Village prop placement.
 */
export interface SpringVillageConfig {
  /** How far back from the path edge to place cottages (in voxels) */
  cottageOffset: number;
  /** How far back from the path edge to place trees (in voxels) */
  treeOffset: number;
  /** How far back from the path edge to place grass tufts/reeds (in voxels) */
  grassOffset: number;
  /** Frequency of fence posts along the edge (per segment) */
  fenceDensity: number;
  /** Offset from path edge to fence posts (in voxels) */
  fenceOffset: number;
  /** Whether to include bunting flags between cottages */
  includeBunting: boolean;
  /** Density of flowers along the path edges */
  flowerDensity: number;
}

/**
 * Default Spring Village configuration.
 */
export const SPRING_VILLAGE_CONFIG: SpringVillageConfig = {
  cottageOffset: 8,
  treeOffset: 12,
  grassOffset: 4,
  fenceOffset: 0,
  fenceDensity: 0.8,
  includeBunting: true,
  flowerDensity: 0.6,
};

/**
 * Spring Village biome generator.
 * Creates the 3-lane cobblestone causeway with pooled segments and
 * procedural generators (cottages, trees, grass, flowers, fences, bunting, chickens, fireflies).
 */
export class SpringVillageGenerator {
  private pool: SegmentPool;
  private config: SpringVillageConfig;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;

  private lastPlayerZ = 0; // track player Z position for segment generation

  constructor(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    configOverride?: Partial<SpringVillageConfig>
  ) {
    this.scene = scene;
    this.camera = camera;
    this.config = { ...SPRING_VILLAGE_CONFIG, ...configOverride };
    this.pool = new SegmentPool(POOL_INITIAL);
    this.lastPlayerZ = 0;
  }

  /**
   * Set the player's current Z position. Segments will be generated ahead of the player.
   */
  setPlayerZ(zPosition: number): void {
    this.lastPlayerZ = zPosition;
  }

  /**
   * Get the current segment from the pool front, positioned ahead of the player.
   */
  getCurrentSegment(): SegmentPoolEntry | null {
    // Position segments ahead of the player (10 segments ahead)
    const aheadOffset = 10 * SEGMENT_LENGTH;
    const adjustedPosition = this.lastPlayerZ + aheadOffset;

    // Get the front segment and move it to the back with updated position
    if (this.pool.getCurrentPool().length === 0) {
      return null;
    }

    const front = this.pool.getCurrentPool()[0]!;
    front.position = adjustedPosition - (this.pool.getCurrentPool().length * SEGMENT_LENGTH) + SEGMENT_LENGTH;
    // Move to back of pool
    this.pool.getCurrentPool().push(this.pool.getCurrentPool().shift()!);
    return front;
  }

  /**
   * Add a cottage entity at the given position.
   * Cottages are placed back from the path edge so lanes stay readable.
   */
  private addCottage(
    position: THREE.Vector3,
    offsetFromPath: number,
    direction: 'left' | 'right'
  ): void {
    const cottagePos = position.clone();

    // Determine lateral offset based on direction and config
    const lateralOffset = (direction === 'left')
      ? -(LANE_WIDTH_VOXELS / 2 + this.config.cottageOffset)
      : (LANE_WIDTH_VOXELS / 2 + this.config.cottageOffset);

    cottagePos.x += lateralOffset;
    cottagePos.z -= 5; // slightly back from path center

    // Create a simple cottage group using basic shapes
    const cottageGroup = new THREE.Group();
    cottageGroup.name = 'cottage';

    // Base block (4x4x6 voxels) - dirt color
    const baseMat = new THREE.MeshLambertMaterial({ color: 0x8A5A3C });
    const baseGeom = new THREE.BoxGeometry(4 * VOXEL_SIZE, 6 * VOXEL_SIZE, 4 * VOXEL_SIZE);
    const base = new THREE.Mesh(baseGeom, baseMat);
    base.position.set(cottagePos.x, 3 * VOXEL_SIZE, cottagePos.z);
    cottageGroup.add(base);

    // Roof (A-frame shape) - roof color
    const roofMat = new THREE.MeshLambertMaterial({ color: 0x5B7FA6 });
    const roofGeom = new THREE.BoxGeometry(5 * VOXEL_SIZE, 4 * VOXEL_SIZE, 5 * VOXEL_SIZE);
    const roof = new THREE.Mesh(roofGeom, roofMat);
    roof.position.set(cottagePos.x, 5 * VOXEL_SIZE, cottagePos.z);
    cottageGroup.add(roof);

    // Chimney smoke - emissive
    const smokeMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
    const smokeGeom = new THREE.BoxGeometry(1 * VOXEL_SIZE, 2 * VOXEL_SIZE, 1 * VOXEL_SIZE);
    const smoke = new THREE.Mesh(smokeGeom, smokeMat);
    smoke.position.set(cottagePos.x + 2 * VOXEL_SIZE, 5 * VOXEL_SIZE, cottagePos.z);
    cottageGroup.add(smoke);

    this.scene.add(cottageGroup);
  }

  /**
   * Add a tree entity at the given position.
   */
  private addTree(
    position: THREE.Vector3,
    offsetFromPath: number,
    direction: 'left' | 'right'
  ): void {
    const treePos = position.clone();

    const lateralOffset = (direction === 'left')
      ? -(LANE_WIDTH_VOXELS / 2 + this.config.treeOffset)
      : (LANE_WIDTH_VOXELS / 2 + this.config.treeOffset);

    treePos.x += lateralOffset;
    treePos.z -= 8;

    // Trunk
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
    const trunkGeom = new THREE.BoxGeometry(1 * VOXEL_SIZE, 8 * VOXEL_SIZE, 1 * VOXEL_SIZE);
    const trunk = new THREE.Mesh(trunkGeom, trunkMat);
    trunk.position.set(treePos.x, 4 * VOXEL_SIZE, treePos.z);
    this.scene.add(trunk);

    // Stepped cones for foliage - dark green
    const foliageMat = new THREE.MeshLambertMaterial({ color: 0x228B22 });
    for (let i = 0; i < 3; i++) {
      const size = 3 - i;
      const coneGeom = new THREE.ConeGeometry(size * VOXEL_SIZE, 2 * VOXEL_SIZE, 8);
      const foliage = new THREE.Mesh(coneGeom, foliageMat);
      foliage.position.set(treePos.x, 4.5 * VOXEL_SIZE + i * 2.5 * VOXEL_SIZE, treePos.z);
      foliage.rotation.z = Math.random() * Math.PI * 2;
      this.scene.add(foliage);
    }
  }

  /**
   * Add grass tufts/reeds at the given position.
   */
  private addGrass(
    position: THREE.Vector3,
    offsetFromPath: number,
    direction: 'left' | 'right'
  ): void {
    const grassPos = position.clone();

    const lateralOffset = (direction === 'left')
      ? -(LANE_WIDTH_VOXELS / 2 + this.config.grassOffset)
      : (LANE_WIDTH_VOXELS / 2 + this.config.grassOffset);

    grassPos.x += lateralOffset;
    grassPos.z -= 2;

    // Tall grass tufts / reeds - green
    const grassMat = new THREE.MeshLambertMaterial({ color: 0x32CD32 });

    for (let i = 0; i < 3; i++) {
      const height = 2 + Math.random() * 2;
      const tuftGeom = new THREE.CylinderGeometry(0.5 * VOXEL_SIZE, 0.8 * VOXEL_SIZE, height * VOXEL_SIZE, 8);
      const tuft = new THREE.Mesh(tuftGeom, grassMat);
      tuft.position.set(
        grassPos.x + Math.random() * 2 * VOXEL_SIZE,
        height * VOXEL_SIZE / 2,
        grassPos.z
      );
      tuft.rotation.x = Math.PI / 2;
      tuft.rotation.z = Math.random() * Math.PI;
      this.scene.add(tuft);
    }
  }

  /**
   * Add flowers along the path edges.
   */
  private addFlowers(
    position: THREE.Vector3,
    offsetFromPath: number,
    direction: 'left' | 'right'
  ): void {
    const flowerPos = position.clone();

    const lateralOffset = (direction === 'left')
      ? -(LANE_WIDTH_VOXELS / 2 + 2)
      : (LANE_WIDTH_VOXELS / 2 + 2);

    flowerPos.x += lateralOffset;
    flowerPos.z -= 1;

    // White/yellow flowers
    const flowerMat = new THREE.MeshLambertMaterial({ color: 0xFFFF00 });

    if (Math.random() < this.config.flowerDensity) {
      // Simple flower: center + petals
      const centerGeom = new THREE.SphereGeometry(0.3 * VOXEL_SIZE, 8, 8);
      const center = new THREE.Mesh(centerGeom, flowerMat);
      center.position.set(flowerPos.x, 0.5 * VOXEL_SIZE, flowerPos.z);
      this.scene.add(center);

      // 4 petals
      for (let i = 0; i < 4; i++) {
        const petalGeom = new THREE.BoxGeometry(0.5 * VOXEL_SIZE, 0.2 * VOXEL_SIZE, 0.1 * VOXEL_SIZE);
        const petal = new THREE.Mesh(petalGeom, flowerMat);
        const angle = (i * Math.PI / 2) - Math.PI / 4;
        petal.position.set(
          flowerPos.x + Math.cos(angle) * 0.4 * VOXEL_SIZE,
          0.6 * VOXEL_SIZE,
          flowerPos.z + Math.sin(angle) * 0.4 * VOXEL_SIZE
        );
        petal.rotation.z = angle;
        this.scene.add(petal);
      }
    }
  }

  /**
   * Add fence posts along the path edges.
   */
  private addFencePosts(
    position: THREE.Vector3,
    offsetFromPath: number,
    direction: 'left' | 'right'
  ): void {
    const fencePos = position.clone();

    const lateralOffset = (direction === 'left')
      ? -(LANE_WIDTH_VOXELS / 2 + this.config.fenceOffset)
      : (LANE_WIDTH_VOXELS / 2 + this.config.fenceOffset);

    fencePos.x += lateralOffset;
    fencePos.z -= 1;

    // Fence posts
    if (Math.random() < this.config.fenceDensity) {
      const fenceMat = new THREE.MeshLambertMaterial({ color: 0x8C3D5A });
      const fenceGeom = new THREE.BoxGeometry(0.5 * VOXEL_SIZE, 3 * VOXEL_SIZE, 0.5 * VOXEL_SIZE);
      const fence = new THREE.Mesh(fenceGeom, fenceMat);
      fence.position.set(fencePos.x, 1.5 * VOXEL_SIZE, fencePos.z);
      this.scene.add(fence);
    }
  }

  /**
   * Add bunting flags strung between cottage positions.
   */
  private addBunting(
    startPos: THREE.Vector3,
    endPos: THREE.Vector3
  ): void {
    if (!this.config.includeBunting) return;

    const flagColors = [0xFF0000, 0xFFD700, 0x0000FF, 0x8A2BE2];
    const numFlags = 3 + Math.floor(Math.random() * 3);
    const flagSpacing = Math.max(1, endPos.x - startPos.x) / (numFlags + 1);

    for (let i = 0; i < numFlags; i++) {
      const flagX = startPos.x + (i + 1) * flagSpacing;
      const flagColor = flagColors[Math.floor(Math.random() * flagColors.length)];

      const flagGeom = new THREE.BoxGeometry(0.5 * VOXEL_SIZE, 1 * VOXEL_SIZE, 0.1 * VOXEL_SIZE);
      const flag = new THREE.Mesh(flagGeom, new THREE.MeshLambertMaterial({ color: flagColor }));
      flag.position.set(flagX, 0.5 * VOXEL_SIZE, 0);
      this.scene.add(flag);
    }
  }

  /**
   * Add wandering chicken entities.
   */
  private addChickens(
    position: THREE.Vector3
  ): void {
    const chickenPos = position.clone();
    chickenPos.z -= 20; // well back from path

    const chickenGroup = new THREE.Group();
    chickenGroup.name = 'chicken';

    // Body - yellow
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0xFFD700 });
    const bodyGeom = new THREE.SphereGeometry(1 * VOXEL_SIZE, 12, 12);
    const body = new THREE.Mesh(bodyGeom, bodyMat);
    body.position.set(chickenPos.x, VOXEL_SIZE, chickenPos.z);
    chickenGroup.add(body);

    // Beak
    const beakGeom = new THREE.BoxGeometry(0.3 * VOXEL_SIZE, 0.3 * VOXEL_SIZE, 0.3 * VOXEL_SIZE);
    const beak = new THREE.Mesh(beakGeom, new THREE.MeshLambertMaterial({ color: 0xFF8C00 }));
    beak.position.set(chickenPos.x + 1.2 * VOXEL_SIZE, VOXEL_SIZE, chickenPos.z);
    chickenGroup.add(beak);

    // Wing
    const wingGeom = new THREE.BoxGeometry(0.5 * VOXEL_SIZE, 1 * VOXEL_SIZE, 0.2 * VOXEL_SIZE);
    const wing = new THREE.Mesh(wingGeom, bodyMat);
    wing.position.set(chickenPos.x - 0.5 * VOXEL_SIZE, 0.8 * VOXEL_SIZE, chickenPos.z);
    chickenGroup.add(wing);

    // Place chicken at randomized position along the lane
    chickenGroup.position.x = chickenPos.x + (Math.random() - 0.5) * 4 * VOXEL_SIZE;
    chickenGroup.position.z = chickenPos.z;

    // Simple idle animation
    let time = 0;
    const animateChicken = () => {
      time += 0.016;
      body.position.y = VOXEL_SIZE + 0.1 * Math.sin(time * 2);
    };

    ;(chickenGroup as any)._animate = animateChicken;

    this.scene.add(chickenGroup);
  }

  /**
   * Add fireflies as emissive cubes near the river.
   */
  private addFireflies(
    position: THREE.Vector3
  ): void {
    const fireflyPos = position.clone();
    fireflyPos.z -= 25;

    for (let i = 0; i < 5; i++) {
      const fireflyPosX = fireflyPos.x + (Math.random() - 0.5) * 6 * VOXEL_SIZE;
      const fireflyPosZ = fireflyPos.z + (Math.random() - 0.5) * 3 * VOXEL_SIZE;

      const fireflyMat = new THREE.MeshBasicMaterial({
        color: 0xFFFF00,
      });
      const fireflyGeom = new THREE.BoxGeometry(0.5 * VOXEL_SIZE, 0.5 * VOXEL_SIZE, 0.5 * VOXEL_SIZE);
      const firefly = new THREE.Mesh(fireflyGeom, fireflyMat);
      firefly.position.set(fireflyPosX, 0.3 * VOXEL_SIZE, fireflyPosZ);
      firefly.userData = { pulseTime: Math.random() * Math.PI * 2 };
      this.scene.add(firefly);
    }
  }

  /**
   * Generate all props for a given segment position.
   */
  private generatePropsForSegment(
    segmentPos: THREE.Vector3,
    segmentIndex: number,
    isBridge: boolean
  ): void {
    // Add cottages on both sides
    this.addCottage(segmentPos, this.config.cottageOffset, 'left');
    this.addCottage(segmentPos, this.config.cottageOffset, 'right');

    // Add trees on both sides (further back than cottages)
    this.addTree(segmentPos, this.config.treeOffset, 'left');
    this.addTree(segmentPos, this.config.treeOffset, 'right');

    // Add grass tufts/reeds closer to path
    this.addGrass(segmentPos, this.config.grassOffset, 'left');
    this.addGrass(segmentPos, this.config.grassOffset, 'right');

    // Add flowers along path edges
    this.addFlowers(segmentPos, 2, 'left');
    this.addFlowers(segmentPos, 2, 'right');

    // Add fence posts
    this.addFencePosts(segmentPos, 6, 'left');
    this.addFencePosts(segmentPos, 6, 'right');

    // Add bunting between cottages (only on first few segments to avoid clutter)
    if (segmentIndex < 3 && this.config.includeBunting) {
      const leftCottagePos = segmentPos.clone();
      leftCottagePos.x -= LANE_WIDTH_VOXELS / 2 + this.config.cottageOffset;
      leftCottagePos.z -= 5;
      const rightCottagePos = segmentPos.clone();
      rightCottagePos.x += LANE_WIDTH_VOXELS / 2 + this.config.cottageOffset;
      rightCottagePos.z -= 5;
      this.addBunting(leftCottagePos, rightCottagePos);
    }

    // Add chickens occasionally (well back from path)
    if (segmentIndex % 4 === 0) {
      this.addChickens(segmentPos);
    }

    // Add fireflies near river (on bridge segments or every other segment)
    if (isBridge || segmentIndex % 3 === 0) {
      this.addFireflies(segmentPos);
    }
  }

  /**
   * Advance the pool and generate props for the new front segment.
   */
  advanceAndGenerate(
    playerZ: number = 0,
    isOnBridge: boolean = false
  ): { segment: SegmentPoolEntry | null; segmentPos: THREE.Vector3 } {
    // Update last known player Z
    this.lastPlayerZ = playerZ;

    // Get the current segment positioned ahead of the player
    const entry = this.getCurrentSegment();
    if (!entry) {
      return { segment: null, segmentPos: new THREE.Vector3() };
    }

    const segmentPos = new THREE.Vector3(entry.position, 0, 0);

    // Generate props for this segment
    this.generatePropsForSegment(segmentPos, entry.isBridge ? -1 : 0, entry.isBridge);

    return { segment: entry, segmentPos };
  }

  /**
   * Get the current pool state for debugging/stats.
   */
  getPoolStats(): { totalSegments: number; bridgeCount: number; averageDistance: number } {
    const pool = this.pool.getCurrentPool();
    const bridgeCount = pool.filter(s => s.isBridge).length;
    return {
      totalSegments: pool.length,
      bridgeCount,
      averageDistance: (pool.reduce((sum, s) => sum + s.position, 0) / pool.length),
    };
  }
}