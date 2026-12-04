import * as THREE from "three"
import { createBarrel, createChicken, createCoin, createGoldenEgg, createOrb, createSlime, createWorldChunk, disposeObject, loadExternalModels, lowPoly, ChickenRig, ExternalModels } from "./assets"
import { ChickenAudio } from "./audio"
import { collectCoin, createState, grandWin, hitObstacle, setMultiplier } from "./economy"
import { ChickenHud } from "./hud"

type EntityKind = "coin" | "orb" | "slime" | "barrel" | "egg"

interface Entity {
  group: THREE.Group
  kind: EntityKind
  radius: number
  spin: number
  phase: number
}

const CHUNK_LENGTH = 80
const CHUNK_COUNT = 3

export class ChickenRoad {
  private readonly host: HTMLElement
  private readonly scene = new THREE.Scene()
  private readonly camera: THREE.PerspectiveCamera
  private readonly renderer: THREE.WebGLRenderer
  private readonly rig: ChickenRig
  private readonly hud: ChickenHud
  private readonly audio = new ChickenAudio()
  private readonly state = createState()
  private readonly entities: Entity[] = []
  private readonly chunks: THREE.Group[] = []
  private readonly baseCamera = new THREE.Vector3(0, 4.2, 6.8)
  private readonly clock = new THREE.Clock()
  private readonly speed = 16
  private readonly duration = 25

  private targetX = 0
  private dragStartX = 0
  private dragStartTarget = 0
  private dragging = false
  private shake = 0
  private knockback = 0
  private elapsed = 0
  private coinTimer = 0
  private obstacleTimer = 0
  private orbTimer = 0
  private eggSpawned = false
  private tutorialDone = false
  private external: ExternalModels = {}
  private raf = 0
  private resizeObserver: ResizeObserver | null = null

  constructor(host: HTMLElement) {
    this.host = host
    const width = Math.max(1, host.clientWidth)
    const height = Math.max(1, host.clientHeight)

    this.scene.background = new THREE.Color(0x6b79a6)
    this.scene.fog = new THREE.FogExp2(0x6b79a6, 0.022)
    this.camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 120)
    this.camera.position.copy(this.baseCamera)
    this.camera.lookAt(0, 1.2, -6)

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.setSize(width, height, false)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.15
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    host.appendChild(this.renderer.domElement)

    this.scene.add(new THREE.HemisphereLight(0xdbeafe, 0x4a6b47, 1.7))
    const sun = new THREE.DirectionalLight(0xffd7a1, 2.1)
    sun.position.set(-6, 12, 4)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.camera.left = -14
    sun.shadow.camera.right = 14
    sun.shadow.camera.top = 14
    sun.shadow.camera.bottom = -14
    this.scene.add(sun)

    for (let i = 0; i < CHUNK_COUNT; i++) {
      const chunk = lowPoly(createWorldChunk(CHUNK_LENGTH))
      chunk.position.z = (1 - i) * CHUNK_LENGTH
      this.scene.add(chunk)
      this.chunks.push(chunk)
    }

    this.rig = createChicken()
    lowPoly(this.rig.group)
    this.scene.add(this.rig.group)
    void loadExternalModels().then((models) => this.applyExternal(models))

    this.hud = new ChickenHud(host, () => this.start(), () => this.restart())
    this.hud.setBalance(this.state.balance)
    this.hud.setMultiplier(this.state.multiplier)

    host.addEventListener("pointerdown", (event) => this.onPointerDown(event))
    host.addEventListener("pointermove", (event) => this.onPointerMove(event))
    window.addEventListener("pointerup", () => { this.dragging = false })
    window.addEventListener("pointercancel", () => { this.dragging = false })

    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(host)

