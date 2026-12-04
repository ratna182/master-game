import * as THREE from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js"
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js"
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js"
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js"
import RAPIER from "@dimforge/rapier3d-compat"
import { EnvSettings, SavedScene, SimObjectKind, SimObjectRecord } from "./types"

const STORAGE_KEY = "interactive_object_simulator_scene_v1"

export class SimulatorApp {
  private readonly container: HTMLElement
  private scene!: THREE.Scene
  private camera!: THREE.PerspectiveCamera
  private renderer!: THREE.WebGLRenderer
  private composer!: EffectComposer
  private bloomPass!: UnrealBloomPass
  private controls!: OrbitControls
  private gridHelper!: THREE.GridHelper

  private world!: RAPIER.World
  private objects: Map<string, SimObjectRecord> = new Map()
  private nextId = 1

  private env: EnvSettings = {
    gravityY: -9.81,
    windX: 0,
    windZ: 0,
    bloomEnabled: true,
    showGrid: true,
  }

  // Interaction
  private readonly raycaster = new THREE.Raycaster()
  private readonly pointer = new THREE.Vector2()
  private selectedId: string | null = null
  private selectionBox: THREE.BoxHelper | null = null
  private draggedId: string | null = null
  private dragPlane = new THREE.Plane()
  private dragOffset = new THREE.Vector3()
  private lastDragPos = new THREE.Vector3()
  private dragVelocity = new THREE.Vector3()

  // UI elements
  private inspectorBody!: HTMLDivElement
  private statusBadge!: HTMLDivElement

  constructor(container: HTMLElement) {
    this.container = container
    void this.init()
  }

  private async init(): Promise<void> {
    await RAPIER.init()
    this.initThree()
    this.initPhysics()
    this.initUI()
    this.initEvents()

    // Spawn initial demo objects
    this.spawnObject("cube", { x: -1.5, y: 4, z: 0 })
    this.spawnObject("sphere", { x: 0, y: 6, z: 0 })
    this.spawnObject("pendulum", { x: 2.5, y: 5, z: 0 })
    this.spawnObject("softball", { x: 0.8, y: 8, z: 1 })

    this.animate()
  }

  private initThree(): void {
    const w = window.innerWidth
    const h = window.innerHeight

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x0b1020)

