import * as THREE from "three"

interface BurstParticle {
  mesh: THREE.Mesh
  velocity: THREE.Vector3
  life: number
  maxLife: number
}

interface SplatDecal {
  mesh: THREE.Mesh
  life: number
  maxLife: number
}

export class VfxManager {
  private readonly scene: THREE.Scene
  private readonly particles: BurstParticle[] = []
  private readonly splats: SplatDecal[] = []
  private readonly particleGeo = new THREE.TetrahedronGeometry(0.12)
  private readonly splatGeo = new THREE.CircleGeometry(0.55, 8)
  private readonly burstMats = new Map<number, THREE.MeshBasicMaterial>()
  private readonly dustMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 })

  private shakeIntensity = 0

  constructor(scene: THREE.Scene) {
    this.scene = scene
    this.splatGeo.rotateX(-Math.PI / 2)
  }

  private burstMaterial(color: number): THREE.MeshBasicMaterial {
    let mat = this.burstMats.get(color)
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color })
      this.burstMats.set(color, mat)
    }
    return mat
  }

  triggerCatchBurst(pos: THREE.Vector3, color: number): void {
    const mat = this.burstMaterial(color)
    for (let i = 0; i < 8; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, mat)
      mesh.position.copy(pos)
      this.scene.add(mesh)
      this.particles.push({
        mesh,
        velocity: new THREE.Vector3((Math.random() - 0.5) * 7, Math.random() * 4.5 + 1.5, (Math.random() - 0.5) * 4),
        life: 0.5,
        maxLife: 0.5,
      })
    }
    this.shakeIntensity = 0.16
  }

  triggerMissSplat(x: number, color: number): void {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.65, depthWrite: false })
    const mesh = new THREE.Mesh(this.splatGeo, mat)
    mesh.position.set(x, -6.76, 0)
    this.scene.add(mesh)
    this.splats.push({ mesh, life: 1.4, maxLife: 1.4 })

    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(this.particleGeo, this.dustMat)
      p.position.set(x, -6.6, 0)
      this.scene.add(p)
      this.particles.push({
        mesh: p,
        velocity: new THREE.Vector3((Math.random() - 0.5) * 3.5, Math.random() * 2 + 0.5, (Math.random() - 0.5) * 2),
        life: 0.35,
        maxLife: 0.35,
      })
    }
  }

  update(delta: number, camera: THREE.PerspectiveCamera, baseCamPos: THREE.Vector3): void {
    if (this.shakeIntensity > 0.002) {
      camera.position.set(
        baseCamPos.x + (Math.random() - 0.5) * this.shakeIntensity,
        baseCamPos.y + (Math.random() - 0.5) * this.shakeIntensity,
        baseCamPos.z,
      )
      this.shakeIntensity *= Math.pow(0.04, delta)
    } else {
      camera.position.copy(baseCamPos)
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]
      if (!p) continue
      p.life -= delta
      p.velocity.y -= 9.8 * delta
      p.mesh.position.addScaledVector(p.velocity, delta)
      p.mesh.scale.setScalar(Math.max(0.01, p.life / p.maxLife))
      if (p.life <= 0) {
        this.scene.remove(p.mesh)
        this.particles.splice(i, 1)
      }
    }

    for (let i = this.splats.length - 1; i >= 0; i--) {
      const s = this.splats[i]
      if (!s) continue
      s.life -= delta
      const mat = s.mesh.material as THREE.MeshBasicMaterial
      mat.opacity = Math.max(0, (s.life / s.maxLife) * 0.65)
      if (s.life <= 0) {
        this.scene.remove(s.mesh)
        mat.dispose()
        this.splats.splice(i, 1)
      }
    }
  }

  clear(): void {
    for (const p of this.particles) this.scene.remove(p.mesh)
    this.particles.length = 0
    for (const s of this.splats) {
      this.scene.remove(s.mesh)
      ;(s.mesh.material as THREE.Material).dispose()
    }
    this.splats.length = 0
  }

  dispose(): void {
    this.clear()
    this.particleGeo.dispose()
    this.splatGeo.dispose()
    this.dustMat.dispose()
    for (const mat of this.burstMats.values()) mat.dispose()
    this.burstMats.clear()
  }
}
