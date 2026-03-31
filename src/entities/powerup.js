import { CONFIG } from '../config/game-config.js';
import { getSprite } from '../assets/sprites.js';

/**
 * PowerUp — Now only health recovery drops.
 * Old power-up types (speed_boost, rapid_fire, shield) are replaced by the passive system.
 */
export class PowerUp {
  constructor(x, y, type = null) {
    this.type = type || 'health';
    this.x = x;
    this.y = y;
    this.width = CONFIG.POWERUP.SIZE;
    this.height = CONFIG.POWERUP.SIZE;
    this.alive = true;
    this.lifetime = 8; // disappears after 8 seconds
    this.blinkStart = 5; // starts blinking at 5 seconds

    this.bobOffset = 0;
    this.bobSpeed = 3;

    this.sprite = getSprite('powerup_' + this.type);
    this.spriteWidth = this.sprite.width;
    this.spriteHeight = this.sprite.height;
  }

  update(dt) {
    this.lifetime -= dt;
    this.bobOffset = Math.sin(Date.now() * 0.005 * this.bobSpeed) * 3;

    if (this.lifetime <= 0) {
      this.alive = false;
    }
  }

  render(ctx) {
    // Blink when about to expire
    if (this.lifetime < this.blinkStart) {
      if (Math.floor(this.lifetime * 6) % 2 === 0) return;
    }

    const drawX = this.x + this.width / 2 - this.spriteWidth / 2;
    const drawY = this.y + this.height / 2 - this.spriteHeight / 2 + this.bobOffset;

    // Glow effect
    ctx.shadowColor = '#ff0000';
    ctx.shadowBlur = 8;
    ctx.drawImage(this.sprite, drawX, drawY);
    ctx.shadowBlur = 0;
  }
}

export function shouldDropPowerUp() {
  return Math.random() < CONFIG.POWERUP.DROP_CHANCE;
}
