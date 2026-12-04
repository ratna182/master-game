import * as THREE from "three"
import { GameConfig, GameState, ItemType } from "../types"
import { AudioManager } from "../core/audio"
import { GameStorage } from "../core/storage"
import { StateMachine } from "../core/stateMachine"
import { enableKioskPointer, disableScroll } from "../core/input"
import { DEFAULT_CONFIG } from "../config"
import { detectDefaultQuality, getQualityPreset, QualityPreset, QualityTier } from "../render/quality"
import { createRenderer, RendererHandle } from "../render/renderer"
import { createBackdrop } from "../scene/sky"
import { createSceneLights, LightsHandle } from "../scene/lights"
import { createGroundAndEnvironment, GroundHandle } from "../scene/ground"
import { VfxManager } from "../vfx/particles"
import { GameHUD } from "../ui/hud"

const BOMB_GEO = {
  body: new THREE.SphereGeometry(0.55, 10, 7),
  cap: new THREE.CylinderGeometry(0.18, 0.22, 0.2, 8),
  band: new THREE.TorusGeometry(0.53, 0.035, 6, 16),
  aura: new THREE.TorusGeometry(0.8, 0.022, 6, 24),
  spark: new THREE.SphereGeometry(0.12, 6, 5),
  glow: new THREE.SphereGeometry(0.26, 6, 5),
}

const BOMB_MATS = {
  body: new THREE.MeshLambertMaterial({ color: 0x1e293b, emissive: 0xff2d0f, emissiveIntensity: 0.25, flatShading: true }),
  cap: new THREE.MeshLambertMaterial({ color: 0x475569, flatShading: true }),
  band: new THREE.MeshBasicMaterial({ color: 0xff3b30 }),
  aura: new THREE.MeshBasicMaterial({ color: 0xff5722, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }),
  spark: new THREE.MeshBasicMaterial({ color: 0xfff3b0 }),
  glow: new THREE.MeshBasicMaterial({ color: 0xff8a1f, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }),
}

interface FallingItem {
  mesh: THREE.Group
  type: ItemType
  score: number
  speed: number
  rotSpeed: THREE.Vector3
  color: number
  isBomb?: boolean
  bomb?: BombFx
}

interface BombFx {
  phase: number
  body: THREE.Mesh
  aura: THREE.Mesh
  spark: THREE.Mesh
  glow: THREE.Mesh
}

interface BombBuild {
  group: THREE.Group
  fx: BombFx
}

export class Game3D {
  private readonly config: GameConfig
  private readonly audio: AudioManager
  private readonly stateMachine: StateMachine

  private readonly scene: THREE.Scene
  private readonly camera: THREE.PerspectiveCamera
  private readonly baseCamPos = new THREE.Vector3(0, 1.2, 16.5)
  private readonly rendererHandle: RendererHandle
  private readonly lightsHandle: LightsHandle
  private readonly groundHandle: GroundHandle
  private readonly vfx: VfxManager
  private readonly hud: GameHUD

  private preset: QualityPreset
  private cart!: THREE.Group
  private cartWheels: THREE.Mesh[] = []
  private cartHands: THREE.Group[] = []
  private targetCartX = 0
  private readonly spawnY = 9
  private readonly cartY = -5.5
  private readonly cartRadius = 1.1

  private items: FallingItem[] = []
  private readonly templates = new Map<ItemType, THREE.Group>()

  private score = 0
  private highScore = 0
  private lives: number
  private remainingTime: number
  private lastSpawn = 0
  private lastFrameTime = 0
  private animFrameId = 0
  private isPaused = false
  private fpsFrames = 0
  private fpsTimer = 0

  private get playWidth(): number {
    const halfFov = THREE.MathUtils.degToRad(this.camera.fov / 2)
    const visibleHeight = 2 * Math.tan(halfFov) * this.baseCamPos.z
    return THREE.MathUtils.clamp(visibleHeight * this.camera.aspect - 1.2, 3.6, 10)
  }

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

    createBackdrop(this.scene, this.rendererHandle.renderer, this.camera)
    this.lightsHandle = createSceneLights(this.scene, this.preset)
    this.groundHandle = createGroundAndEnvironment(this.scene, this.preset, this.rendererHandle.renderer, this.camera)
    this.vfx = new VfxManager(this.scene)

    this.cart = this.createCart()
    this.cart.position.set(0, this.cartY, 0)
    this.scene.add(this.cart)

    for (const type of Object.keys(this.config.pointsPerItem) as ItemType[]) {
      this.templates.set(type, this.createFruitMesh(type))
    }

