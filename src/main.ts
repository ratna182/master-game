import { CityRunGame } from './app';

const canvas = document.createElement('canvas');
canvas.id = 'game-canvas';
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
document.body.style.background = '#000';
document.body.appendChild(canvas);

// Prevent context menu on long-press (mobile)
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Start game once DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    void new CityRunGame(canvas);
  });
} else {
  void new CityRunGame(canvas);
}
