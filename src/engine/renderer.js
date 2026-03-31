import { CONFIG } from '../config/game-config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
  }

  clear() {
    this.ctx.fillStyle = CONFIG.BG_COLOR;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  renderEntities(entities) {
    for (const entity of entities) {
      if (entity.alive) {
        entity.render(this.ctx);
      }
    }
  }

  applyCRTEffect() {
    const { width, height } = this.canvas;
    const ctx = this.ctx;

    // Scanlines
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    for (let y = 0; y < height; y += 3) {
      ctx.fillRect(0, y, width, 1);
    }

    // Vignette
    const gradient = ctx.createRadialGradient(
      width / 2, height / 2, height / 3,
      width / 2, height / 2, height
    );
    gradient.addColorStop(0, 'transparent');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0.4)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }
}
