import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { MTLLoader } from "three/examples/jsm/loaders/MTLLoader.js"
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js"

export interface ChickenRig {
  group: THREE.Group
  wings: THREE.Mesh[]
  legs: THREE.Group[]
  body: THREE.Mesh
  head: THREE.Group
}

function canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = size
  const ctx = canvas.getContext("2d")!
  draw(ctx)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function labelTexture(text: string, foreground: string, background: string): THREE.CanvasTexture {
  return canvasTexture(256, (ctx) => {
    ctx.fillStyle = background
    ctx.fillRect(0, 0, 256, 256)
    ctx.strokeStyle = "rgba(255,255,255,0.65)"
    ctx.lineWidth = 12
    ctx.beginPath()
    ctx.arc(128, 128, 108, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = foreground
    ctx.font = "bold 120px system-ui, sans-serif"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText(text, 128, 136)
  })
}

function cobbleTexture(): THREE.CanvasTexture {
  const tex = canvasTexture(512, (ctx) => {
    ctx.fillStyle = "#5d5548"
    ctx.fillRect(0, 0, 512, 512)
    const w = 64
    const h = 32
    for (let row = 0; row < 512 / h; row++) {
      for (let col = -1; col < 512 / w + 1; col++) {
        const x = col * w + (row % 2 ? w / 2 : 0)
        const y = row * h
        const shade = 88 + Math.floor(Math.random() * 44)
        ctx.fillStyle = `rgb(${shade + 14},${shade + 6},${shade - 8})`
        ctx.fillRect(x + 2, y + 2, w - 4, h - 4)
        ctx.strokeStyle = "rgba(30,26,20,0.45)"
        ctx.lineWidth = 2
        ctx.strokeRect(x + 2, y + 2, w - 4, h - 4)
      }
    }
  })
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3, 10)
  return tex
}

export function createChicken(): ChickenRig {
  const group = new THREE.Group()
  const feather = new THREE.MeshStandardMaterial({ color: 0xf6f4ee, roughness: 0.88 })
  const combMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 })
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 })
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.08, clearcoat: 1 })
  const legMat = new THREE.MeshStandardMaterial({ color: 0xea9a1f, roughness: 0.7 })

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.7, 20, 16), feather)
  body.scale.set(1, 1.05, 0.92)
  body.position.y = 0.78
  body.castShadow = true
  group.add(body)

  const head = new THREE.Group()
  head.position.set(0, 1.4, -0.12)
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 16), feather)
  headMesh.castShadow = true
  head.add(headMesh)
  for (let i = 0; i < 3; i++) {
    const comb = new THREE.Mesh(new THREE.SphereGeometry(0.16 - i * 0.02, 10, 8), combMat)
    comb.position.set(0, 0.42 - i * 0.06, -0.08 + i * 0.16)
    head.add(comb)
  }
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.36, 10), beakMat)
  beak.rotation.x = -Math.PI / 2
  beak.position.set(0, -0.04, -0.5)
  head.add(beak)
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), eyeMat)
    eye.position.set(side * 0.24, 0.1, -0.37)
    head.add(eye)
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }))
    glint.position.set(side * 0.26, 0.14, -0.44)
    head.add(glint)
  }
  group.add(head)

  const wings: THREE.Mesh[] = []
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.42, 4, 10), feather)
    wing.rotation.z = side * 0.9
    wing.rotation.x = 0.2
    wing.position.set(side * 0.62, 0.88, 0)
    wing.castShadow = true
    group.add(wing)
    wings.push(wing)
  }

  const legs: THREE.Group[] = []
  for (const side of [-1, 1]) {
    const leg = new THREE.Group()
    leg.position.set(side * 0.28, 0.42, 0)
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8), legMat)
    shin.position.y = -0.25
    leg.add(shin)
    for (let i = -1; i <= 1; i++) {
      const toe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.26), legMat)
      toe.position.set(i * 0.1, -0.48, -0.1)
      leg.add(toe)
    }
    group.add(leg)
    legs.push(leg)
  }

  for (let i = 0; i < 3; i++) {
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 8), feather)
    tail.rotation.x = Math.PI / 2.4
    tail.rotation.z = (i - 1) * 0.35
    tail.position.set((i - 1) * 0.18, 1.05, 0.6)
    group.add(tail)
  }

  return { group, wings, legs, body, head }
}

export function createCoin(): THREE.Group {
  const group = new THREE.Group()
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc928, metalness: 0.7, roughness: 0.2, emissive: 0x7a4b00, emissiveIntensity: 0.25 })
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.1, 24), gold)
  disc.rotation.x = Math.PI / 2
  disc.castShadow = true
  group.add(disc)
  const tex = labelTexture("5", "#7a4b00", "#ffd75e")
  const faceMat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.5, roughness: 0.3 })
  for (const side of [-1, 1]) {
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.36, 24), faceMat)
    face.position.z = side * 0.055
    if (side < 0) face.rotation.y = Math.PI
    group.add(face)
  }
  return group
}

