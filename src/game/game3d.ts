import * as THREE from "three"
import { GameConfig, GameState, ItemType } from "../types"
import { AudioManager } from "../core/audio"
import { GameStorage } from "../core/storage"
import { StateMachine } from "../core/stateMachine"
import { enableKioskPointer, disableScroll } from "../core/input"
import { DEFAULT_CONFIG } from "../config"
import { detectDefaultQuality, getQualityPreset, QualityPreset, QualityTier } from "../render/quality"
import { createRenderer, RendererHandle } from "../render/renderer"
import { PostProcessPipeline } from "../render/composer"
import { createGoldenHourSky, SkyHandle } from "../scene/sky"
import { createSceneLights, LightsHandle } from "../scene/lights"
import { createGroundAndEnvironment, GroundHandle } from "../scene/ground"
import { CustomObjectTemplate, loadBioreObjectTemplates } from "../assets/loaders"
import { VfxManager } from "../vfx/particles"
import { GameHUD } from "../ui/hud"

interface FallingItem {
  mesh: THREE.Group
  type: ItemType
  score: number
  speed: number
  rotSpeed: THREE.Vector3
  color: number
  isBomb?: boolean
}

export class Game3D {
  private readonly config: GameConfig
  private readonly audio: AudioManager
  private readonly stateMachine: StateMachine

  private readonly scene: THREE.Scene
  private readonly camera: THREE.PerspectiveCamera
  private readonly baseCamPos = new THREE.Vector3(0, 1.2, 16.5)
  private readonly rendererHandle: RendererHandle
  private readonly composer: PostProcessPipeline
  private readonly skyHandle: SkyHandle
  private readonly lightsHandle: LightsHandle
  private readonly groundHandle: GroundHandle
  private readonly vfx: VfxManager
  private readonly hud: GameHUD

  private preset: QualityPreset
  private cart!: THREE.Group
  private cartWheels: THREE.Mesh[] = []
  private cartHands: THREE.Group[] = []
  private targetCartX = 0
  private readonly playWidth = 10
  private readonly spawnY = 9
  private readonly cartY = -5.5
  private readonly cartRadius = 1.35

  private items: FallingItem[] = []
  private customTemplates: CustomObjectTemplate[] = []

  private score = 0
  private lives: number
  private remainingTime: number
  private lastSpawn = 0
  private lastFrameTime = 0
  private animFrameId = 0
  private isPaused = false
  private fpsFrames = 0
  private fpsTimer = 0

  constructor(container: HTMLDivElement, config: GameConfig = DEFAULT_CONFIG) {
    this.config = config
    this.lives = config.livesStart
    this.remainingTime = config.timeLimit
    this.audio = new AudioManager()
    this.stateMachine = new StateMachine(GameState.Idle, 15000)

    enableKioskPointer()
    disableScroll()

    const defaultTier = detectDefaultQuality()
    this.preset = getQualityPreset(defaultTier)

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 200)
    this.camera.position.copy(this.baseCamPos)
    this.camera.lookAt(0, 0.2, 0)

    this.rendererHandle = createRenderer(
      container,
      this.preset,
      (hidden) => {
        this.isPaused = hidden
        if (!hidden) this.lastFrameTime = performance.now()
      },
      () => {
        this.isPaused = true
      },
      () => {
        this.isPaused = false
        this.lastFrameTime = performance.now()
      },
    )

    this.composer = new PostProcessPipeline(this.rendererHandle.renderer, this.scene, this.camera, this.preset)
    this.skyHandle = createGoldenHourSky(this.scene, this.rendererHandle.renderer)
    this.lightsHandle = createSceneLights(this.scene, this.preset)
    this.groundHandle = createGroundAndEnvironment(this.scene, this.preset)
    this.vfx = new VfxManager(this.scene)

    this.cart = this.createCart()
    this.cart.position.set(0, this.cartY, 0)
    this.scene.add(this.cart)

    this.hud = new GameHUD(
      defaultTier,
      () => this.handleStartOrRestart(),
      () => this.restart(),
      (tier) => this.setQuality(tier),
    )
    this.hud.setHighScore(GameStorage.getHighScore())
    this.hud.setLivesAndTime(this.lives, this.remainingTime)

    this.initEvents()
    void loadBioreObjectTemplates().then((tpls) => {
      this.customTemplates = tpls
    })

    this.stateMachine.onEnterState(GameState.Playing, () => this.onPlayingEnter())
    this.stateMachine.onEnterState(GameState.Gameover, () => this.onGameoverEnter())
    this.stateMachine.onEnterState(GameState.AutoReset, () => this.restart())