    this.hud = new GameHUD(
      defaultTier,
      () => this.handleStartOrRestart(),
      () => this.restart(),
      (tier) => this.setQuality(tier),
    )
    this.highScore = GameStorage.getHighScore()
    this.hud.setHighScore(this.highScore)
    this.hud.setLivesAndTime(this.lives, this.remainingTime)

    this.initEvents()

    this.stateMachine.onEnterState(GameState.Playing, () => this.onPlayingEnter())
    this.stateMachine.onEnterState(GameState.Gameover, () => this.onGameoverEnter())
    this.stateMachine.onEnterState(GameState.AutoReset, () => this.restart())

    this.rendererHandle.renderer.render(this.scene, this.camera)
  }

  private setQuality(tier: QualityTier): void {
    this.preset = getQualityPreset(tier)
    this.rendererHandle.applyQuality(this.preset)
    this.lightsHandle.applyQuality(this.preset)
    this.groundHandle.applyQuality(this.preset)
  }

  private createCart(): THREE.Group {
    const group = new THREE.Group()
    this.cartWheels = []
    this.cartHands = []

    const basketMat = new THREE.MeshLambertMaterial({ color: 0xc9955b, side: THREE.DoubleSide, flatShading: true })
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x8d6134, flatShading: true })
    const innerMat = new THREE.MeshLambertMaterial({ color: 0x6f4824, flatShading: true })
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x8a5a30, flatShading: true })
    const hubMat = new THREE.MeshLambertMaterial({ color: 0xc9a06a, flatShading: true })
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xe0aa82, flatShading: true })
    const sleeveMat = new THREE.MeshLambertMaterial({ color: 0xe7ded0, flatShading: true })

    const shell = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.18, 0.9, 12, 1, true), basketMat)
    shell.position.y = 0.08
    shell.castShadow = true
    shell.receiveShadow = true
    group.add(shell)

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.1, 12), innerMat)
    base.position.y = -0.37
    base.receiveShadow = true
    group.add(base)

    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.075, 6, 12), darkMat)
    rim.rotation.x = Math.PI / 2
    rim.position.y = 0.53
    rim.castShadow = true
    group.add(rim)

    const label = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.03), darkMat)
    label.position.set(0, 0.1, 1.34)
    group.add(label)

    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.1, 10)
    const hubGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.16, 8)
    const spokeGeo = new THREE.BoxGeometry(0.24, 0.015, 0.045)
    const wheelPositions: [number, number, number][] = [
      [-0.78, -0.5, 0.7],
      [0.78, -0.5, 0.7],
      [-0.78, -0.5, -0.7],
      [0.78, -0.5, -0.7],
    ]
    for (const [wx, wy, wz] of wheelPositions) {
      const wheel = new THREE.Mesh(wheelGeo, woodMat)
      wheel.rotation.x = Math.PI / 2
      wheel.position.set(wx, wy, wz)
      wheel.castShadow = true
      for (let s = 0; s < 6; s++) {
        const spoke = new THREE.Mesh(spokeGeo, hubMat)
        spoke.rotation.y = (s / 6) * Math.PI
        wheel.add(spoke)
      }
      wheel.add(new THREE.Mesh(hubGeo, hubMat))
      group.add(wheel)
      this.cartWheels.push(wheel)
    }

    const makeHand = (side: 1 | -1) => {
      const hand = new THREE.Group()
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.4, 8), sleeveMat)
      sleeve.rotation.z = side * 0.6
      sleeve.position.set(side * 2.05, 0.16, 0.12)
      sleeve.castShadow = true
      hand.add(sleeve)

      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.42, 2, 6), skinMat)
      arm.rotation.z = side * 0.6
      arm.position.set(side * 1.76, 0.3, 0.16)
      arm.castShadow = true
      hand.add(arm)

      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), skinMat)
      palm.scale.set(0.85, 0.55, 1.1)
      palm.position.set(side * 1.6, 0.47, 0.35)
      palm.castShadow = true
      hand.add(palm)

      const fingerGeo = new THREE.CapsuleGeometry(0.035, 0.17, 2, 5)
      for (let i = 0; i < 4; i++) {
        const finger = new THREE.Mesh(fingerGeo, skinMat)
        finger.rotation.x = -Math.PI / 2.4
        finger.rotation.z = side * (0.25 + i * 0.06)
        finger.position.set(side * (1.48 + i * 0.02), 0.54, 0.24 + i * 0.11)
        finger.castShadow = true
        hand.add(finger)
      }
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.14, 2, 5), skinMat)
      thumb.rotation.z = side * 1.0
      thumb.rotation.x = -Math.PI / 3
      thumb.position.set(side * 1.72, 0.5, 0.1)
      thumb.castShadow = true
      hand.add(thumb)

      hand.userData.side = side
      hand.userData.baseY = hand.position.y
      this.cartHands.push(hand)
      group.add(hand)
    }
    makeHand(-1)
    makeHand(1)

    group.scale.setScalar(0.78)
    return group
  }

  private createFlowerMesh(petalColor: number, centerColor: number, petals: number, size: number): THREE.Group {
    const group = new THREE.Group()
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.05, 0.44, 5),
      new THREE.MeshLambertMaterial({ color: 0x4f9d4b, flatShading: true }),
    )
    stem.position.y = -0.16
    group.add(stem)
    const petalMat = new THREE.MeshLambertMaterial({ color: petalColor, side: THREE.DoubleSide, flatShading: true })
    for (let i = 0; i < petals; i++) {
      const angle = (i / petals) * Math.PI * 2
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.16 * size, 5, 4), petalMat)
      petal.scale.set(0.6, 0.28, 1.4)
      petal.position.set(Math.cos(angle) * 0.24 * size, 0.12, Math.sin(angle) * 0.24 * size)
      petal.rotation.y = -angle
      group.add(petal)
    }
    const center = new THREE.Mesh(
      new THREE.SphereGeometry(0.17 * size, 6, 5),
      new THREE.MeshLambertMaterial({ color: centerColor, flatShading: true }),
    )
    center.position.y = 0.14
    group.add(center)
    return group
  }

  private createFruitMesh(type: ItemType): THREE.Group {
    const group = new THREE.Group()
    const color = this.config.colors[type] ?? 0xff4444
    const mat = new THREE.MeshLambertMaterial({ color, flatShading: true })
    const leafMat = new THREE.MeshLambertMaterial({ color: 0x4caf50, flatShading: true })
    const stemMat = new THREE.MeshLambertMaterial({ color: 0x6b3e26, flatShading: true })

    if (type === ItemType.Apple) {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 9, 7), mat)
      body.scale.set(1, 0.92, 1)
      body.castShadow = true
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 5), stemMat)
      stem.position.y = 0.55
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 5, 4), leafMat)
      leaf.scale.set(1.5, 0.4, 0.8)
      leaf.position.set(0.18, 0.58, 0)
      group.add(body, stem, leaf)
    } else if (type === ItemType.Banana) {
      const bMat = new THREE.MeshLambertMaterial({ color: 0xffe135, flatShading: true })
      const body = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.16, 6, 12, Math.PI * 0.85), bMat)
      body.rotation.z = -Math.PI * 0.25
      body.castShadow = true
      group.add(body)
    } else if (type === ItemType.Cherry) {
      const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), mat)
      c1.position.set(-0.28, -0.15, 0)
      c1.castShadow = true
      const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), mat)
      c2.position.set(0.28, -0.2, 0)
      c2.castShadow = true
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 5), leafMat)
      stem.position.set(0, 0.25, 0)
      group.add(c1, c2, stem)
    } else if (type === ItemType.Orange) {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 9, 7), mat)
      body.castShadow = true
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 5, 4), leafMat)
      leaf.scale.set(1.4, 0.35, 0.8)
      leaf.position.set(0.12, 0.56, 0)
      group.add(body, leaf)
    } else if (type === ItemType.Grape) {
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3 - row; col++) {
          const berry = new THREE.Mesh(new THREE.SphereGeometry(0.17, 6, 5), mat)
          berry.position.set((col - (2 - row) / 2) * 0.22, 0.16 - row * 0.19, 0)
          berry.castShadow = true
          group.add(berry)
        }
      }
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 5, 4), leafMat)
      leaf.scale.set(1.4, 0.3, 0.8)
      leaf.position.set(0.12, 0.42, 0)
      group.add(leaf)
    } else if (type === ItemType.Peach) {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 9, 7), mat)
      body.scale.set(1, 0.94, 0.92)
      body.castShadow = true
      const crease = new THREE.Mesh(
        new THREE.BoxGeometry(0.025, 0.85, 0.03),
        new THREE.MeshLambertMaterial({ color: 0xe4766b, flatShading: true }),
      )
      crease.position.z = -0.46
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 5, 4), leafMat)
      leaf.scale.set(1.3, 0.3, 0.7)
      leaf.position.set(0.18, 0.48, 0)
      group.add(body, crease, leaf)
    } else if (type === ItemType.Daisy) {
      group.add(this.createFlowerMesh(0xffffff, 0xfacc15, 8, 1.5))
    } else if (type === ItemType.Sunflower) {
      group.add(this.createFlowerMesh(0xfacc15, 0x7c3f12, 10, 1.7))
    } else if (type === ItemType.Tulip) {
      group.add(this.createFlowerMesh(0xf472b6, 0xfbcfe8, 6, 1.6))
    } else {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.95, 8), mat)
      body.castShadow = true
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.55, 6), leafMat)
      crown.position.y = 0.72
      group.add(body, crown)
    }

    group.scale.setScalar(0.72)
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

    if (this.score > this.highScore) {
      this.highScore = this.score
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
      this.rendererHandle.renderer.render(this.scene, this.camera)
    }
    this.animFrameId = requestAnimationFrame(tick)
  }

  private stopLoop(): void {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId)
      this.animFrameId = 0
    }
  }

  private createBombMesh(): BombBuild {
    const group = new THREE.Group()
    const body = new THREE.Mesh(BOMB_GEO.body, BOMB_MATS.body)
    body.castShadow = true

    const cap = new THREE.Mesh(BOMB_GEO.cap, BOMB_MATS.cap)
    cap.position.y = 0.55

    const band = new THREE.Mesh(BOMB_GEO.band, BOMB_MATS.band)
    band.rotation.x = Math.PI / 2

    const aura = new THREE.Mesh(BOMB_GEO.aura, BOMB_MATS.aura)
    aura.rotation.x = Math.PI / 2

    const spark = new THREE.Mesh(BOMB_GEO.spark, BOMB_MATS.spark)
    spark.position.set(0.08, 0.76, 0)

    const glow = new THREE.Mesh(BOMB_GEO.glow, BOMB_MATS.glow)
    glow.position.copy(spark.position)

    group.add(body, cap, band, aura, spark, glow)
    group.scale.setScalar(0.8)
    return { group, fx: { phase: Math.random() * Math.PI * 2, body, aura, spark, glow } }
  }

  private spawnItem(): void {
    const x = (Math.random() - 0.5) * (this.playWidth - 1.6)

    if (Math.random() < 0.15) {
      const { group, fx } = this.createBombMesh()
      group.position.set(x, this.spawnY, 0)
      this.scene.add(group)
      this.items.push({
        mesh: group,
        type: ItemType.Apple,
        score: 0,
        speed: 4.2 + Math.random() * 2.5,
        rotSpeed: new THREE.Vector3(Math.random() * 2, Math.random() * 2, Math.random() * 2),
        color: 0xff3b30,
        isBomb: true,
        bomb: fx,
      })
      return
    }

    const types = Object.keys(this.config.pointsPerItem) as ItemType[]
    const flowers = [ItemType.Daisy, ItemType.Sunflower, ItemType.Tulip]
    const pool = Math.random() < 0.4 ? flowers : types
    const type = pool[Math.floor(Math.random() * pool.length)] ?? ItemType.Apple
    const template = this.templates.get(type)
    if (!template) return
    const mesh = template.clone(true)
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

      if (f.isBomb) {
        const fx = f.bomb
        if (fx) {
          const proximity = THREE.MathUtils.clamp(1 - (f.mesh.position.y - this.cartY) / (this.spawnY - this.cartY), 0, 1)
          fx.phase += delta * (6 + proximity * 26)
          const beat = (Math.sin(fx.phase) + 1) * 0.5
          fx.body.scale.setScalar(1 + beat * 0.05 + proximity * 0.06)
          fx.aura.scale.setScalar(1 + beat * 0.16 + proximity * 0.12)
          fx.aura.rotation.z += delta * (1.5 + proximity * 4)
          fx.spark.scale.setScalar(0.65 + Math.random() * 0.35 + proximity * 0.45)
          fx.glow.scale.setScalar(0.7 + beat * 0.9)
        }
      }

      const dx = Math.abs(f.mesh.position.x - this.cart.position.x)
      const dy = Math.abs(f.mesh.position.y - (this.cartY + 0.5))
      if (dx < this.cartRadius && dy < 0.75) {
        this.scene.remove(f.mesh)
        this.items.splice(i, 1)

        if (f.isBomb) {
          this.lives = Math.max(0, this.lives - 1)
          this.audio.playMiss()
          this.vfx.triggerCatchBurst(f.mesh.position, 0xff3b30)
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

        if (this.score > this.highScore) {
          this.highScore = this.score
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
    this.rendererHandle.renderer.render(this.scene, this.camera)
  }

  handleStartOrRestart(): void {
    const cur = this.stateMachine.getCurrent()
    if (cur === GameState.Idle || cur === GameState.AutoReset) {
      this.stateMachine.setState(GameState.Playing)
    }
  }
}
