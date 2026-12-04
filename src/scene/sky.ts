import * as THREE from "three"

export function createBackdrop(scene: THREE.Scene, renderer: THREE.WebGLRenderer, camera: THREE.Camera): void {
  scene.background = new THREE.Color(0xbfd9d6)
  scene.fog = new THREE.Fog(0xbfd9d6, 30, 95)

  new THREE.TextureLoader().load(
    "/assets/biore/Background.webp",
    (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(120, 70),
        new THREE.MeshBasicMaterial({ map: texture, fog: false, depthWrite: false }),
      )
      plane.position.set(0, 8, -55)
      plane.renderOrder = -10
      scene.add(plane)
      renderer.render(scene, camera)
    },
    undefined,
    () => undefined,
  )
}
