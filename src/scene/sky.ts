import * as THREE from "three"
import { Sky } from "three/examples/jsm/objects/Sky.js"

export interface SkyHandle {
  update: (delta: number) => void
  dispose: () => void
}

export function createGoldenHourSky(scene: THREE.Scene, renderer: THREE.WebGLRenderer): SkyHandle {
  // Pre-create the Three.js Sky for fallback
  const sky = new Sky()
  sky.scale.setScalar(4500)
  scene.add(sky)

  const uniforms = sky.material.uniforms
  uniforms["turbidity"].value = 6.5
  uniforms["rayleigh"].value = 2.2
  uniforms["mieCoefficient"].value = 0.005
  uniforms["mieDirectionalG"].value = 0.82

  const sun = new THREE.Vector3()
  const phi = THREE.MathUtils.degToRad(90 - 8) // 8 deg elevation (warm, softer golden hour)
  const theta = THREE.MathUtils.degToRad(145)
  sun.setFromSphericalCoords(1, phi, theta)
  uniforms["sunPosition"].value.copy(sun)

  // Bake environment map for realistic PBR reflections
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envScene = new THREE.Scene()
  const envSky = new Sky()
  envSky.scale.setScalar(4500)
  envSky.material.uniforms["turbidity"].value = 6.5
  envSky.material.uniforms["rayleigh"].value = 2.2
  envSky.material.uniforms["mieCoefficient"].value = 0.005
  envSky.material.uniforms["mieDirectionalG"].value = 0.82
  envSky.material.uniforms["sunPosition"].value.copy(sun)
  envScene.add(envSky)
  const envRT = pmrem.fromScene(envScene, 0.04)
  scene.environment = envRT.texture
  envSky.geometry.dispose()
  pmrem.dispose()

  // Horizon-tinted exponential fog
  scene.fog = new THREE.FogExp2(0x7c6a5a, 0.022)

  // Load Biore background image
  _loadBioreBackground(scene, sky)

  // Layered soft cloud billboards
  const cloudCanvas = document.createElement("canvas")
  cloudCanvas.width = 128
  cloudCanvas.height = 64
  const ctx = cloudCanvas.getContext("2d")
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 32, 6, 64, 32, 58)
    grad.addColorStop(0, "rgba(255, 244, 230, 0.55)")
    grad.addColorStop(0.5, "rgba(255, 232, 210, 0.25)")
    grad.addColorStop(1, "rgba(255, 232, 210, 0.0)")
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 128, 64)
  }
  const cloudTex = new THREE.CanvasTexture(cloudCanvas)
  const cloudMat = new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, opacity: 0.75 })
  const clouds: THREE.Sprite[] = []

  for (let i = 0; i < 8; i++) {
    const sprite = new THREE.Sprite(cloudMat)
    sprite.scale.set(12 + (i % 3) * 4, 5 + (i % 2) * 2, 1)
    sprite.position.set(-22 + i * 7, 7 + (i % 3) * 2.2, -18 - (i % 4) * 3)
    scene.add(sprite)
    clouds.push(sprite)
  }

  return {
    update: (delta: number) => {
      for (const c of clouds) {
        c.position.x += 0.35 * delta
        if (c.position.x > 26) c.position.x = -26
      }
    },
    dispose: () => {
      // Note: PMREM and textures disposed by caller or when game resets
      cloudTex.dispose()
      cloudMat.dispose()
      sky.geometry.dispose()
    },
  }
}

function _loadBioreBackground(scene: THREE.Scene, sky: THREE.Sky): void {
  const bioreManifestUrl = "/assets/biore/manifest.json"

  fetch(bioreManifestUrl)
    .then((res) => res.json())
    .then((manifest: { backgrounds?: { name: string; file: string }[] }) => {
      if (!manifest.backgrounds || manifest.backgrounds.length === 0) return

      const bg =
        manifest.backgrounds.find((b) => /background/i.test(b.file) || /background/i.test(b.name)) ??
        manifest.backgrounds[manifest.backgrounds.length - 1]
      if (!bg) return

      const loader = new THREE.TextureLoader()
      loader.load(
        `/assets/biore/${bg.file}`,
        (texture) => {
          texture.colorSpace = THREE.SRGBColorSpace
          const bgMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(120, 70),
            new THREE.MeshBasicMaterial({ map: texture, fog: false, depthWrite: false }),
          )
          bgMesh.position.set(0, 8, -55)
          bgMesh.renderOrder = -10
          scene.add(bgMesh)
          sky.visible = false
          scene.fog = new THREE.FogExp2(0xbfd9d6, 0.012)
          console.log("Biore background loaded:", bg.name, bg.file)
        },
        undefined,
        (err) => console.warn("Failed to load Biore background image:", bg.file, err),
      )
    })
    .catch((err) => {
      console.warn("Could not fetch Biore manifest:", err)
    })
}
