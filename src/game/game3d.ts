import * as THREE from "three"
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js"
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js"
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js"
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { GameConfig, GameState, ItemType } from "../types"
import { AudioManager } from "../core/audio"
import { GameStorage } from "../core/storage"
import { StateMachine } from "../core/stateMachine"
import { enableKioskPointer, disableScroll } from "../core/input"
import { DEFAULT_CONFIG } from "../config"

interface FallingFruit {
  mesh: THREE.Group
  type: ItemType
  score: number
  speed: number
  rotSpeed: THREE.Vector3
  active: boolean
}

interface Particle {
  mesh: THREE.Mesh
  velocity: THREE.Vector3
  life: number
  maxLife: number
}

export class Game3D {
  private readonly container: HTMLDivElement
  private readonly config: GameConfig
  private readonly audio: AudioManager
  private readonly stateMachine: StateMachine

  private scene!: THREE.Scene
  private camera!: THREE.PerspectiveCamera
  private renderer!: THREE.WebGLRenderer
  private composer!: EffectComposer
  private bloomPass!: UnrealBloomPass

  private basket!: THREE.Group
  private cartWheels: THREE.Mesh[] = []
  private clouds: THREE.Group[] = []
  private skyShaderMat!: THREE.ShaderMaterial
  private targetBasketX = 0
  private readonly playWidth = 10
  private readonly spawnY = 9
  private readonly basketY = -5.5
  private readonly basketRadius = 1.35

  private fruits: FallingFruit[] = []
  private customTemplates: Array<{ name: string; scene: THREE.Group; score: number }> = []
  private particles: Particle[] = []
  private readonly particleGeo = new THREE.SphereGeometry(0.12, 8, 8)

  private score = 0
  private lives = 3
  private remainingTime = 120
  private lastSpawn = 0
  private lastFrameTime = 0
  private animFrameId = 0

  private uiScore!: HTMLDivElement
  private uiHighScore!: HTMLDivElement
  private uiLives!: HTMLDivElement
  private uiStartScreen!: HTMLDivElement
  private uiGameOver!: HTMLDivElement
  private uiRestartBtn!: HTMLButtonElement

  constructor(container: HTMLDivElement, config: GameConfig = DEFAULT_CONFIG) {
    this.container = container
    this.config = config
    this.audio = new AudioManager()
    this.stateMachine = new StateMachine(GameState.Idle, 15000)

    enableKioskPointer()
    disableScroll()

    this.initThree()
    this.initUI()
    this.initEvents()
    void this.loadCustomObjects()

    this.stateMachine.onEnterState(GameState.Playing, () => this.onPlayingEnter())
    this.stateMachine.onEnterState(GameState.Gameover, () => this.onGameoverEnter())
    this.stateMachine.onEnterState(GameState.AutoReset, () => this.onAutoResetEnter())

    this.renderOnce()
  }

  private initThree(): void {
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x16213e)
    this.scene.fog = new THREE.Fog(0x16213e, 18, 38)

