import * as THREE from 'three';

export interface CameraConfig {
  offset: THREE.Vector3;
  lookAtOffset: THREE.Vector3;
  fov: number;
  near: number;
  far: number;
  damping: number;
}

export const DEFAULT_CAMERA_CONFIG: CameraConfig = {
  offset: new THREE.Vector3(0, 4, -8),
  lookAtOffset: new THREE.Vector3(0, 1, 0),
  fov: 45,
  near: 0.1,
  far: 1000,
  damping: 0.1,
};

export class ChaseCamera {
  private camera: THREE.PerspectiveCamera;
  private config: CameraConfig;
  private smoothedPosition = new THREE.Vector3();

  constructor(config: CameraConfig = DEFAULT_CAMERA_CONFIG) {
    this.config = config;
    this.camera = new THREE.PerspectiveCamera(config.fov, 1, config.near, config.far);
    this.smoothedPosition.copy(config.offset);
  }

  update(targetPosition: THREE.Vector3, _interpolationAlpha: number): void {
    const targetCameraPosition = targetPosition.clone().add(this.config.offset);
    this.smoothedPosition.lerp(targetCameraPosition, this.config.damping);
    this.camera.position.copy(this.smoothedPosition);

    const lookAtPosition = targetPosition.clone().add(this.config.lookAtOffset);
    this.camera.lookAt(lookAtPosition);
    this.camera.updateMatrixWorld();
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  get threeCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }

  get fov(): number {
    return this.camera.fov;
  }

  set fov(value: number) {
    this.camera.fov = value;
    this.camera.updateProjectionMatrix();
  }
}
