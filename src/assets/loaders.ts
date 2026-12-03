import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js"

export interface CustomObjectTemplate {
  name: string
  scene: THREE.Group
  score: number
}

export async function loadCustomObjectTemplates(): Promise<CustomObjectTemplate[]> {
  const templates: CustomObjectTemplate[] = []
  try {
    const res = await fetch("/assets/objects/manifest.json")
    if (!res.ok) return templates
    const data = (await res.json()) as {
      objects?: Array<{ name: string; file: string; score?: number; scale?: number }>
    }
    if (!data.objects || data.objects.length === 0) return templates

    const draco = new DRACOLoader()
    draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/")

    const loader = new GLTFLoader()
    loader.setDRACOLoader(draco)

    for (const entry of data.objects) {
      try {
        const gltf = await loader.loadAsync(`/assets/objects/${entry.file}`)
        const model = gltf.scene
        model.scale.setScalar(entry.scale ?? 1)
        model.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            child.castShadow = true
            child.receiveShadow = true
          }
        })
        templates.push({ name: entry.name, scene: model, score: entry.score ?? 20 })
      } catch (err) {
        console.warn(`Failed to load custom object ${entry.file}:`, err)
      }
    }
    draco.dispose()
  } catch {
    // Fallback to built-in 3D fruits
  }
  return templates
}

export interface BioreAsset {
  name: string
  file: string
}

const BIORE_GLB_FILES = [
  "blueberry_3d_icon.glb",
  "chamomile_3d_icon.glb",
  "raspberry_3d_icon.glb",
  "strawberry_3d_icon.glb",
  "blueberry.glb",
  "chamomile.glb",
  "raspberry.glb",
  "strawberry.glb",
]

function normalizeModel(scene: THREE.Group, targetSize = 1.35): void {
  const box = new THREE.Box3().setFromObject(scene)
  const size = new THREE.Vector3()
  const center = new THREE.Vector3()
  box.getSize(size)
  box.getCenter(center)
  const maxDim = Math.max(size.x, size.y, size.z, 0.001)
  const scale = targetSize / maxDim
  scene.scale.setScalar(scale)
  scene.position.sub(center.multiplyScalar(scale))
}

export async function loadBioreObjectTemplates(): Promise<CustomObjectTemplate[]> {
  const templates: CustomObjectTemplate[] = []
  const draco = new DRACOLoader()
  draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/")
  const loader = new GLTFLoader()
  loader.setDRACOLoader(draco)

  const scores = [10, 15, 20, 25]
  for (let i = 0; i < BIORE_GLB_FILES.length; i++) {
    const file = BIORE_GLB_FILES[i]
    try {
      const gltf = await loader.loadAsync(`/assets/biore/${file}`)
      const model = gltf.scene
      normalizeModel(model, 1.45)
      model.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh
          mesh.castShadow = true
          mesh.receiveShadow = true
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => { m.needsUpdate = true })
          } else if (mesh.material) {
            mesh.material.needsUpdate = true
          }
        }
      })
      templates.push({ name: file.replace(/_/g, " ").replace(/\.glb$/i, ""), scene: model, score: scores[i % scores.length] })
    } catch (err) {
      console.warn(`Failed to load Biore GLB ${file}:`, err)
    }
  }
  draco.dispose()
  return templates
}
