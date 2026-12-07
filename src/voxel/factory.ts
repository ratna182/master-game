import * as THREE from 'three';
import { VoxelModelDef } from './model';
import { MeshedPart, meshModel } from './mesher';

const VOXEL_SIZE = 0.125;

interface PartMesh {
  mesh: THREE.Mesh;
  emissiveMesh: THREE.Mesh | null;
}

interface ModelCacheEntry {
  group: THREE.Group;
  parts: Map<string, PartMesh>;
}

const modelCache = new Map<string, ModelCacheEntry>();

function buildPartMesh(
  partName: string,
  meshed: MeshedPart,
  material: THREE.Material,
  emissiveMaterial: THREE.Material,
  pivot: [number, number, number],
  offset: [number, number, number]
): PartMesh {
  // Bake the pivot into the geometry so the Object3D origin is the rotation
  // centre. Positions are in voxel units; scale handles world conversion.
  const px = pivot[0];
  const py = pivot[1];
  const pz = pivot[2];
  meshed.geometry.translate(-px, -py, -pz);
  if (meshed.emissiveGeometry !== null) {
    meshed.emissiveGeometry.translate(-px, -py, -pz);
  }

  const mesh = new THREE.Mesh(meshed.geometry, material);
  mesh.name = partName;
  mesh.scale.set(VOXEL_SIZE, VOXEL_SIZE, VOXEL_SIZE);
  mesh.position.set(
    (offset[0] + px) * VOXEL_SIZE,
    (offset[1] + py) * VOXEL_SIZE,
    (offset[2] + pz) * VOXEL_SIZE
  );
  mesh.castShadow = false;
  mesh.receiveShadow = false;

  let emissiveMesh: THREE.Mesh | null = null;
  if (meshed.emissiveGeometry !== null) {
    emissiveMesh = new THREE.Mesh(meshed.emissiveGeometry, emissiveMaterial);
    emissiveMesh.name = `${partName}-emissive`;
    emissiveMesh.scale.set(VOXEL_SIZE, VOXEL_SIZE, VOXEL_SIZE);
    emissiveMesh.position.set(
      (offset[0] + px) * VOXEL_SIZE,
      (offset[1] + py) * VOXEL_SIZE,
      (offset[2] + pz) * VOXEL_SIZE
    );
    emissiveMesh.castShadow = false;
    emissiveMesh.receiveShadow = false;
  }

  return { mesh, emissiveMesh };
}

export function buildModelGroup(model: VoxelModelDef): THREE.Group {
  const cached = modelCache.get(model.id);
  if (cached !== undefined) {
    return cached.group.clone();
  }

  const meshedParts = meshModel(model);

  // Vertex colors are baked into the geometry by the mesher, so a single
  // white lit material works for all opaque parts. Emissive parts use an
  // unlit basic material for full brightness.
  const material = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
  const emissiveMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const group = new THREE.Group();
  group.name = model.id;

  const partsMap = new Map<string, PartMesh>();

  for (const meshed of meshedParts) {
    const partDef = model.parts.find((p) => p.name === meshed.name);
    const pivot: [number, number, number] = partDef?.pivot ?? [0, 0, 0];
    const offset: [number, number, number] = partDef?.offset ?? [0, 0, 0];
    const partMesh = buildPartMesh(meshed.name, meshed, material, emissiveMaterial, pivot, offset);

    group.add(partMesh.mesh);
    if (partMesh.emissiveMesh !== null) {
      group.add(partMesh.emissiveMesh);
    }
    partsMap.set(meshed.name, partMesh);
  }

  const entry: ModelCacheEntry = { group, parts: partsMap };
  modelCache.set(model.id, entry);

  return group.clone();
}

export function getModelGroup(model: VoxelModelDef): THREE.Group {
  return buildModelGroup(model);
}

export function disposeModel(modelId: string): void {
  const cached = modelCache.get(modelId);
  if (cached === undefined) return;
  cached.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
  modelCache.delete(modelId);
}

export function disposeAllModels(): void {
  for (const id of modelCache.keys()) {
    disposeModel(id);
  }
  modelCache.clear();
}

export { VOXEL_SIZE };
