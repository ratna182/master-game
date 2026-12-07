import * as THREE from 'three';
import { parseVoxelModel } from '../voxel/model';
import { buildModelGroup } from '../voxel/factory';
import { PlayerView } from './player-viewer';

const VOXEL_TEST_MODEL = `
id: voxel-test
voxelSize: 0.125
palette:
  g #4CC93A
  d #8A5A3C
  c #FFC83D emissive
part body pivot 0 0 0 offset 0 0 0
layer
gggggg
gdggdg
gdggdg
gdccdg
gdggdg
gggggg
---
gggggg
gdccdg
gdccdg
gdccdg
gdccdg
gggggg
---
gggggg
gdggdg
gdggdg
gdccdg
gdggdg
gggggg
---
gggggg
gdggdg
gdggdg
gdccdg
gdggdg
gggggg
---
gggggg
gdggdg
gdggdg
gdccdg
gdggdg
gggggg
---
gggggg
gdggdg
gdggdg
gdccdg
gdggdg
gggggg
`;

export class ModelViewer {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private container: HTMLElement;
  private group: THREE.Group | null = null;
  private playerView: PlayerView | null = null;
  private turntableAngle = 0;
  private paused = false;
  private rafId: number | null = null;
  private lastFrameTime = performance.now();

  private backgroundColor: THREE.Color = new THREE.Color(0x1a1a2e);