    this.composer.render(0)
  }

  private setQuality(tier: QualityTier): void {
    this.preset = getQualityPreset(tier)
    this.rendererHandle.applyQuality(this.preset)
    this.composer.applyQuality(this.preset)
    this.lightsHandle.applyQuality(this.preset)
    this.groundHandle.applyQuality(this.preset)
  }

  private createCart(): THREE.Group {
    const group = new THREE.Group()
    this.cartWheels = []
    this.cartHands = []

    const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x1b7f79, roughness: 0.28, metalness: 0.08, clearcoat: 0.8, clearcoatRoughness: 0.2 })
    const trimMat = new THREE.MeshPhysicalMaterial({ color: 0xf0fdfa, roughness: 0.35, metalness: 0.05, clearcoat: 0.5 })
    const innerMat = new THREE.MeshStandardMaterial({ color: 0xe6fffa, roughness: 0.7 })
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7, metalness: 0.15 })
    const hubMat = new THREE.MeshStandardMaterial({ color: 0x5eead4, roughness: 0.25, metalness: 0.7 })
    const skinMat = new THREE.MeshPhysicalMaterial({ color: 0xf1c27d, roughness: 0.55, clearcoat: 0.15 })

    const shell = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.2, 0.85, 24, 1, true), bodyMat)
    shell.position.y = 0.05
    shell.castShadow = true
    shell.receiveShadow = true
    group.add(shell)

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 0.12, 24), innerMat)
    base.position.y = -0.34
    base.receiveShadow = true
    group.add(base)

    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.09, 12, 32), trimMat)
    rim.rotation.x = Math.PI / 2
    rim.position.y = 0.48
    rim.castShadow = true
    group.add(rim)

    const lip = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.05, 10, 28), trimMat)
    lip.rotation.x = Math.PI / 2
    lip.position.y = -0.28
    group.add(lip)

    const logoMat = new THREE.MeshStandardMaterial({ color: 0x99f6e4, emissive: 0x134e4a, emissiveIntensity: 0.25, roughness: 0.4 })
    const logo = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.04), logoMat)
    logo.position.set(0, 0.05, 1.3)
    logo.castShadow = true
    group.add(logo)

    const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.14, 16)
    const hubGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.18, 10)
    const wheelPositions: [number, number, number][] = [
      [-0.75, -0.52, 0.72],
      [0.75, -0.52, 0.72],
      [-0.75, -0.52, -0.72],
      [0.75, -0.52, -0.72],
    ]
    for (const [wx, wy, wz] of wheelPositions) {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat)
      wheel.rotation.x = Math.PI / 2
      wheel.position.set(wx, wy, wz)
      wheel.castShadow = true
      wheel.add(new THREE.Mesh(hubGeo, hubMat))
      group.add(wheel)
      this.cartWheels.push(wheel)
    }

    const makeHand = (side: 1 | -1) => {
      const hand = new THREE.Group()
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.55, 4, 8), skinMat)
      arm.rotation.z = side * 0.55
      arm.rotation.x = Math.PI * 0.15
      arm.position.set(side * 1.62, 0.25, 0.15)
      arm.castShadow = true
      hand.add(arm)

      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.32), skinMat)
      palm.position.set(side * 1.82, 0.45, 0.45)
      palm.rotation.y = side * -0.3
      palm.castShadow = true
      hand.add(palm)

      const fingerGeo = new THREE.CapsuleGeometry(0.035, 0.16, 3, 6)
      for (let i = 0; i < 4; i++) {
        const finger = new THREE.Mesh(fingerGeo, skinMat)
        finger.rotation.x = -Math.PI / 2.2
        finger.position.set(side * (1.73 + i * 0.055), 0.5, 0.68 - i * 0.03)
        finger.castShadow = true
        hand.add(finger)
      }
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.14, 3, 6), skinMat)
      thumb.rotation.z = side * 0.8
      thumb.rotation.x = -Math.PI / 3
      thumb.position.set(side * 1.66, 0.43, 0.55)
      thumb.castShadow = true
      hand.add(thumb)

      hand.userData.side = side
      hand.userData.baseY = hand.position.y
      this.cartHands.push(hand)
      group.add(hand)
    }
    makeHand(-1)
    makeHand(1)

    return group
  }

  private createFruitMesh(type: ItemType): THREE.Group {
    const group = new THREE.Group()
    const color = this.config.colors[type] ?? 0xff4444
    const mat = new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.2,
      metalness: 0.04,
      clearcoat: 0.7,
      clearcoatRoughness: 0.15,
      sheen: 0.3,
    })
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x4caf50, roughness: 0.6 })
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.8 })

    if (type === "apple") {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 18), mat)
      body.scale.set(1, 0.92, 1)
      body.castShadow = true
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), stemMat)
      stem.position.y = 0.55
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), leafMat)
      leaf.scale.set(1.5, 0.4, 0.8)
      leaf.position.set(0.18, 0.58, 0)
      group.add(body, stem, leaf)
    } else if (type === "banana") {
      const bMat = new THREE.MeshPhysicalMaterial({ color: 0xffe135, roughness: 0.3, clearcoat: 0.4 })
      const body = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.16, 10, 18, Math.PI * 0.85), bMat)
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
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8), leafMat)
      stem.position.set(0, 0.25, 0)
      group.add(c1, c2, stem)
    } else if (type === "orange") {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 18), mat)
      body.castShadow = true
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), leafMat)
      leaf.scale.set(1.4, 0.35, 0.8)
      leaf.position.set(0.12, 0.56, 0)
      group.add(body, leaf)
    } else {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.95, 12), mat)
      body.castShadow = true
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.55, 6), leafMat)
      crown.position.y = 0.72
      group.add(body, crown)
    }

    return group
  }

  private initEvents(): void {
    const updatePointerX = (clientX: number) => {
      if (this.stateMachine.getCurrent() !== GameState.Playing) return
      const normX = (clientX / window.innerWidth) * 2 - 1
      this.targetCartX = THREE.MathUtils.clamp(normX * (this.playWidth / 2), -this.playWidth / 2 + 0.8, this.playWidth / 2 - 0.8)
    }

    window.addEventListener("pointerdown", (e) => updatePointerX(e.clientX))
    window.addEventListener("pointermove", (e) => updatePointerX(e.clientX))

    window.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        this.targetCartX = Math.max(-this.playWidth / 2 + 0.8, this.targetCartX - 1.0)
      } else if (e.key === "ArrowRight") {
        this.targetCartX = Math.min(this.playWidth / 2 - 0.8, this.targetCartX + 1.0)
      } else if (e.key === "Enter" || e.key === " ") {
        this.handleStartOrRestart()
      }
    })

    window.addEventListener("resize", () => {
      const w = window.innerWidth
      const h = window.innerHeight
      this.camera.aspect = w / h
      this.camera.updateProjectionMatrix()
      this.rendererHandle.applyQuality(this.preset)
      this.composer.setSize(w, h)
    })
  }

  private onPlayingEnter(): void {
    this.hud.hideOverlays()
    this.audio.playStart()
    this.lastSpawn = performance.now()
    this.lastFrameTime = performance.now()
    this.startLoop()
  }

  private onGameoverEnter(): void {
    this.stopLoop()
    this.audio.playGameOver()
    this.hud.showGameOver(this.score)

    const high = GameStorage.getHighScore()
    if (this.score > high) {
      GameStorage.setHighScore(this.score)
      this.hud.setHighScore(this.score)
    }
  }

  private startLoop(): void {
    this.stopLoop()
    const tick = (now: number) => {
      this.animFrameId = requestAnimationFrame(tick)
      if (this.isPaused) return

      const delta = Math.min((now - this.lastFrameTime) / 1000, 0.1)
      this.lastFrameTime = now

      this.fpsFrames++
      this.fpsTimer += delta
      if (this.fpsTimer >= 0.5) {
        this.hud.setFps(Math.round(this.fpsFrames / this.fpsTimer))
        this.fpsFrames = 0
        this.fpsTimer = 0
      }

      this.update(delta, now)
      this.composer.render(delta)
    }
    this.animFrameId = requestAnimationFrame(tick)
  }

  private stopLoop(): void {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId)
      this.animFrameId = 0
    }
  }

  private createBombMesh(): THREE.Group {
    const group = new THREE.Group()
    const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.85, clearcoat: 0.4 })
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 18), bodyMat)
    body.castShadow = true

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.2, 12),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.4 }),
    )
    cap.position.y = 0.55

    const fuse = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xff3b30 }),
    )
    fuse.position.set(0.08, 0.74, 0)

    group.add(body, cap, fuse)
    return group
  }

  private spawnItem(): void {
    const x = (Math.random() - 0.5) * (this.playWidth - 1.6)

    // 15% chance to spawn a bomb
    if (Math.random() < 0.15) {
      const mesh = this.createBombMesh()
      mesh.position.set(x, this.spawnY, 0)
      this.scene.add(mesh)
      this.items.push({
        mesh,
        type: "apple",
        score: 0,
        speed: 4.2 + Math.random() * 2.5,
        rotSpeed: new THREE.Vector3(Math.random() * 2, Math.random() * 2, Math.random() * 2),
        color: 0xff3b30,
        isBomb: true,
      })
      return
    }
    if (this.customTemplates.length > 0) {
      const tpl = this.customTemplates[Math.floor(Math.random() * this.customTemplates.length)]
      if (tpl) {
        const mesh = tpl.scene.clone(true)
        mesh.position.set(x, this.spawnY, 0)
        this.scene.add(mesh)
        this.items.push({
          mesh,
          type: "apple",
          score: tpl.score,
          speed: 3.8 + Math.random() * 2.5,
          rotSpeed: new THREE.Vector3(Math.random() * 2, Math.random() * 2, Math.random() * 2),
          color: 0xffffff,
        })
        return
      }
    }

    const types = Object.keys(this.config.pointsPerItem) as ItemType[]
    const type = types[Math.floor(Math.random() * types.length)] ?? "apple"
    const mesh = this.createFruitMesh(type)
    mesh.position.set(x, this.spawnY, 0)
    this.scene.add(mesh)

    this.items.push({
      mesh,
      type,
      score: this.config.pointsPerItem[type] ?? 10,
      speed: 3.8 + Math.random() * 2.5,
      rotSpeed: new THREE.Vector3(Math.random() * 2, Math.random() * 2, Math.random() * 2),
      color: this.config.colors[type] ?? 0xffffff,
    })
  }

  private update(delta: number, now: number): void {
    this.skyHandle.update(delta)
    this.groundHandle.update(now * 0.001)

    this.remainingTime -= delta
    if (this.remainingTime <= 0) {
      this.remainingTime = 0
      this.stateMachine.setState(GameState.Gameover)
      return
    }

    const prevX = this.cart.position.x
    this.cart.position.x = THREE.MathUtils.lerp(prevX, this.targetCartX, 0.18)
    const dxMove = this.cart.position.x - prevX
    this.cart.rotation.z = THREE.MathUtils.clamp(-dxMove * 0.35, -0.2, 0.2)
    for (const w of this.cartWheels) {
      w.rotation.y -= dxMove * 2.5
    }
    for (const hand of this.cartHands) {
      const side = (hand.userData.side as number) || 1
      const baseY = (hand.userData.baseY as number) || 0
      hand.position.y = baseY + Math.sin(now * 0.004 + side) * 0.03
      hand.rotation.z = THREE.MathUtils.clamp(-dxMove * 0.8 * side, -0.35, 0.35)
      hand.rotation.x = Math.sin(now * 0.003 + side * 0.5) * 0.06
    }

    if (now - this.lastSpawn > this.config.spawnInterval) {
      this.spawnItem()
      this.lastSpawn = now
    }

    for (let i = this.items.length - 1; i >= 0; i--) {
      const f = this.items[i]
      if (!f) continue
      f.mesh.position.y -= f.speed * delta
      f.mesh.rotation.x += f.rotSpeed.x * delta
      f.mesh.rotation.y += f.rotSpeed.y * delta

      const dx = Math.abs(f.mesh.position.x - this.cart.position.x)
      const dy = Math.abs(f.mesh.position.y - (this.cartY + 0.5))
      if (dx < this.cartRadius && dy < 0.85) {
        this.scene.remove(f.mesh)
        this.items.splice(i, 1)

        if (f.isBomb) {
          this.lives = Math.max(0, this.lives - 1)
          this.audio.playMiss()
          this.vfx.triggerCatchBurst(f.mesh.position, 0xff3b30)
          this.composer.pulseBloom()
          if (this.lives <= 0) {
            this.hud.setLivesAndTime(0, this.remainingTime)
            this.stateMachine.setState(GameState.Gameover)
            return
          }
          continue
        }

        this.score += f.score
        this.audio.playCatch()
        this.vfx.triggerCatchBurst(f.mesh.position, f.color)
        this.composer.pulseBloom()

        const high = GameStorage.getHighScore()
        if (this.score > high) {
          GameStorage.setHighScore(this.score)
          this.hud.setHighScore(this.score)
        }
        continue
      }

      if (f.mesh.position.y < -6.8) {
        this.scene.remove(f.mesh)
        this.items.splice(i, 1)
        if (f.isBomb) continue

        this.vfx.triggerMissSplat(f.mesh.position.x, f.color)
        this.lives = Math.max(0, this.lives - 1)
        this.audio.playMiss()
        if (this.lives <= 0) {
          this.hud.setLivesAndTime(0, this.remainingTime)
          this.stateMachine.setState(GameState.Gameover)
          return
        }
      }
    }

    this.vfx.update(delta, this.camera, this.baseCamPos)
    this.hud.setScore(this.score)
    this.hud.setLivesAndTime(this.lives, this.remainingTime)
  }

  restart(): void {
    for (const f of this.items) this.scene.remove(f.mesh)
    this.items = []
    this.vfx.clear()

    this.score = 0
    this.lives = this.config.livesStart
    this.remainingTime = this.config.timeLimit
    this.hud.setScore(this.score)
    this.hud.setLivesAndTime(this.lives, this.remainingTime)
    this.hud.showStart()
    this.stateMachine.setState(GameState.Idle)
    this.composer.render(0)
  }

  handleStartOrRestart(): void {
    const cur = this.stateMachine.getCurrent()
    if (cur === GameState.Idle || cur === GameState.AutoReset) {
      this.stateMachine.setState(GameState.Playing)
    }
  }
}