    this.renderer.render(this.scene, this.camera)
    this.raf = requestAnimationFrame(() => this.loop())
  }

  private applyExternal(models: ExternalModels): void {
    this.external = models
    const chicken = models.chicken
    if (!chicken) return
    for (const child of [...this.rig.group.children]) child.visible = false
    this.rig.group.add(chicken.clone(true))
  }

  private resize(): void {
    const width = Math.max(1, this.host.clientWidth)
    const height = Math.max(1, this.host.clientHeight)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height, false)
  }

  private onPointerDown(event: PointerEvent): void {
    this.audio.resume()
    this.dragging = true
    this.dragStartX = event.clientX
    this.dragStartTarget = this.targetX
    if (this.state.phase === "IDLE_TUTORIAL") this.start()
  }

  private onPointerMove(event: PointerEvent): void {
    if (!this.dragging || this.state.phase !== "RUNNING") return
    const width = Math.max(1, this.host.clientWidth)
    const delta = ((event.clientX - this.dragStartX) / width) * 8
    this.targetX = THREE.MathUtils.clamp(this.dragStartTarget + delta, -3.2, 3.2)
  }

  private start(): void {
    if (this.state.phase !== "IDLE_TUTORIAL") return
    this.audio.resume()
    this.state.phase = "RUNNING"
    this.clock.getDelta()
    if (!this.tutorialDone) {
      this.tutorialDone = true
      this.hud.hideTutorial()
    }
  }

  private restart(): void {
    for (const entity of this.entities) this.removeEntity(entity, this.entities.indexOf(entity))
    this.entities.length = 0
    this.state.phase = "RUNNING"
    this.state.balance = 1
    this.state.multiplier = 1
    this.state.distance = 0
    this.state.coinStreak = 0
    this.elapsed = 0
    this.coinTimer = 0
    this.obstacleTimer = 0
    this.orbTimer = 0
    this.eggSpawned = false
    this.targetX = 0
    this.rig.group.position.x = 0
    this.shake = 0
    this.knockback = 0
    this.hud.hideVictory()
    this.hud.setBalance(this.state.balance)
    this.hud.setMultiplier(this.state.multiplier)
    this.hud.setProgress(0)
    this.clock.getDelta()
  }

  private loop(): void {
    this.raf = requestAnimationFrame(() => this.loop())
    const dt = Math.min(this.clock.getDelta(), 0.05)
    if (this.state.phase === "RUNNING") this.update(dt)
    this.renderer.render(this.scene, this.camera)
  }

  private update(dt: number): void {
    this.elapsed += dt
    const progress = Math.min(1, this.elapsed / this.duration)
    this.state.distance = progress
    this.hud.setProgress(progress)

    const alpha = 1 - Math.pow(1 - 0.15, dt * 60)
    const prevX = this.rig.group.position.x
    this.rig.group.position.x += (this.targetX - this.rig.group.position.x) * alpha
    const dx = this.rig.group.position.x - prevX

    this.knockback = Math.max(0, this.knockback - dt * 2.5)
    this.rig.group.position.z = this.knockback
    this.rig.group.rotation.z += (-dx * 0.9 - this.rig.group.rotation.z) * alpha
    this.rig.group.rotation.y += (dx * 0.35 - this.rig.group.rotation.y) * alpha

    const t = this.elapsed
    this.rig.group.position.y = Math.abs(Math.sin(t * 14)) * 0.25
    for (const [i, leg] of this.rig.legs.entries()) leg.rotation.x = Math.sin(t * 14 + (i === 0 ? 0 : Math.PI)) * 0.55
    for (const [i, wing] of this.rig.wings.entries()) wing.rotation.x = 0.2 + Math.sin(t * 18 + i * Math.PI) * 0.3

    for (const chunk of this.chunks) {
      chunk.position.z += this.speed * dt
      if (chunk.position.z > CHUNK_LENGTH * 1.5) chunk.position.z -= CHUNK_LENGTH * CHUNK_COUNT
    }

    this.coinTimer += dt
    if (this.coinTimer >= 0.55 && progress < 0.96) {
      this.coinTimer = 0
      const x = THREE.MathUtils.clamp((Math.random() - 0.5) * 5.6, -2.8, 2.8)
      for (let i = 0; i < 3; i++) this.spawn("coin", x + (Math.random() - 0.5) * 0.5, -70 - i * 2.2)
    }
    this.obstacleTimer += dt
    if (this.obstacleTimer >= 2.2 && progress < 0.94) {
      this.obstacleTimer = 0
      const kind = Math.random() > 0.5 ? "slime" : "barrel"
      const x = THREE.MathUtils.clamp((Math.random() - 0.5) * 6, -3, 3)
      this.spawn(kind, x, -70)
    }
    this.orbTimer += dt
    if (this.orbTimer >= 4.5 && progress < 0.9) {
      this.orbTimer = 0
      const label = ["X2", "X5", "X6", "X9", "X10"][Math.floor(Math.random() * 5)] ?? "X2"
      this.spawn("orb", THREE.MathUtils.clamp((Math.random() - 0.5) * 5, -2.5, 2.5), -70, Number(label.slice(1)))
    }
    if (!this.eggSpawned && progress >= 0.9) {
      this.eggSpawned = true
      this.spawn("egg", 0, -70)
    }

    for (let i = this.entities.length - 1; i >= 0; i--) {
      const entity = this.entities[i]
      if (!entity) continue
      entity.group.position.z += this.speed * dt
      entity.group.rotation.y += entity.spin * dt
      if (entity.kind === "slime") {
        const squash = 1 + Math.sin(t * 9 + entity.phase) * 0.12
        entity.group.scale.set(1 / squash, squash, 1 / squash)
      }
      if (this.collides(entity)) {
        this.resolve(entity)
        this.removeEntity(entity, i)
        continue
      }
      if (entity.group.position.z > 14) this.removeEntity(entity, i)
    }

    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt)
    const magnitude = this.shake * 0.4
    this.camera.position.set(
      this.baseCamera.x + (Math.random() - 0.5) * magnitude,
      this.baseCamera.y + (Math.random() - 0.5) * magnitude,
      this.baseCamera.z,
    )
    this.camera.lookAt(0, 1.2, -6)
  }

  private spawn(kind: EntityKind, x: number, z: number, value?: number): void {
    const template = this.external[kind]
    let group: THREE.Group
    if (template) {
      const variants = kind === "coin" && template.children.length > 1 ? template.children : null
      const source = (variants ? variants[Math.floor(Math.random() * variants.length)] : template) as THREE.Group
      group = source.clone(true)
    } else if (kind === "coin") {
      group = createCoin()
    } else if (kind === "orb") {
      group = createOrb(`X${value ?? 2}`)
    } else if (kind === "slime") {
      group = createSlime([0xef4444, 0x3b82f6, 0x22c55e][Math.floor(Math.random() * 3)] ?? 0xef4444)
    } else if (kind === "barrel") {
      group = createBarrel()
    } else {
      group = createGoldenEgg()
    }
    lowPoly(group)
    const radius = { coin: 0.45, orb: 0.7, slime: 0.7, barrel: 0.65, egg: 2.1 }[kind]
    group.position.set(x, 0, z)
    if (value !== undefined) group.userData.value = `X${value}`
    this.scene.add(group)
    this.entities.push({ group, kind, radius, spin: kind === "coin" ? 3.4 : 0.8, phase: Math.random() * Math.PI * 2 })
  }

  private collides(entity: Entity): boolean {
    const dz = Math.abs(entity.group.position.z - this.rig.group.position.z)
    const dx = Math.abs(entity.group.position.x - this.rig.group.position.x)
    return dz < (entity.kind === "egg" ? 2.2 : 0.9) && dx < entity.radius + 0.45
  }

  private resolve(entity: Entity): void {
    if (entity.kind === "coin") {
      collectCoin(this.state, this.state.distance)
      this.audio.coin(this.state.coinStreak)
      this.hud.setBalance(this.state.balance)
      this.hud.flyBanknote(this.projectChicken())
    } else if (entity.kind === "orb") {
      const text = entity.group.userData.value as string | undefined
      setMultiplier(this.state, text ? Number(text.slice(1)) : 2)
      this.audio.boost()
      this.hud.setMultiplier(this.state.multiplier)
    } else if (entity.kind === "egg") {
      this.state.phase = "VICTORY_BIG_WIN"
      this.audio.fanfare()
      this.hud.showVictory(grandWin(this.state))
    } else {
      hitObstacle(this.state)
      this.audio.bonk()
      this.hud.flashHit()
      this.hud.setMultiplier(this.state.multiplier)
      this.shake = 0.25
      this.knockback = 0.5
    }
  }

  private projectChicken(): { x: number; y: number } {
    const vector = new THREE.Vector3(this.rig.group.position.x, 1.2, this.rig.group.position.z).project(this.camera)
    return {
      x: (vector.x * 0.5 + 0.5) * this.host.clientWidth,
      y: (-vector.y * 0.5 + 0.5) * this.host.clientHeight,
    }
  }

  private removeEntity(entity: Entity, index: number): void {
    this.scene.remove(entity.group)
    disposeObject(entity.group)
    this.entities.splice(index, 1)
  }

  dispose(): void {
    cancelAnimationFrame(this.raf)
    this.resizeObserver?.disconnect()
    for (const entity of this.entities) {
      this.scene.remove(entity.group)
      disposeObject(entity.group)
    }
    this.entities.length = 0
    for (const chunk of this.chunks) {
      this.scene.remove(chunk)
      disposeObject(chunk)
    }
    for (const model of Object.values(this.external)) disposeObject(model)
    this.audio.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
