import * as THREE from 'three';
import { GameLoop } from './core/loop';
import { GameRenderer, DEFAULT_PIXEL_RATIO } from './core/renderer';
import { ChaseCamera, DEFAULT_CAMERA_CONFIG } from './core/camera';
import { StateMachine } from './core/state';
import { DebugOverlay } from './dev/overlay';
import { ErrorOverlay } from './dev/error-overlay';
import { ShotManager } from './dev/shot';
import { ModelViewer, parseViewerParam } from './dev/viewer';

const container = document.getElementById('game-root');
if (!container) {
  throw new Error('Game container #game-root not found');
}

const stateMachine = new StateMachine();
const renderer = new GameRenderer({ container, pixelRatio: DEFAULT_PIXEL_RATIO });
const camera = new ChaseCamera(DEFAULT_CAMERA_CONFIG);
const loop = new GameLoop();
const debugOverlay = new DebugOverlay(renderer);
const errorOverlay = new ErrorOverlay();
void errorOverlay;

const shotManager = new ShotManager();
void shotManager;

const viewerId = parseViewerParam();

let viewer: ModelViewer | null = null;
void viewer;

if (viewerId) {
  stateMachine.transition('menu');
  viewer = new ModelViewer('game-root', viewerId);
  debugOverlay.destroy();
} else {
  stateMachine.transition('boot');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a1a2e);

  let drawCalls = 0;
  let triangles = 0;

  loop.setCallbacks({
    onTick: (_deltaSeconds: number): void => {
      if (stateMachine.isPlaying) {
        // Game simulation step goes here
      }
    },
    onRender: (_interpolationAlpha: number): void => {
      camera.setAspect(container.clientWidth / container.clientHeight);

      renderer.render(scene, camera.threeCamera);

      drawCalls = 1;
      triangles = 0;

      debugOverlay.update({ drawCalls, triangles });
    },
  });

  stateMachine.transition('menu');
  loop.start();
}

window.addEventListener('resize', () => {
  camera.setAspect(container.clientWidth / container.clientHeight);
});
