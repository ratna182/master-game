import { CityRunGame } from './app';

const existingCanvas = document.getElementById('game-canvas');
const canvas =
  existingCanvas instanceof HTMLCanvasElement
    ? existingCanvas
    : document.createElement('canvas');

if (!existingCanvas) {
  canvas.id = 'game-canvas';
  document.body.appendChild(canvas);
}

document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
document.body.style.background = '#000';

// Prevent context menu on long-press (mobile)
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

function startGame(): void {
  try {
    void new CityRunGame(canvas);
  } catch (err) {
    const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    const box = document.createElement('pre');
    box.style.cssText =
      'position:fixed;inset:16px;z-index:9999;color:#ff5252;background:#111;padding:16px;overflow:auto;font:14px/1.4 monospace;white-space:pre-wrap;';
    box.textContent = `City Run startup error:\n${msg}`;
    document.body.appendChild(box);
  }
}

// Start game once DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startGame);
} else {
  startGame();
}
