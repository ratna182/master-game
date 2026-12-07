import * as THREE from 'three';

export class ModelViewer {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private container: HTMLElement;
  private mesh: THREE.Mesh | null = null;
  private turntableAngle = 0;
  private paused = false;
  private rafId: number | null = null;

  private backgroundColor: THREE.Color = new THREE.Color(0x1a1a2e);
  private wireframe = false;

  constructor(containerId: string = 'game-root') {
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

    this.createPlaceholderContent();
    this.createUI();

    this.animate();
  }

  private createPlaceholderContent(): void {
    const geometry = new THREE.BoxGeometry(2, 2, 2);
    const material = new THREE.MeshStandardMaterial({ color: 0xffc83d, vertexColors: false });
    this.mesh = new THREE.Mesh(geometry, material);
    this.scene.add(this.mesh);

    const grid = new THREE.GridHelper(20, 20, 0x4cc93a, 0x8c8a99);
    this.scene.add(grid);

    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(5, 10, 5);
    this.scene.add(light);

    const hemi = new THREE.HemisphereLight(0x8ec5ff, 0xe9c4e8, 0.5);
    this.scene.add(hemi);
  }

  private createUI(): void {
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

    const title = document.createElement('div');
    title.textContent = 'MODEL VIEWER';
    title.style.marginBottom = '8px';
    title.style.fontWeight = 'bold';
    title.style.color = '#ffc83d';
    panel.appendChild(title);

    const toggleBg = document.createElement('button');
    toggleBg.textContent = 'Toggle Background';
    toggleBg.style.display = 'block';
    toggleBg.style.width = '100%';
    toggleBg.style.marginBottom = '8px';
    toggleBg.onclick = () => this.toggleBackground();
    panel.appendChild(toggleBg);

    const toggleWireframe = document.createElement('button');
    toggleWireframe.textContent = 'Toggle Wireframe';
    toggleWireframe.style.display = 'block';
    toggleWireframe.style.marginBottom = '8px';
    toggleWireframe.onclick = () => this.toggleWireframe();
    panel.appendChild(toggleWireframe);
    this.updateTriCount();

    const togglePause = document.createElement('button');
    togglePause.textContent = 'Pause';
    togglePause.style.display = 'block';
    togglePause.style.marginBottom = '8px';
    togglePause.onclick = () => this.togglePause();
    panel.appendChild(togglePause);

    const triCount = document.createElement('div');
    triCount.id = 'viewer-tri-count';
    triCount.textContent = 'Triangles: 12';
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

  private toggleWireframe(): void {
    this.wireframe = !this.wireframe;
    if (this.mesh) {
      const material = this.mesh.material;
      if (!Array.isArray(material)) {
        (material as unknown as { wireframe: boolean }).wireframe = this.wireframe;
      }
      this.updateTriCount();
    }
  }

  private updateTriCount(): void {
    const el = document.getElementById('viewer-tri-count');
    if (!el || !this.mesh) return;
    const geometry = this.mesh.geometry;
    const posAttr = geometry.attributes['position'];
    const count = posAttr ? posAttr.count : 0;
    el.textContent = `Triangles: ${Math.floor(count / 3)}`;
  }

  private togglePause(): void {
    this.paused = !this.paused;
  }

  private animate = (): void => {
    if (!this.paused) {
      this.turntableAngle += 0.01;
      if (this.mesh) {
        this.mesh.rotation.y = this.turntableAngle;
        this.mesh.rotation.x = Math.sin(this.turntableAngle) * 0.2;
      }
      const radius = 10;
      this.camera.position.x = Math.sin(this.turntableAngle) * radius;
      this.camera.position.z = Math.cos(this.turntableAngle) * radius;
      this.camera.lookAt(0, 0, 0);
    }

    this.renderer.render(this.scene, this.camera);
    this.rafId = requestAnimationFrame(this.animate);
  };

  dispose(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    this.renderer.dispose();
  }
}

export function parseViewerParam(): string | null {
  const params = new URLSearchParams(window.location.search);
  return params.get('viewer') || null;
}
