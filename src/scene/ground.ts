import * as THREE from "three"
import { QualityPreset } from "../render/quality"

export interface GroundHandle {
  update: (timeSec: number) => void
  applyQuality: (preset: QualityPreset) => void
  dispose: () => void
}

export function createGroundAndEnvironment(scene: THREE.Scene, preset: QualityPreset): GroundHandle {
  // Procedural PBR ground texture
  const canvas = document.createElement("canvas")
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext("2d")
  if (ctx) {
    ctx.fillStyle = "#2d4c32"
    ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = i % 3 === 0 ? "#385e3e" : i % 3 === 1 ? "#243d28" : "#3f4f2f"
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 2 + Math.random() * 4)
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(12, 8)

  const groundGeo = new THREE.PlaneGeometry(80, 50)
  const groundMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.92,
    metalness: 0.02,
  })
  const ground = new THREE.Mesh(groundGeo, groundMat)
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -6.8
  ground.receiveShadow = true
  scene.add(ground)

  // Distant silhouette hills fading into fog
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x26382b, roughness: 1 })
  const hillGeos: THREE.BufferGeometry[] = []
  for (let i = 0; i < 5; i++) {
    const hGeo = new THREE.SphereGeometry(10 + (i % 3) * 4, 18, 12)
    hillGeos.push(hGeo)
    const hill = new THREE.Mesh(hGeo, hillMat)
    hill.scale.set(1.8, 0.55, 0.8)
    hill.position.set(-24 + i * 12, -8.5, -22 - (i % 2) * 5)
    scene.add(hill)
  }

  // InstancedMesh grass with vertex-shader wind sway
  const bladeGeo = new THREE.ConeGeometry(0.06, 0.45, 3)
  bladeGeo.translate(0, 0.225, 0)
  const grassUniforms = { uTime: { value: 0 } }
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x4b7f47, roughness: 0.85 })
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = grassUniforms.uTime
    shader.vertexShader = `uniform float uTime;\n` + shader.vertexShader
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       float sway = sin(uTime * 2.2 + instanceMatrix[3][0] * 0.7 + instanceMatrix[3][2] * 0.5) * 0.12 * (position.y / 0.45);
       transformed.x += sway;`,
    )
  }

  const maxGrass = 1400
  const grassMesh = new THREE.InstancedMesh(bladeGeo, grassMat, maxGrass)
  grassMesh.receiveShadow = true
  const dummy = new THREE.Object3D()
  for (let i = 0; i < maxGrass; i++) {
    dummy.position.set((Math.random() - 0.5) * 24, -6.8, (Math.random() - 0.5) * 14 - 2)
    dummy.rotation.y = Math.random() * Math.PI
    const s = 0.7 + Math.random() * 0.8
    dummy.scale.set(s, s, s)
    dummy.updateMatrix()
    grassMesh.setMatrixAt(i, dummy.matrix)
  }
  grassMesh.instanceMatrix.needsUpdate = true
  scene.add(grassMesh)

  const applyQuality = (p: QualityPreset) => {
    grassMesh.count = Math.min(p.grassCount, maxGrass)
  }
  applyQuality(preset)

  return {
    update: (timeSec: number) => {
      grassUniforms.uTime.value = timeSec
    },
    applyQuality,
    dispose: () => {
      tex.dispose()
      groundGeo.dispose()
      groundMat.dispose()
      bladeGeo.dispose()
      grassMat.dispose()
      hillMat.dispose()
      for (const g of hillGeos) g.dispose()
    },
  }
}
