import * as THREE from "three"
import { QualityPreset } from "../render/quality"

export interface GroundHandle {
  update: (timeSec: number) => void
  applyQuality: (preset: QualityPreset) => void
  dispose: () => void
}

export function createGroundAndEnvironment(scene: THREE.Scene, preset: QualityPreset): GroundHandle {
  const groundGeo = new THREE.PlaneGeometry(80, 50, 20, 12)
  const position = groundGeo.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < position.count; i++) {
    position.setZ(i, (Math.random() - 0.5) * 0.5)
  }
  position.needsUpdate = true
  groundGeo.computeVertexNormals()
  const groundMat = new THREE.MeshLambertMaterial({ color: 0x3b6b41, flatShading: true })
  const ground = new THREE.Mesh(groundGeo, groundMat)
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -6.8
  ground.receiveShadow = true
  scene.add(ground)

  const hillMat = new THREE.MeshLambertMaterial({ color: 0x2c4a34, flatShading: true })
  const hillGeos: THREE.BufferGeometry[] = []
  for (let i = 0; i < 3; i++) {
    const hGeo = new THREE.SphereGeometry(10 + (i % 3) * 4, 8, 5)
    hillGeos.push(hGeo)
    const hill = new THREE.Mesh(hGeo, hillMat)
    hill.scale.set(1.8, 0.55, 0.8)
    hill.position.set(-24 + i * 24, -8.5, -22 - (i % 2) * 5)
    scene.add(hill)
  }

  const bladeGeo = new THREE.ConeGeometry(0.06, 0.45, 3)
  bladeGeo.translate(0, 0.225, 0)
  const grassUniforms = { uTime: { value: 0 } }
  const grassMat = new THREE.MeshLambertMaterial({ color: 0x4b7f47, flatShading: true })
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

  const maxGrass = 700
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

  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.2, 1.2, 5)
  trunkGeo.translate(0, 0.6, 0)
  const crownGeo = new THREE.ConeGeometry(0.85, 1.8, 6)
  crownGeo.translate(0, 1.9, 0)
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x6b4423, flatShading: true })
  const crownMat = new THREE.MeshLambertMaterial({ color: 0x356b3f, flatShading: true })
  const treeCount = 14
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount)
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount)
  for (let i = 0; i < treeCount; i++) {
    dummy.position.set((Math.random() - 0.5) * 46, -6.8, -9 - Math.random() * 9)
    dummy.rotation.set(0, Math.random() * Math.PI, 0)
    const s = 0.75 + Math.random() * 0.7
    dummy.scale.set(s, s, s)
    dummy.updateMatrix()
    trunks.setMatrixAt(i, dummy.matrix)
    crowns.setMatrixAt(i, dummy.matrix)
  }
  trunks.instanceMatrix.needsUpdate = true
  crowns.instanceMatrix.needsUpdate = true
  scene.add(trunks, crowns)

  const cloudGeo = new THREE.IcosahedronGeometry(1, 0)
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xfff6fa, emissive: 0xfdeaf0, emissiveIntensity: 0.45, flatShading: true, fog: false })
  const clouds: { group: THREE.Group; baseX: number; speed: number; y: number }[] = []
  for (let i = 0; i < 4; i++) {
    const group = new THREE.Group()
    for (let j = 0; j < 3; j++) {
      const puff = new THREE.Mesh(cloudGeo, cloudMat)
      puff.position.set((j - 1) * 1.15, (j % 2) * 0.4, 0)
      puff.scale.set(1.3, 0.7, 0.9)
      group.add(puff)
    }
    const baseX = -30 + i * 18
    const y = 10 + (i % 2) * 2.5
    group.position.set(baseX, y, -34 - (i % 2) * 4)
    group.scale.setScalar(1.3 + (i % 3) * 0.35)
    scene.add(group)
    clouds.push({ group, baseX, speed: 0.4 + i * 0.12, y })
  }

  const moteCount = 70
  const motePositions = new Float32Array(moteCount * 3)
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (Math.random() - 0.5) * 30
    motePositions[i * 3 + 1] = -5 + Math.random() * 13
    motePositions[i * 3 + 2] = -8 + Math.random() * 12
  }
  const moteGeo = new THREE.BufferGeometry()
  moteGeo.setAttribute("position", new THREE.BufferAttribute(motePositions, 3))
  const moteMat = new THREE.PointsMaterial({ color: 0xfff3b0, size: 0.18, transparent: true, opacity: 0.7, depthWrite: false })
  const motes = new THREE.Points(moteGeo, moteMat)
  scene.add(motes)

  const applyQuality = (p: QualityPreset) => {
    grassMesh.count = Math.min(p.grassCount, maxGrass)
  }
  applyQuality(preset)

  return {
    update: (timeSec: number) => {
      grassUniforms.uTime.value = timeSec
      for (const c of clouds) {
        const span = 80
        c.group.position.x = -40 + (((c.baseX + 40 + timeSec * c.speed) % span) + span) % span
        c.group.position.y = c.y + Math.sin(timeSec * 0.35 + c.speed) * 0.4
      }
      motes.rotation.y = timeSec * 0.015
      motes.position.y = Math.sin(timeSec * 0.4) * 0.5
    },
    applyQuality,
    dispose: () => {
      groundGeo.dispose()
      groundMat.dispose()
      bladeGeo.dispose()
      grassMat.dispose()
      hillMat.dispose()
      for (const g of hillGeos) g.dispose()
      trunkGeo.dispose()
      crownGeo.dispose()
      trunkMat.dispose()
      crownMat.dispose()
      cloudGeo.dispose()
      cloudMat.dispose()
      moteGeo.dispose()
      moteMat.dispose()
    },
  }
}
