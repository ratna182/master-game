import * as THREE from "three"
import type RAPIER from "@dimforge/rapier3d-compat"

export type SimObjectKind = "cube" | "sphere" | "cylinder" | "torus" | "pendulum" | "softball"

export interface SimObjectRecord {
  id: string
  kind: SimObjectKind
  mesh: THREE.Mesh
  body: RAPIER.RigidBody
  collider: RAPIER.Collider
  mass: number
  friction: number
  restitution: number
  color: number
  anchorMesh?: THREE.Mesh
  jointLine?: THREE.Line
}

export interface EnvSettings {
  gravityY: number
  windX: number
  windZ: number
  bloomEnabled: boolean
  showGrid: boolean
}

export interface SavedObjectData {
  kind: SimObjectKind
  position: [number, number, number]
  rotation: [number, number, number, number]
  mass: number
  friction: number
  restitution: number
  color: number
}

export interface SavedScene {
  env: EnvSettings
  objects: SavedObjectData[]
}
