import { Game } from './engine/game.js';

const canvas = document.getElementById('gameCanvas');

if (!canvas) {
  const err = document.createElement('div');
  err.style.cssText = 'color: #ff0040; font-family: monospace; padding: 40px; text-align: center;';
  err.textContent = 'ERROR: Canvas element not found. Cannot initialize game.';
  document.body.appendChild(err);
  throw new Error('Canvas element #gameCanvas not found');
}

const game = new Game(canvas);
game.start();

// Expose game instance for debugging and AI system integration
window.__NEON_BUNKER = game;