    const width = window.innerWidth
    const height = window.innerHeight
    this.camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100)
    this.camera.position.set(0, 1.5, 16)
    this.camera.lookAt(0, 0.5, 0)

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" })
    this.renderer.setSize(width, height)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.15
    this.container.appendChild(this.renderer.domElement)

    // Post-processing Bloom
    this.composer = new EffectComposer(this.renderer)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.35, 0.4, 0.85)
    this.composer.addPass(this.bloomPass)
    this.composer.addPass(new OutputPass())

    // Lighting (Warm Sun + Sky Fill + Rim Light)
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.85)
    this.scene.add(hemi)

    const dirLight = new THREE.DirectionalLight(0xfff3d6, 1.8)
    dirLight.position.set(7, 15, 11)
    dirLight.castShadow = true
    dirLight.shadow.mapSize.set(2048, 2048)
    dirLight.shadow.camera.left = -12
    dirLight.shadow.camera.right = 12
    dirLight.shadow.camera.top = 14
    dirLight.shadow.camera.bottom = -10
    dirLight.shadow.bias = -0.0005
    this.scene.add(dirLight)

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.6)
    rimLight.position.set(-8, 6, -10)
    this.scene.add(rimLight)

    // Animated ShaderMaterial Sky Backdrop
    const skyGeo = new THREE.PlaneGeometry(60, 40)
    this.skyShaderMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uTopColor: { value: new THREE.Color(0x0f172a) },
        uBottomColor: { value: new THREE.Color(0x1e3a8a) },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uTopColor;
        uniform vec3 uBottomColor;
        varying vec2 vUv;
        void main() {
          float wave = sin(vUv.x * 6.0 + uTime * 0.8) * 0.03;
          float t = clamp(vUv.y + wave, 0.0, 1.0);
          vec3 col = mix(uBottomColor, uTopColor, t);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      depthWrite: false,
    })
    const skyMesh = new THREE.Mesh(skyGeo, this.skyShaderMat)
    skyMesh.position.set(0, 4, -12)
    this.scene.add(skyMesh)

    // Procedural Grass Ground
    const groundCanvas = document.createElement("canvas")
    groundCanvas.width = 256
    groundCanvas.height = 256
    const gctx = groundCanvas.getContext("2d")!
    gctx.fillStyle = "#2d5a3c"
    gctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 1200; i++) {
      gctx.fillStyle = i % 2 === 0 ? "#366b47" : "#244930"
      gctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 6)
    }
    const groundTex = new THREE.CanvasTexture(groundCanvas)
    groundTex.wrapS = THREE.RepeatWrapping
    groundTex.wrapT = THREE.RepeatWrapping
    groundTex.repeat.set(8, 4)

    const groundGeo = new THREE.PlaneGeometry(50, 28)
    const groundMat = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.92, metalness: 0.02 })
    const ground = new THREE.Mesh(groundGeo, groundMat)
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -6.8
    ground.receiveShadow = true
    this.scene.add(ground)

    // Drifting 3D Clouds
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95 })
    for (let i = 0; i < 4; i++) {
      const cloud = new THREE.Group()
      const p1 = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 12), cloudMat)
      const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 12), cloudMat)
      p2.position.set(0.95, -0.15, 0)
      const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 12), cloudMat)
      p3.position.set(-0.9, -0.2, 0)
      cloud.add(p1, p2, p3)
      cloud.position.set(-10 + i * 7, 6.5 + (i % 2) * 1.5, -8 - i * 1.2)
      this.scene.add(cloud)
      this.clouds.push(cloud)
    }

    // Basket
    this.basket = this.createBasket()
    this.basket.position.set(0, this.basketY, 0)
    this.scene.add(this.basket)
  }

  private createBasket(): THREE.Group {
    const group = new THREE.Group()
    this.cartWheels = []

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.75 })
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.6 })
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x2d3748, roughness: 0.5, metalness: 0.2 })
    const hubMat = new THREE.MeshStandardMaterial({ color: 0xf6ad55, roughness: 0.4, metalness: 0.4 })

    // Cart base
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.25, 1.5), woodMat)
    base.position.y = -0.25
    base.castShadow = true
    base.receiveShadow = true
    group.add(base)

    // Side & front/back walls
    const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.75, 1.5), trimMat)
    wallLeft.position.set(-1.17, 0.2, 0)
    wallLeft.castShadow = true
    const wallRight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.75, 1.5), trimMat)
    wallRight.position.set(1.17, 0.2, 0)
    wallRight.castShadow = true
    const wallBack = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.75, 0.16), woodMat)
    wallBack.position.set(0, 0.2, -0.67)
    wallBack.castShadow = true
    const wallFront = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.6, 0.16), woodMat)
    wallFront.position.set(0, 0.12, 0.67)
    wallFront.castShadow = true
    group.add(wallLeft, wallRight, wallBack, wallFront)

    // 4 Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.18, 16)
    const hubGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.22, 10)
    const wheelPositions: [number, number, number][] = [
      [-0.85, -0.52, 0.78],
      [0.85, -0.52, 0.78],
      [-0.85, -0.52, -0.78],
      [0.85, -0.52, -0.78],
    ]
    for (const [wx, wy, wz] of wheelPositions) {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat)
      wheel.rotation.x = Math.PI / 2
      wheel.position.set(wx, wy, wz)
      wheel.castShadow = true
      const hub = new THREE.Mesh(hubGeo, hubMat)
      wheel.add(hub)
      group.add(wheel)
      this.cartWheels.push(wheel)
    }

    return group
  }

  private createFruitMesh(type: ItemType): THREE.Group {
    const group = new THREE.Group()
    const color = this.config.colors[type] ?? 0xff4444
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.08 })
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x4caf50, roughness: 0.6 })
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.8 })

    if (type === "apple") {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 16), mat)
      body.scale.set(1, 0.92, 1)
      body.castShadow = true
      group.add(body)

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), stemMat)
      stem.position.y = 0.55
      group.add(stem)

      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), leafMat)
      leaf.scale.set(1.5, 0.4, 0.8)
      leaf.position.set(0.18, 0.58, 0)
      group.add(leaf)
    } else if (type === "banana") {
      const bananaMat = new THREE.MeshStandardMaterial({ color: 0xffe135, roughness: 0.4 })
      const body = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.16, 10, 18, Math.PI * 0.85), bananaMat)
      body.rotation.z = -Math.PI * 0.25
      body.castShadow = true
      group.add(body)
    } else if (type === "cherry") {
      const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 14), mat)
      c1.position.set(-0.28, -0.15, 0)
      c1.castShadow = true
      const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 14), mat)
      c2.position.set(0.28, -0.2, 0)
      c2.castShadow = true
      group.add(c1, c2)

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8), leafMat)
      stem.position.set(0, 0.25, 0)
      group.add(stem)
    } else if (type === "orange") {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 18), mat)
      body.castShadow = true
      group.add(body)

      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), leafMat)
      leaf.scale.set(1.4, 0.35, 0.8)
      leaf.position.set(0.12, 0.56, 0)
      group.add(leaf)
    } else {
      // pineapple
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.95, 12), mat)
      body.castShadow = true
      group.add(body)

      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.55, 6), leafMat)
      crown.position.y = 0.72
      group.add(crown)
    }

    return group
  }

  private initUI(): void {
    const hudStyle = "position:absolute;color:#fff;font-family:sans-serif;text-shadow:0 2px 6px rgba(0,0,0,0.8);pointer-events:none;z-index:5;"

    this.uiScore = document.createElement("div")
    this.uiScore.style.cssText = `${hudStyle}left:20px;top:20px;font-size:24px;font-weight:bold;`
    this.uiScore.innerText = `Score: ${this.score}`
    document.body.appendChild(this.uiScore)

    this.uiHighScore = document.createElement("div")
    this.uiHighScore.style.cssText = `${hudStyle}right:20px;top:20px;font-size:20px;color:#ffd700;font-weight:bold;`
    this.uiHighScore.innerText = `High: ${GameStorage.getHighScore()}`
    document.body.appendChild(this.uiHighScore)

    this.uiLives = document.createElement("div")
    this.uiLives.style.cssText = `${hudStyle}left:20px;top:56px;font-size:20px;`
    this.uiLives.innerText = `Lives: ${this.lives} | Time: ${this.remainingTime}s`
    document.body.appendChild(this.uiLives)

    this.uiStartScreen = document.createElement("div")
    this.uiStartScreen.style.cssText =
      "position:absolute;inset:0;background:rgba(22,33,62,0.88);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;z-index:10;cursor:pointer;"
    this.uiStartScreen.innerHTML = `
      <div style="font-size:46px;color:#fff;font-weight:bold;">Fruit Catcher 3D</div>
      <div style="font-size:20px;color:#cbd5e1;">Touch or click to start</div>
    `
    this.uiStartScreen.addEventListener("pointerdown", () => this.handleStartOrRestart())
    document.body.appendChild(this.uiStartScreen)

    this.uiGameOver = document.createElement("div")
    this.uiGameOver.style.cssText =
      "position:absolute;inset:0;background:rgba(0,0,0,0.82);display:none;flex-direction:column;align-items:center;justify-content:center;gap:18px;z-index:10;"
    this.uiGameOver.innerHTML = `
      <div style="font-size:44px;color:#fff;font-weight:bold;">Game Over</div>
      <div style="font-size:24px;color:#ffd700;" id="finalScore3D">Final Score: 0</div>
      <button style="font-size:20px;padding:12px 28px;background:#ffd700;color:#000;border:none;border-radius:8px;cursor:pointer;font-weight:bold;">Restart</button>
    `
    document.body.appendChild(this.uiGameOver)

    this.uiRestartBtn = this.uiGameOver.querySelector("button") as HTMLButtonElement
    this.uiRestartBtn.addEventListener("click", () => this.restart())
  }

  private initEvents(): void {
    const updatePointerX = (clientX: number) => {
      if (this.stateMachine.getCurrent() !== GameState.Playing) return
      const normX = (clientX / window.innerWidth) * 2 - 1
      this.targetBasketX = THREE.MathUtils.clamp(normX * (this.playWidth / 2), -this.playWidth / 2 + 0.8, this.playWidth / 2 - 0.8)
    }

    window.addEventListener("pointerdown", (e) => updatePointerX(e.clientX))
    window.addEventListener("pointermove", (e) => updatePointerX(e.clientX))

    window.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        this.targetBasketX = Math.max(-this.playWidth / 2 + 0.8, this.targetBasketX - 1.0)
      } else if (e.key === "ArrowRight") {
        this.targetBasketX = Math.min(this.playWidth / 2 - 0.8, this.targetBasketX + 1.0)
      } else if (e.key === "Enter" || e.key === " ") {
        this.handleStartOrRestart()
      }
    })

    window.addEventListener("resize", () => {
      const w = window.innerWidth
      const h = window.innerHeight
      this.camera.aspect = w / h
      this.camera.updateProjectionMatrix()
      this.renderer.setSize(w, h)
      this.composer.setSize(w, h)
    })
  }

  private onPlayingEnter(): void {
    this.uiStartScreen.style.display = "none"
    this.audio.playStart()
    this.lastSpawn = performance.now()
    this.lastFrameTime = performance.now()
    this.startLoop()
  }

  private onGameoverEnter(): void {
    this.stopLoop()
    this.audio.playGameOver()
    this.uiGameOver.style.display = "flex"
    const scoreEl = this.uiGameOver.querySelector("#finalScore3D")
    if (scoreEl) scoreEl.textContent = `Final Score: ${this.score}`

    const high = GameStorage.getHighScore()
    if (this.score > high) {
      GameStorage.setHighScore(this.score)
      this.uiHighScore.innerText = `High: ${this.score}`
    }
  }

  private onAutoResetEnter(): void {
    this.restart()
  }

  private startLoop(): void {
    this.stopLoop()
    const tick = (now: number) => {
      const delta = Math.min((now - this.lastFrameTime) / 1000, 0.1)
      this.lastFrameTime = now
      this.update(delta, now)
      this.composer.render()
      this.animFrameId = requestAnimationFrame(tick)
    }
    this.animFrameId = requestAnimationFrame(tick)
  }

  private stopLoop(): void {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId)
      this.animFrameId = 0
    }
  }

  private renderOnce(): void {
    this.composer.render()
  }

  private async loadCustomObjects(): Promise<void> {
    try {
      const res = await fetch("/assets/objects/manifest.json")
      if (!res.ok) return
      const data = (await res.json()) as {
        objects?: Array<{ name: string; file: string; score?: number; scale?: number }>
      }
      if (!data.objects || data.objects.length === 0) return

      const loader = new GLTFLoader()
      for (const entry of data.objects) {
        try {
          const gltf = await loader.loadAsync(`/assets/objects/${entry.file}`)
          const model = gltf.scene
          const s = entry.scale ?? 1
          model.scale.setScalar(s)
          model.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              child.castShadow = true
              child.receiveShadow = true
            }
          })
          this.customTemplates.push({
            name: entry.name,
            scene: model,
            score: entry.score ?? 20,
          })
        } catch (err) {
          console.warn(`Failed to load custom object ${entry.file}:`, err)
        }
      }
    } catch {
      // Fallback to built-in 3D fruits
    }
  }

  private spawnFruit(): void {
    if (this.customTemplates.length > 0) {
      const tpl = this.customTemplates[Math.floor(Math.random() * this.customTemplates.length)]
      const mesh = tpl.scene.clone(true)
      const x = (Math.random() - 0.5) * (this.playWidth - 1.6)
      mesh.position.set(x, this.spawnY, 0)
      this.scene.add(mesh)

      this.fruits.push({
        mesh,
        type: "apple",
        score: tpl.score,
        speed: 3.8 + Math.random() * 2.5,
        rotSpeed: new THREE.Vector3(Math.random() * 2, Math.random() * 2, Math.random() * 2),
        active: true,
      })
      return
    }

    const types = Object.keys(this.config.pointsPerItem) as ItemType[]
    const type = types[Math.floor(Math.random() * types.length)]
    const mesh = this.createFruitMesh(type)
    const x = (Math.random() - 0.5) * (this.playWidth - 1.6)
    mesh.position.set(x, this.spawnY, 0)
    this.scene.add(mesh)

    this.fruits.push({
      mesh,
      type,
      score: this.config.pointsPerItem[type] ?? 10,
      speed: 3.8 + Math.random() * 2.5,
      rotSpeed: new THREE.Vector3(Math.random() * 2, Math.random() * 2, Math.random() * 2),
      active: true,
    })
  }

  private spawnParticles(pos: THREE.Vector3, color: number): void {
    const mat = new THREE.MeshBasicMaterial({ color })
    const pixelGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18)
    for (let i = 0; i < 14; i++) {
      const mesh = new THREE.Mesh(pixelGeo, mat)
      mesh.position.copy(pos)
      this.scene.add(mesh)
      this.particles.push({
        mesh,
        velocity: new THREE.Vector3((Math.random() - 0.5) * 8, Math.random() * 5 + 1.5, (Math.random() - 0.5) * 5),
        life: 0.55,
        maxLife: 0.55,
      })
    }
  }

  private update(delta: number, now: number): void {
    this.skyShaderMat.uniforms.uTime.value = now * 0.001
    for (const c of this.clouds) {
      c.position.x += 0.35 * delta
      if (c.position.x > 16) c.position.x = -16
    }
    this.remainingTime -= delta
    if (this.remainingTime <= 0) {
      this.remainingTime = 0
      this.stateMachine.setState(GameState.Gameover)
      return
    }

    // Smooth cart movement + wheel spin + subtle tilt
    const prevX = this.basket.position.x
    this.basket.position.x = THREE.MathUtils.lerp(prevX, this.targetBasketX, 0.18)
    const dxMove = this.basket.position.x - prevX
    this.basket.rotation.z = THREE.MathUtils.clamp(-dxMove * 0.35, -0.2, 0.2)
    for (const w of this.cartWheels) {
      w.rotation.y -= dxMove * 2.5
    }

    // Spawn fruits
    if (now - this.lastSpawn > this.config.spawnInterval) {
      this.spawnFruit()
      this.lastSpawn = now
    }

    // Update fruits
    for (let i = this.fruits.length - 1; i >= 0; i--) {
      const f = this.fruits[i]
      f.mesh.position.y -= f.speed * delta
      f.mesh.rotation.x += f.rotSpeed.x * delta
      f.mesh.rotation.y += f.rotSpeed.y * delta

      // Catch check
      const dx = Math.abs(f.mesh.position.x - this.basket.position.x)
      const dy = Math.abs(f.mesh.position.y - (this.basketY + 0.5))
      if (dx < this.basketRadius && dy < 0.85) {
        this.score += f.score
        this.audio.playCatch()
        this.spawnParticles(f.mesh.position, this.config.colors[f.type] ?? 0xffffff)
        this.scene.remove(f.mesh)
        this.fruits.splice(i, 1)

        const high = GameStorage.getHighScore()
        if (this.score > high) {
          GameStorage.setHighScore(this.score)
          this.uiHighScore.innerText = `High: ${this.score}`
        }
        continue
      }

      // Missed check
      if (f.mesh.position.y < -7.2) {
        this.scene.remove(f.mesh)
        this.fruits.splice(i, 1)
        this.lives = Math.max(0, this.lives - 1)
        this.audio.playMiss()
        if (this.lives <= 0) {
          this.uiLives.innerText = `Lives: 0 | Time: ${Math.ceil(this.remainingTime)}s`
          this.stateMachine.setState(GameState.Gameover)
          return
        }
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]
      p.life -= delta
      p.velocity.y -= 9.8 * delta
      p.mesh.position.addScaledVector(p.velocity, delta)
      const s = Math.max(0.01, p.life / p.maxLife)
      p.mesh.scale.setScalar(s)
      if (p.life <= 0) {
        this.scene.remove(p.mesh)
        this.particles.splice(i, 1)
      }
    }

    this.uiScore.innerText = `Score: ${this.score}`
    this.uiLives.innerText = `Lives: ${this.lives} | Time: ${Math.ceil(this.remainingTime)}s`
  }

  restart(): void {
    for (const f of this.fruits) this.scene.remove(f.mesh)
    this.fruits = []
    for (const p of this.particles) this.scene.remove(p.mesh)
    this.particles = []

    this.score = 0
    this.lives = this.config.livesStart
    this.remainingTime = this.config.timeLimit
    this.uiScore.innerText = `Score: ${this.score}`
    this.uiLives.innerText = `Lives: ${this.lives} | Time: ${this.remainingTime}s`
    this.uiGameOver.style.display = "none"
    this.uiStartScreen.style.display = "flex"
    this.stateMachine.setState(GameState.Idle)
    this.renderOnce()
  }

  handleStartOrRestart(): void {
    const cur = this.stateMachine.getCurrent()
    if (cur === GameState.Idle || cur === GameState.AutoReset) {
      this.stateMachine.setState(GameState.Playing)
    }
  }
}
