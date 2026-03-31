import { CONFIG } from '../config/game-config.js';
import { getSprite } from '../assets/sprites.js';
import { playSound } from '../assets/sounds.js';

/**
 * XP Gem — Dropped by enemies on death. Provides experience points.
 * Sizes: small (1 XP), medium (5 XP), large (20 XP).
 * Auto-collected when within magnet range.
 */

const GEM_TYPES = {
  small:  { xp: 1,  size: 6,  color: '#4488ff', sprite: 'xp_gem_small' },
  medium: { xp: 5,  size: 8,  color: '#00ff80', sprite: 'xp_gem_medium' },
  large:  { xp: 20, size: 10, color: '#ffff00', sprite: 'xp_gem_large' },
};

export class XpGem {
  constructor(x, y, xpValue) {
    // Determine gem type based on xp value
    let gemType;
    if (xpValue >= 20) {
      gemType = GEM_TYPES.large;
    } else if (xpValue >= 5) {
      gemType = GEM_TYPES.medium;
    } else {
      gemType = GEM_TYPES.small;
    }

    this.xpValue = xpValue;
    this.gemType = gemType;
    this.x = x - gemType.size / 2;
    this.y = y - gemType.size / 2;
    this.width = gemType.size;
    this.height = gemType.size;
    this.alive = true;

    // Lifetime
    this.lifetime = 30; // Gems last 30 seconds

    // Physics — slight random scatter on spawn
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 60;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.friction = 5;

    // Magnet attraction state
    this.attracted = false;
    this.attractSpeed = 0;

    // Visual
    this.bobOffset = 0;
    this.bobPhase = Math.random() * Math.PI * 2;
    this.sprite = getSprite(gemType.sprite);
  }

  /**
   * Update gem position. Handles scatter physics, magnet attraction, and lifetime.
   * @param {number} dt
   * @param {number} playerX - Player center X
   * @param {number} playerY - Player center Y
   * @param {number} magnetRange - XP pickup range (base + passive bonus)
   */
  update(dt, playerX, playerY, magnetRange) {
    this.lifetime -= dt;
    if (this.lifetime <= 0) {
      this.alive = false;
      return;
    }

    // Scatter friction (initial burst)
    if (Math.abs(this.vx) > 0.5 || Math.abs(this.vy) > 0.5) {
      this.vx -= this.vx * this.friction * dt;
      this.vy -= this.vy * this.friction * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
    }

    // Check magnet range
    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;
    const dx = playerX - cx;
    const dy = playerY - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < magnetRange) {
      this.attracted = true;
    }

    // Attracted: fly toward player
    if (this.attracted) {
      this.attractSpeed = Math.min(this.attractSpeed + 800 * dt, 600);
      if (dist > 1) {
        const nx = dx / dist;
        const ny = dy / dist;
        this.x += nx * this.attractSpeed * dt;
        this.y += ny * this.attractSpeed * dt;
      }
    }

    // Bob animation
    this.bobOffset = Math.sin((Date.now() * 0.004) + this.bobPhase) * 2;

    // Clamp to screen
    this.x = Math.max(-this.width, Math.min(CONFIG.WIDTH, this.x));
    this.y = Math.max(-this.height, Math.min(CONFIG.HEIGHT, this.y));
  }

  render(ctx) {
    // Blink when about to expire (last 5 seconds)
    if (this.lifetime < 5) {
      if (Math.floor(this.lifetime * 6) % 2 === 0) return;
    }

    const drawX = this.x;
    const drawY = this.y + this.bobOffset;

    // Glow effect
    ctx.shadowColor = this.gemType.color;
    ctx.shadowBlur = 6;

    if (this.sprite) {
      ctx.drawImage(this.sprite, drawX, drawY, this.width, this.height);
    } else {
      // Fallback: draw a diamond shape
      ctx.fillStyle = this.gemType.color;
      const cx = drawX + this.width / 2;
      const cy = drawY + this.height / 2;
      const hw = this.width / 2;
      const hh = this.height / 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh);
      ctx.lineTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx - hw, cy);
      ctx.closePath();
      ctx.fill();
    }

    ctx.shadowBlur = 0;
  }
}

/**
 * Determine XP drops for an enemy type.
 * @param {string} enemyType
 * @returns {number} XP value
 */
export function getXpValueForEnemy(enemyType) {
  switch (enemyType) {
    case 'charger':       return 1;
    case 'splitter_small': return 1;
    case 'shooter':       return 3;
    case 'splitter':      return 5;
    case 'boss':          return 50;
    default:              return 1;
  }
}
