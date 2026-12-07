import * as THREE from 'three';

const GRAVITY = -0.015;
const MAX_LIFE = 30;
const CUBE_SIZE = 0.25;

interface DebrisParticle {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

export class DebrisPool {
  private mesh: THREE.InstancedMesh;
  private particles: DebrisParticle[];
  private matrix: THREE.Matrix4;
  private position: THREE.Vector3;
  private quaternion: THREE.Quaternion;
  private scale: THREE.Vector3;
  private maxCount: number;

  constructor(maxCount: number, colorHex: number) {
    this.maxCount = maxCount;
    this.particles = [];
    for (let i = 0; i < maxCount; i += 1) {
      this.particles.push({
        active: false,
        life: 0,
        maxLife: MAX_LIFE,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
      });
    }

    const geometry = new THREE.BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE);
    const r = ((colorHex >> 16) & 255) / 255;
    const g = ((colorHex >> 8) & 255) / 255;
    const b = (colorHex & 255) / 255;
    const colors = new Float32Array(maxCount * 3);
    for (let i = 0; i < maxCount; i += 1) {
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
    }
    geometry.setAttribute('color', new THREE.InstancedBufferAttribute(colors, 3));

    const material = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });

    this.mesh = new THREE.InstancedMesh(geometry, material, maxCount);
    this.mesh.scale.set(1, 1, 1);
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    this.mesh.visible = false;

    this.matrix = new THREE.Matrix4();
    this.position = new THREE.Vector3();
    this.quaternion = new THREE.Quaternion();
    this.scale = new THREE.Vector3();
  }

  get instancedMesh(): THREE.InstancedMesh {
    return this.mesh;
  }

  burst(x: number, y: number, z: number, count: number, speed: number): void {
    let spawned = 0;
    for (let i = 0; i < this.maxCount && spawned < count; i += 1) {
      const p = this.particles[i];
      if (p === undefined || p.active) continue;
      p.active = true;
      p.life = 0;
      p.x = x;
      p.y = y;
      p.z = z;
      const angle = Math.random() * Math.PI * 2;
      const elevation = Math.random() * Math.PI * 0.5;
      const sp = Math.random() * speed;
      p.vx = Math.sin(angle) * Math.cos(elevation) * sp;
      p.vy = Math.sin(elevation) * sp;
      p.vz = Math.cos(angle) * Math.cos(elevation) * sp;
      spawned += 1;
    }
    this.mesh.visible = spawned > 0;
  }

  update(): void {
    let activeCount = 0;
    for (let i = 0; i < this.maxCount; i += 1) {
      const p = this.particles[i];
      if (p === undefined) continue;
      if (!p.active) {
        this.matrix.setPosition(0, -1000, 0);
        this.mesh.setMatrixAt(i, this.matrix);
        continue;
      }
      p.life += 1;
      p.vy += GRAVITY;
      p.x += p.vx;
      p.y += p.vy;
      p.z += p.vz;

      const s = Math.max(0, 1 - p.life / p.maxLife);
      this.position.set(p.x, p.y, p.z);
      this.scale.set(s, s, s);
      this.matrix.compose(this.position, this.quaternion, this.scale);
      this.mesh.setMatrixAt(i, this.matrix);

      activeCount += 1;
      if (p.life >= p.maxLife) {
        p.active = false;
      }
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.visible = activeCount > 0;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    const mat = this.mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => m.dispose());
    } else {
      mat.dispose();
    }
  }
}