export function createOrb(label: string): THREE.Group {
  const group = new THREE.Group()
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 20, 16),
    new THREE.MeshPhysicalMaterial({ color: 0x2563eb, emissive: 0x1d4ed8, emissiveIntensity: 0.7, roughness: 0.18, metalness: 0.2, clearcoat: 1 }),
  )
  group.add(core)
  const tex = labelTexture(label, "#ffffff", "#1d4ed8")
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshBasicMaterial({ map: tex, transparent: true }))
  plate.position.z = 0.47
  group.add(plate)
  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.035, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }),
  )
  group.add(aura)
  const light = new THREE.PointLight(0x60a5fa, 1.4, 4, 2)
  group.add(light)
  return group
}

export function createSlime(color: number): THREE.Group {
  const group = new THREE.Group()
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 18, 14),
    new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity: 0.82, roughness: 0.1, clearcoat: 1, emissive: color, emissiveIntensity: 0.15 }),
  )
  body.scale.set(1, 0.78, 1)
  body.position.y = 0.48
  body.castShadow = true
  group.add(body)
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 0.6 }))
    eye.scale.set(1, 1.3, 0.6)
    eye.position.set(side * 0.22, 0.58, -0.5)
    group.add(eye)
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0x1c1917 }))
    pupil.position.set(side * 0.22, 0.58, -0.57)
    group.add(pupil)
  }
  return group
}

export function createBarrel(): THREE.Group {
  const group = new THREE.Group()
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.85 })
  const iron = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.7, roughness: 0.4 })
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 1.1, 16), wood)
  barrel.position.y = 0.55
  barrel.castShadow = true
  group.add(barrel)
  for (const y of [0.25, 0.85]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.045, 8, 20), iron)
    ring.rotation.x = Math.PI / 2
    ring.position.y = y
    group.add(ring)
  }
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.05, 16), wood)
  lid.position.y = 1.11
  group.add(lid)
  return group
}

export function createGoldenEgg(): THREE.Group {
  const group = new THREE.Group()
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(1, 28, 20),
    new THREE.MeshPhysicalMaterial({ color: 0xffd34d, metalness: 0.75, roughness: 0.16, clearcoat: 1, emissive: 0xb45309, emissiveIntensity: 0.3 }),
  )
  shell.scale.set(1.8, 2.4, 1.8)
  shell.position.y = 2.4
  shell.castShadow = true
  group.add(shell)
  const tex = labelTexture("X10", "#7c2d12", "#ffe9a8")
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: tex, transparent: true }))
  plate.position.set(0, 2.6, -1.78)
  group.add(plate)
  const light = new THREE.PointLight(0xfbbd0b, 3, 10, 2)
  light.position.set(0, 2.6, 0)
  group.add(light)
  return group
}

function addBuilding(parent: THREE.Group, x: number, z: number): void {
  const g = new THREE.Group()
  const wall = new THREE.MeshStandardMaterial({ color: 0xefe3c8, roughness: 0.9 })
  const timber = new THREE.MeshStandardMaterial({ color: 0x5b3a21, roughness: 0.8 })
  const roofMat = new THREE.MeshStandardMaterial({ color: Math.random() > 0.5 ? 0x28436e : 0xb45309, roughness: 0.75 })
  const glow = new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffc45a, emissiveIntensity: 1.1 })

  const h = 2.6 + Math.random() * 1.6
  const w = 2.4 + Math.random() * 1.2
  const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2.4), wall)
  base.position.y = h / 2
  base.castShadow = true
  g.add(base)
  for (const side of [-1, 1]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, h, 0.14), timber)
    beam.position.set(side * (w / 2 - 0.08), h / 2, -1.15)
    g.add(beam)
  }
  for (let y = 0.7; y < h; y += 1.1) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.14), timber)
    beam.position.set(0, y, -1.15)
    g.add(beam)
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.82, 1.2, 4), roofMat)
  roof.rotation.y = Math.PI / 4
  roof.position.y = h + 0.6
  roof.castShadow = true
  g.add(roof)
  for (let i = -1; i <= 1; i += 2) {
    const window = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.7, 0.06), glow)
    window.position.set(i * (w / 4), h * 0.55, -1.22)
    g.add(window)
  }
  g.position.set(x, 0, z)
  g.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2
  parent.add(g)
}