  constructor(containerId: string = 'game-root', viewerId: string | null = null) {
    const container = document.getElementById(containerId);
    if (!container) {
      throw new Error(`Container ${containerId} not found`);
    }
    this.container = container;

    this.scene = new THREE.Scene();
    this.scene.background = this.backgroundColor;
    this.scene.fog = new THREE.Fog(0x1a1a2e, 1, 50);

    this.camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    this.camera.position.set(0, 4, 8);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio ?? 1, 1), 2));
    container.appendChild(this.renderer.domElement);

    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(5, 10, 5);
    this.scene.add(light);

    const hemi = new THREE.HemisphereLight(0x8ec5ff, 0xe9c4e8, 0.5);
    this.scene.add(hemi);

    if (viewerId === 'voxel-test') {
      this.setupVoxelTest();
    } else if (viewerId === 'player') {
      this.playerView = new PlayerView(this.scene, this.container);
    } else {
      this.setupDefaultCube();
    }

    // Dev-only hook so the scene can be inspected from the console.
    (window as unknown as { __viewerScene?: THREE.Scene }).__viewerScene = this.scene;
    (window as unknown as { __viewerCamera?: THREE.Camera }).__viewerCamera = this.camera;
    (window as unknown as { __viewerRenderer?: THREE.WebGLRenderer }).__viewerRenderer =
      this.renderer;

    this.animate();
  }

  private setupDefaultCube(): void {
    const geometry = new THREE.BoxGeometry(2, 2, 2);
    const material = new THREE.MeshStandardMaterial({ color: 0xffc83d });
    const mesh = new THREE.Mesh(geometry, material);
    this.scene.add(mesh);

    const grid = new THREE.GridHelper(20, 20, 0x4cc93a, 0x8c8a99);
    this.scene.add(grid);

    this.addUi('MODEL VIEWER (cube)', false);
  }

  private setupVoxelTest(): void {
    let model: ReturnType<typeof parseVoxelModel>;
    try {
      model = parseVoxelModel(VOXEL_TEST_MODEL);
    } catch (e) {
      console.error('Failed to parse voxel test model:', e);
      this.setupDefaultCube();
      return;
    }

    const group = buildModelGroup(model);
    this.group = group;
    this.scene.add(group);

    const grid = new THREE.GridHelper(20, 20, 0x4cc93a, 0x8c8a99);
    this.scene.add(grid);

    this.addUi('MODEL VIEWER (voxel-test)', true);
  }

  private addUi(title: string, hasEmissive: boolean): void {
    const panel = document.createElement('div');
    panel.style.position = 'absolute';
    panel.style.top = '16px';
    panel.style.right = '16px';
    panel.style.background = 'rgba(26, 26, 46, 0.85)';
    panel.style.border = '1px solid #ffc83d';
    panel.style.borderRadius = '8px';
    panel.style.padding = '12px';
    panel.style.color = '#fff';
    panel.style.fontFamily = 'monospace';
    panel.style.fontSize = '12px';
    panel.style.minWidth = '200px';
    panel.style.zIndex = '100';
    panel.style.pointerEvents = 'auto';

    const titleEl = document.createElement('div');
    titleEl.textContent = title;
    titleEl.style.marginBottom = '8px';
    titleEl.style.fontWeight = 'bold';
    titleEl.style.color = '#ffc83d';
    panel.appendChild(titleEl);

    const toggleBg = document.createElement('button');
    toggleBg.textContent = 'Toggle Background';
    toggleBg.style.display = 'block';
    toggleBg.style.width = '100%';
    toggleBg.style.marginBottom = '8px';
    toggleBg.onclick = () => this.toggleBackground();
    panel.appendChild(toggleBg);

    if (hasEmissive) {
      const toggleEmissive = document.createElement('button');
      toggleEmissive.textContent = 'Toggle Emissive';
      toggleEmissive.style.display = 'block';
      toggleEmissive.style.marginBottom = '8px';
      toggleEmissive.onclick = () => this.toggleEmissive();
      panel.appendChild(toggleEmissive);
    }

    const togglePause = document.createElement('button');
    togglePause.textContent = 'Pause';
    togglePause.style.display = 'block';
    togglePause.style.marginBottom = '8px';
    togglePause.onclick = () => this.togglePause();
    panel.appendChild(togglePause);

    const triCount = document.createElement('div');
    triCount.id = 'viewer-tri-count';
    triCount.textContent = 'Triangles: 0';
    triCount.style.marginTop = '8px';
    panel.appendChild(triCount);

    const refPanel = document.createElement('div');
    refPanel.style.marginTop = '12px';
    refPanel.style.paddingTop = '8px';
    refPanel.style.borderTop = '1px solid #555';
    const refTitle = document.createElement('div');
    refTitle.textContent = 'Reference: /reference';
    refTitle.style.fontSize = '10px';
    refTitle.style.color = '#888';
    refPanel.appendChild(refTitle);
    panel.appendChild(refPanel);

    this.container.appendChild(panel);
  }

  private toggleBackground(): void {
    this.backgroundColor = this.backgroundColor.equals(new THREE.Color(0x1a1a2e))
      ? new THREE.Color(0x8ec5ff)
      : new THREE.Color(0x1a1a2e);
    this.scene.background = this.backgroundColor;
    if (this.scene.fog) {
      this.scene.fog.color = this.backgroundColor;
    }
  }

  private toggleEmissive(): void {
    if (this.group === null) return;
    this.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.name.includes('emissive')) {
        obj.visible = !obj.visible;
      }
    });
  }

  private togglePause(): void {
    this.paused = !this.paused;
  }

  private animate = (): void => {
    const now = performance.now();
    const deltaSeconds = Math.min(0.1, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;

    if (this.playerView !== null) {
      // Player mode: front-facing camera to match the reference turnaround.
      this.playerView.update(deltaSeconds);
      this.camera.position.set(0, 1.4, 4.5);
      this.camera.lookAt(0, 0.9, 0);
    } else if (!this.paused) {
      this.turntableAngle += 0.01;
      const radius = 10;
      this.camera.position.x = Math.sin(this.turntableAngle) * radius;
      this.camera.position.z = Math.cos(this.turntableAngle) * radius;
      this.camera.lookAt(0, 0, 0);

      if (this.group !== null) {
        this.group.rotation.y = this.turntableAngle * 0.5;
      }
    }

    this.renderer.render(this.scene, this.camera);

    const triEl = document.getElementById('viewer-tri-count');
    if (triEl !== null) {
      triEl.textContent = `Triangles: ${this.renderer.info.render.triangles}`;
    }

    this.rafId = requestAnimationFrame(this.animate);
  };

  dispose(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    if (this.playerView !== null) {
      this.playerView.dispose();
    }
    this.renderer.dispose();
  }
}

export function parseViewerParam(): string | null {
  const params = new URLSearchParams(window.location.search);
  return params.get('viewer') || null;
}