    this.camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 150)
    this.camera.position.set(0, 6, 14)

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" })
    this.renderer.setSize(w, h)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.1
    this.container.appendChild(this.renderer.domElement)

    // Procedural HDR-like PMREM Environment
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    const envScene = new THREE.Scene()
    envScene.background = new THREE.Color(0x1e293b)
    const skyLight = new THREE.Mesh(
      new THREE.SphereGeometry(20, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x60a5fa, side: THREE.BackSide }),
    )
    const sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(2.5, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff3d6 }),
    )
    sunDisc.position.set(10, 12, 8)
    envScene.add(skyLight, sunDisc)
    this.scene.environment = pmrem.fromScene(envScene).texture
    pmrem.dispose()

    // Lights
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.7)
    this.scene.add(hemi)

    const dirLight = new THREE.DirectionalLight(0xfff5e0, 2.0)
    dirLight.position.set(8, 16, 10)
    dirLight.castShadow = true
    dirLight.shadow.mapSize.set(2048, 2048)
    dirLight.shadow.camera.left = -15
    dirLight.shadow.camera.right = 15
    dirLight.shadow.camera.top = 15
    dirLight.shadow.camera.bottom = -15
    this.scene.add(dirLight)

    // Ground
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ color: 0x162032, roughness: 0.75, metalness: 0.15 }),
    )
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = true
    this.scene.add(ground)

    this.gridHelper = new THREE.GridHelper(40, 40, 0x334155, 0x1e293b)
    this.gridHelper.position.y = 0.01
    this.scene.add(this.gridHelper)

    // OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.target.set(0, 2, 0)

    // Post-processing
    this.composer = new EffectComposer(this.renderer)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.35, 0.4, 0.88)
    this.composer.addPass(this.bloomPass)
    this.composer.addPass(new OutputPass())
  }

  private initPhysics(): void {
    this.world = new RAPIER.World({ x: 0, y: this.env.gravityY, z: 0 })

    // Ground collider
    const groundBody = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed())
    const groundCollider = RAPIER.ColliderDesc.cuboid(20, 0.1, 20).setTranslation(0, -0.1, 0).setFriction(0.8)
    this.world.createCollider(groundCollider, groundBody)
  }

  public spawnObject(
    kind: SimObjectKind,
    pos: { x: number; y: number; z: number } = { x: (Math.random() - 0.5) * 4, y: 6, z: (Math.random() - 0.5) * 4 },
    opts?: { mass?: number; friction?: number; restitution?: number; color?: number; rotation?: [number, number, number, number] },
  ): SimObjectRecord {
    const id = `obj_${this.nextId++}`
    const palette = [0x38bdf8, 0xf472b6, 0xfbbf24, 0x34d399, 0xa78bfa, 0xf87171]
    const color = opts?.color ?? palette[Math.floor(Math.random() * palette.length)] ?? 0x38bdf8
    const mass = opts?.mass ?? 1.5
    const friction = opts?.friction ?? 0.5
    const restitution = opts?.restitution ?? (kind === "softball" ? 0.85 : 0.35)

    const mat = new THREE.MeshPhysicalMaterial({
      color,
      roughness: kind === "softball" ? 0.6 : 0.25,
      metalness: kind === "softball" ? 0.05 : 0.35,
      clearcoat: 0.6,
      clearcoatRoughness: 0.2,
    })

    let geo: THREE.BufferGeometry
    let colliderDesc: RAPIER.ColliderDesc

    if (kind === "cube") {
      geo = new THREE.BoxGeometry(1.2, 1.2, 1.2)
      colliderDesc = RAPIER.ColliderDesc.cuboid(0.6, 0.6, 0.6)
    } else if (kind === "cylinder") {
      geo = new THREE.CylinderGeometry(0.6, 0.6, 1.4, 24)
      colliderDesc = RAPIER.ColliderDesc.cylinder(0.7, 0.6)
    } else if (kind === "torus") {
      geo = new THREE.TorusGeometry(0.6, 0.25, 16, 32)
      colliderDesc = RAPIER.ColliderDesc.ball(0.75)
    } else {
      // sphere, pendulum, softball
      geo = new THREE.SphereGeometry(0.65, 24, 24)
      colliderDesc = RAPIER.ColliderDesc.ball(0.65)
    }

    const mesh = new THREE.Mesh(geo, mat)
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.userData.simId = id
    this.scene.add(mesh)

    const bodyDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(pos.x, pos.y, pos.z)
      .setLinearDamping(0.1)
      .setAngularDamping(0.1)
    if (opts?.rotation) {
      bodyDesc.setRotation({ x: opts.rotation[0], y: opts.rotation[1], z: opts.rotation[2], w: opts.rotation[3] })
    }
    const body = this.world.createRigidBody(bodyDesc)

    colliderDesc.setMass(mass).setFriction(friction).setRestitution(restitution)
    const collider = this.world.createCollider(colliderDesc, body)

    const record: SimObjectRecord = { id, kind, mesh, body, collider, mass, friction, restitution, color }

    if (kind === "pendulum") {
      const anchorPos = { x: pos.x, y: pos.y + 3, z: pos.z }
      const anchorBody = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(anchorPos.x, anchorPos.y, anchorPos.z))
      const jointData = RAPIER.JointData.spherical({ x: 0, y: 0, z: 0 }, { x: 0, y: 3, z: 0 })
      this.world.createImpulseJoint(jointData, anchorBody, body, true)

      const anchorMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 12, 12),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0x78350f }),
      )
      anchorMesh.position.set(anchorPos.x, anchorPos.y, anchorPos.z)
      this.scene.add(anchorMesh)

      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(anchorPos.x, anchorPos.y, anchorPos.z),
        new THREE.Vector3(pos.x, pos.y, pos.z),
      ])
      const jointLine = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x94a3b8 }))
      this.scene.add(jointLine)

      record.anchorMesh = anchorMesh
      record.jointLine = jointLine
    }

    this.objects.set(id, record)
    return record
  }

  private initUI(): void {
    const panelCss =
      "position:absolute;background:rgba(15,23,42,0.82);backdrop-filter:blur(10px);border:1px solid rgba(148,163,184,0.2);border-radius:12px;padding:12px;color:#f8fafc;font-family:system-ui,sans-serif;font-size:13px;z-index:20;box-shadow:0 8px 24px rgba(0,0,0,0.4);"

    // 1. Object Library (Left)
    const lib = document.createElement("div")
    lib.style.cssText = `${panelCss}left:14px;top:14px;width:185px;display:flex;flex-direction:column;gap:8px;`
    lib.innerHTML = `<div style="font-weight:700;font-size:14px;color:#38bdf8;margin-bottom:2px;">Object Library</div>`

    const kinds: { label: string; kind: SimObjectKind }[] = [
      { label: "+ Cube (Rigid)", kind: "cube" },
      { label: "+ Sphere (Rigid)", kind: "sphere" },
      { label: "+ Cylinder", kind: "cylinder" },
      { label: "+ Torus", kind: "torus" },
      { label: "+ Pendulum (Joint)", kind: "pendulum" },
      { label: "+ Soft Ball", kind: "softball" },
    ]
    for (const item of kinds) {
      const btn = document.createElement("button")
      btn.textContent = item.label
      btn.style.cssText =
        "background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:6px;padding:6px 8px;cursor:pointer;text-align:left;font-size:12px;"
      btn.onclick = () => {
        const rec = this.spawnObject(item.kind)
        this.selectObject(rec.id)
      }
      lib.appendChild(btn)
    }

    const clearBtn = document.createElement("button")
    clearBtn.textContent = "Clear Scene"
    clearBtn.style.cssText =
      "background:#7f1d1d;color:#fecaca;border:none;border-radius:6px;padding:6px 8px;cursor:pointer;font-size:12px;margin-top:4px;"
    clearBtn.onclick = () => this.clearScene()
    lib.appendChild(clearBtn)
    document.body.appendChild(lib)

    // 2. Environment & Save/Load (Top-Center/Right)
    const envPanel = document.createElement("div")
    envPanel.style.cssText = `${panelCss}right:14px;top:14px;width:230px;display:flex;flex-direction:column;gap:8px;`
    envPanel.innerHTML = `
      <div style="font-weight:700;font-size:14px;color:#38bdf8;">Environment & Scene</div>
      <label style="display:flex;justify-content:space-between;align-items:center;">
        <span>Gravity Y: <b id="valGrav">${this.env.gravityY}</b></span>
        <input id="slGrav" type="range" min="-20" max="5" step="0.5" value="${this.env.gravityY}" style="width:105px;">
      </label>
      <label style="display:flex;justify-content:space-between;align-items:center;">
        <span>Wind X: <b id="valWind">${this.env.windX}</b></span>
        <input id="slWind" type="range" min="-15" max="15" step="0.5" value="${this.env.windX}" style="width:105px;">
      </label>
      <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
        <input id="chkBloom" type="checkbox" ${this.env.bloomEnabled ? "checked" : ""}>
        <span>Post-Processing Bloom</span>
      </label>
      <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
        <input id="chkGrid" type="checkbox" ${this.env.showGrid ? "checked" : ""}>
        <span>Show Grid</span>
      </label>
      <div style="display:flex;gap:6px;margin-top:4px;">
        <button id="btnSave" style="flex:1;background:#0284c7;color:#fff;border:none;border-radius:6px;padding:6px;cursor:pointer;font-size:12px;">Save</button>
        <button id="btnLoad" style="flex:1;background:#0f766e;color:#fff;border:none;border-radius:6px;padding:6px;cursor:pointer;font-size:12px;">Load</button>
      </div>
    `
    document.body.appendChild(envPanel)

    const slGrav = envPanel.querySelector("#slGrav") as HTMLInputElement
    const valGrav = envPanel.querySelector("#valGrav") as HTMLElement
    slGrav.oninput = () => {
      this.env.gravityY = parseFloat(slGrav.value)
      valGrav.textContent = slGrav.value
      this.world.gravity = { x: 0, y: this.env.gravityY, z: 0 }
    }

    const slWind = envPanel.querySelector("#slWind") as HTMLInputElement
    const valWind = envPanel.querySelector("#valWind") as HTMLElement
    slWind.oninput = () => {
      this.env.windX = parseFloat(slWind.value)
      valWind.textContent = slWind.value
    }

    const chkBloom = envPanel.querySelector("#chkBloom") as HTMLInputElement
    chkBloom.onchange = () => {
      this.env.bloomEnabled = chkBloom.checked
      this.bloomPass.enabled = chkBloom.checked
    }

    const chkGrid = envPanel.querySelector("#chkGrid") as HTMLInputElement
    chkGrid.onchange = () => {
      this.env.showGrid = chkGrid.checked
      this.gridHelper.visible = chkGrid.checked
    }

    ;(envPanel.querySelector("#btnSave") as HTMLButtonElement).onclick = () => this.saveScene()
    ;(envPanel.querySelector("#btnLoad") as HTMLButtonElement).onclick = () => this.loadScene()

    // 3. Physics Inspector (Bottom-Right)
    const inspector = document.createElement("div")
    inspector.style.cssText = `${panelCss}right:14px;bottom:14px;width:230px;`
    inspector.innerHTML = `<div style="font-weight:700;font-size:14px;color:#38bdf8;margin-bottom:6px;">Physics Inspector</div>`
    this.inspectorBody = document.createElement("div")
    this.inspectorBody.innerHTML = `<div style="color:#94a3b8;">Click an object to inspect, drag to throw, Q/E to rotate.</div>`
    inspector.appendChild(this.inspectorBody)
    document.body.appendChild(inspector)

    // Status Toast
    this.statusBadge = document.createElement("div")
    this.statusBadge.style.cssText =
      "position:absolute;left:50%;bottom:16px;transform:translateX(-50%);background:rgba(15,23,42,0.85);color:#38bdf8;padding:6px 14px;border-radius:20px;font-family:system-ui,sans-serif;font-size:12px;z-index:20;pointer-events:none;opacity:0;transition:opacity 0.25s;"
    document.body.appendChild(this.statusBadge)
  }

  private showStatus(msg: string): void {
    this.statusBadge.textContent = msg
    this.statusBadge.style.opacity = "1"
    setTimeout(() => {
      this.statusBadge.style.opacity = "0"
    }, 1800)
  }

  private selectObject(id: string | null): void {
    this.selectedId = id
    if (this.selectionBox) {
      this.scene.remove(this.selectionBox)
      this.selectionBox = null
    }
    if (!id || !this.objects.has(id)) {
      this.inspectorBody.innerHTML = `<div style="color:#94a3b8;">Click an object to inspect, drag to throw, Q/E to rotate.</div>`
      return
    }
    const rec = this.objects.get(id)!
    this.selectionBox = new THREE.BoxHelper(rec.mesh, 0x38bdf8)
    this.scene.add(this.selectionBox)

    this.inspectorBody.innerHTML = `
      <div style="margin-bottom:6px;">Selected: <b>${rec.kind.toUpperCase()}</b> (${rec.id})</div>
      <label style="display:flex;justify-content:space-between;margin-bottom:4px;">
        <span>Mass: <b id="insMassVal">${rec.mass}</b></span>
        <input id="insMass" type="range" min="0.2" max="10" step="0.2" value="${rec.mass}" style="width:100px;">
      </label>
      <label style="display:flex;justify-content:space-between;margin-bottom:4px;">
        <span>Friction: <b id="insFricVal">${rec.friction}</b></span>
        <input id="insFric" type="range" min="0" max="1" step="0.05" value="${rec.friction}" style="width:100px;">
      </label>
      <label style="display:flex;justify-content:space-between;margin-bottom:8px;">
        <span>Bounce: <b id="insRestVal">${rec.restitution}</b></span>
        <input id="insRest" type="range" min="0" max="1" step="0.05" value="${rec.restitution}" style="width:100px;">
      </label>
      <div style="display:flex;gap:6px;">
        <button id="btnImpulse" style="flex:1;background:#6366f1;color:#fff;border:none;border-radius:6px;padding:5px;cursor:pointer;font-size:11px;">Impulse Up</button>
        <button id="btnDelete" style="flex:1;background:#dc2626;color:#fff;border:none;border-radius:6px;padding:5px;cursor:pointer;font-size:11px;">Delete</button>
      </div>
    `

    const slMass = this.inspectorBody.querySelector("#insMass") as HTMLInputElement
    slMass.oninput = () => {
      rec.mass = parseFloat(slMass.value)
      ;(this.inspectorBody.querySelector("#insMassVal") as HTMLElement).textContent = slMass.value
      rec.collider.setMass(rec.mass)
    }

    const slFric = this.inspectorBody.querySelector("#insFric") as HTMLInputElement
    slFric.oninput = () => {
      rec.friction = parseFloat(slFric.value)
      ;(this.inspectorBody.querySelector("#insFricVal") as HTMLElement).textContent = slFric.value
      rec.collider.setFriction(rec.friction)
    }

    const slRest = this.inspectorBody.querySelector("#insRest") as HTMLInputElement
    slRest.oninput = () => {
      rec.restitution = parseFloat(slRest.value)
      ;(this.inspectorBody.querySelector("#insRestVal") as HTMLElement).textContent = slRest.value
      rec.collider.setRestitution(rec.restitution)
    }

    ;(this.inspectorBody.querySelector("#btnImpulse") as HTMLButtonElement).onclick = () => {
      rec.body.applyImpulse({ x: (Math.random() - 0.5) * 4, y: 10 * rec.mass, z: (Math.random() - 0.5) * 4 }, true)
    }
    ;(this.inspectorBody.querySelector("#btnDelete") as HTMLButtonElement).onclick = () => {
      this.removeObject(rec.id)
    }
  }

  private removeObject(id: string): void {
    const rec = this.objects.get(id)
    if (!rec) return
    this.scene.remove(rec.mesh)
    if (rec.anchorMesh) this.scene.remove(rec.anchorMesh)
    if (rec.jointLine) this.scene.remove(rec.jointLine)
    this.world.removeRigidBody(rec.body)
    this.objects.delete(id)
    if (this.selectedId === id) this.selectObject(null)
  }

  private clearScene(): void {
    for (const id of Array.from(this.objects.keys())) {
      this.removeObject(id)
    }
    this.showStatus("Scene cleared")
  }

  private saveScene(): void {
    const data: SavedScene = {
      env: { ...this.env },
      objects: Array.from(this.objects.values()).map((rec) => {
        const t = rec.body.translation()
        const r = rec.body.rotation()
        return {
          kind: rec.kind,
          position: [t.x, t.y, t.z],
          rotation: [r.x, r.y, r.z, r.w],
          mass: rec.mass,
          friction: rec.friction,
          restitution: rec.restitution,
          color: rec.color,
        }
      }),
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    this.showStatus(`Saved ${data.objects.length} objects`)
  }

  private loadScene(): void {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      this.showStatus("No saved scene found")
      return
    }
    const data: SavedScene = JSON.parse(raw)
    this.clearScene()
    for (const obj of data.objects) {
      this.spawnObject(
        obj.kind,
        { x: obj.position[0], y: obj.position[1], z: obj.position[2] },
        { mass: obj.mass, friction: obj.friction, restitution: obj.restitution, color: obj.color, rotation: obj.rotation },
      )
    }
    this.showStatus(`Loaded ${data.objects.length} objects`)
  }

  private initEvents(): void {
    const dom = this.renderer.domElement

    const updatePointer = (e: PointerEvent) => {
      this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      this.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1
    }

    dom.addEventListener("pointerdown", (e) => {
      updatePointer(e)
      this.raycaster.setFromCamera(this.pointer, this.camera)
      const meshes = Array.from(this.objects.values()).map((o) => o.mesh)
      const hits = this.raycaster.intersectObjects(meshes, false)
      const hit = hits[0]
      if (hit) {
        const id = hit.object.userData.simId as string
        this.selectObject(id)
        this.draggedId = id
        this.controls.enabled = false

        const camDir = new THREE.Vector3()
        this.camera.getWorldDirection(camDir)
        this.dragPlane.setFromNormalAndCoplanarPoint(camDir.negate(), hit.point)
        this.lastDragPos.copy(hit.point)
        this.dragOffset.copy(hit.object.position).sub(hit.point)
      } else {
        this.selectObject(null)
      }
    })

    dom.addEventListener("pointermove", (e) => {
      if (!this.draggedId) return
      updatePointer(e)
      this.raycaster.setFromCamera(this.pointer, this.camera)
      const hitPoint = new THREE.Vector3()
      if (this.raycaster.ray.intersectPlane(this.dragPlane, hitPoint)) {
        const rec = this.objects.get(this.draggedId)
        if (rec) {
          const target = hitPoint.clone().add(this.dragOffset)
          target.y = Math.max(0.7, target.y)
          this.dragVelocity.copy(hitPoint).sub(this.lastDragPos).multiplyScalar(35)
          this.lastDragPos.copy(hitPoint)
          rec.body.setTranslation({ x: target.x, y: target.y, z: target.z }, true)
          rec.body.setLinvel({ x: 0, y: 0, z: 0 }, true)
        }
      }
    })

    const endDrag = () => {
      if (this.draggedId) {
        const rec = this.objects.get(this.draggedId)
        if (rec) {
          rec.body.setLinvel({ x: this.dragVelocity.x, y: this.dragVelocity.y, z: this.dragVelocity.z }, true)
        }
        this.draggedId = null
        this.controls.enabled = true
      }
    }
    dom.addEventListener("pointerup", endDrag)
    dom.addEventListener("pointercancel", endDrag)

    window.addEventListener("keydown", (e) => {
      if (!this.selectedId) return
      const rec = this.objects.get(this.selectedId)
      if (!rec) return
      if (e.key === "q" || e.key === "Q") {
        rec.body.applyTorqueImpulse({ x: 0, y: 2.5, z: 0 }, true)
      } else if (e.key === "e" || e.key === "E") {
        rec.body.applyTorqueImpulse({ x: 0, y: -2.5, z: 0 }, true)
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

  private animate = (): void => {
    requestAnimationFrame(this.animate)

    // Apply wind force
    if (this.env.windX !== 0 || this.env.windZ !== 0) {
      for (const rec of this.objects.values()) {
        if (rec.id !== this.draggedId) {
          rec.body.addForce({ x: this.env.windX * 0.05, y: 0, z: this.env.windZ * 0.05 }, true)
        }
      }
    }

    this.world.step()

    // Sync Three.js meshes with Rapier bodies
    for (const rec of this.objects.values()) {
      const t = rec.body.translation()
      const r = rec.body.rotation()
      rec.mesh.position.set(t.x, t.y, t.z)
      rec.mesh.quaternion.set(r.x, r.y, r.z, r.w)

      // Soft body squash/stretch visual based on vertical velocity
      if (rec.kind === "softball") {
        const v = rec.body.linvel()
        const speed = Math.min(Math.abs(v.y) * 0.03, 0.25)
        rec.mesh.scale.set(1 - speed * 0.5, 1 + speed, 1 - speed * 0.5)
      }

      if (rec.jointLine && rec.anchorMesh) {
        const posAttr = rec.jointLine.geometry.getAttribute("position") as THREE.BufferAttribute
        posAttr.setXYZ(0, rec.anchorMesh.position.x, rec.anchorMesh.position.y, rec.anchorMesh.position.z)
        posAttr.setXYZ(1, t.x, t.y, t.z)
        posAttr.needsUpdate = true
      }
    }

    if (this.selectionBox) {
      this.selectionBox.update()
    }

    this.controls.update()
    this.composer.render()
  }
}