export function createWorldChunk(length: number): THREE.Group {
  const chunk = new THREE.Group()
  const roadMat = new THREE.MeshStandardMaterial({ map: cobbleTexture(), roughness: 0.95 })
  const road = new THREE.Mesh(new THREE.PlaneGeometry(9, length), roadMat)
  road.rotation.x = -Math.PI / 2
  road.position.set(0, -0.02, -length / 2)
  road.receiveShadow = true
  chunk.add(road)

  const grass = new THREE.MeshStandardMaterial({ color: 0x4a6b47, roughness: 1 })
  for (const side of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(9, length), grass)
    strip.rotation.x = -Math.PI / 2
    strip.position.set(side * 9, -0.04, -length / 2)
    strip.receiveShadow = true
    chunk.add(strip)
  }

  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85 })
  const metal = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 })
  const lampGlow = new THREE.MeshStandardMaterial({ color: 0xffe6a7, emissive: 0xffc45a, emissiveIntensity: 1.4 })

  for (let z = -2; z > -length; z -= 6 + Math.random() * 3) {
    for (const side of [-1, 1]) {
      if (Math.random() > 0.8) continue
      addBuilding(chunk, side * (7 + Math.random() * 2), z + Math.random() * 3)
    }
    if (Math.random() > 0.5) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.4), wood)
      bench.position.set(-4.6, 0.45, z)
      chunk.add(bench)
    }
    if (Math.random() > 0.6) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), wood)
      crate.position.set(4.6, 0.35, z + 1)
      crate.castShadow = true
      chunk.add(crate)
    }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 8), metal)
    pole.position.set(4.2, 1.2, z - 2)
    chunk.add(pole)
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lampGlow)
    lamp.position.set(4.2, 2.45, z - 2)
    chunk.add(lamp)
  }
  return chunk
}

export function disposeObject(root: THREE.Object3D): void {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh
    if (mesh.geometry) mesh.geometry.dispose()
    const material = mesh.material as THREE.Material | THREE.Material[] | undefined
    if (!material) return
    for (const mat of Array.isArray(material) ? material : [material]) {
      const textured = mat as THREE.MeshStandardMaterial
      if (textured.map) textured.map.dispose()
      mat.dispose()
    }
  })
}

export function lowPoly<T extends THREE.Object3D>(root: T, overrideColor?: number): T {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh
    if (!mesh.isMesh) return
    const convert = (src: THREE.Material): THREE.Material => {
      if (src.type === "MeshBasicMaterial") return src
      const s = src as THREE.MeshStandardMaterial
      return new THREE.MeshLambertMaterial({
        color: overrideColor ?? s.color?.getHex() ?? 0xffffff,
        emissive: s.emissive?.getHex() ?? 0x000000,
        transparent: src.transparent,
        opacity: src.opacity,
        side: src.side,
        flatShading: true,
      })
    }
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(convert) : convert(mesh.material)
  })
  return root
}

export const MODEL_SLOTS = ["chicken", "coin", "orb", "slime", "barrel", "egg"] as const
export type ModelSlot = (typeof MODEL_SLOTS)[number]
export type ExternalModels = Partial<Record<ModelSlot, THREE.Group>>

const SLOT_TARGET_SIZE: Record<ModelSlot, number> = {
  chicken: 2.1,
  coin: 0.9,
  orb: 1,
  slime: 1.25,
  barrel: 1.2,
  egg: 4.8,
}

function isSlot(value: string): value is ModelSlot {
  return (MODEL_SLOTS as readonly string[]).includes(value)
}

function normalizeModel(model: THREE.Group, target: number): void {
  model.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(model)
  const size = new THREE.Vector3()
  box.getSize(size)
  const maxDim = Math.max(size.x, size.y, size.z, 0.0001)
  const scale = target / maxDim
  model.scale.setScalar(scale)
  const center = box.getCenter(new THREE.Vector3())
  model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale)
}

export async function loadExternalModels(basePath = "/assets/chicken-run"): Promise<ExternalModels> {
  const models: ExternalModels = {}
  let response: Response
  try {
    response = await fetch(`${basePath}/manifest.json`)
  } catch {
    return models
  }
  if (!response.ok) return models

  const data = (await response.json()) as {
    models?: Array<{ slot: string; file?: string; files?: string[]; mtl?: string; scale?: number }>
  }
  const slotColors: Partial<Record<ModelSlot, number>> = { chicken: 0xf5ecd9, slime: 0x7c3aed, barrel: 0x8b5cf6 }

  for (const entry of data.models ?? []) {
    if (!isSlot(entry.slot)) continue
    const files = entry.files ?? (entry.file ? [entry.file] : [])
    if (files.length === 0) continue
    const target = SLOT_TARGET_SIZE[entry.slot] * (entry.scale ?? 1)
    const loaded: THREE.Group[] = []
    for (const file of files) {
      try {
        let model: THREE.Group
        if (file.toLowerCase().endsWith(".glb")) {
          model = (await new GLTFLoader().loadAsync(`${basePath}/${file}`)).scene
        } else {
          const loader = new OBJLoader()
          if (entry.mtl) {
            const materials = await new MTLLoader().loadAsync(`${basePath}/${entry.mtl}`)
            materials.preload()
            loader.setMaterials(materials)
          }
          model = await loader.loadAsync(`${basePath}/${file}`)
        }
        normalizeModel(model, target)
        lowPoly(model, slotColors[entry.slot])
        loaded.push(model)
      } catch (err) {
        console.warn(`Chicken Road: failed to load ${file}`, err)
      }
    }
    const first = loaded[0]
    if (!first) continue
    if (loaded.length === 1) {
      models[entry.slot] = first
    } else {
      const container = new THREE.Group()
      for (const model of loaded) container.add(model)
      models[entry.slot] = container
    }
  }
  return models
}
