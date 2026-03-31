import { CONFIG } from '../config/game-config.js';
import { getSprite } from '../assets/sprites.js';
import { Bullet } from './bullet.js';
import { playSound } from '../assets/sounds.js';

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = CONFIG.PLAYER.HITBOX;
    this.height = CONFIG.PLAYER.HITBOX;
    this.alive = true;

    this.health = CONFIG.PLAYER.MAX_HEALTH;
    this.maxHealth = CONFIG.PLAYER.MAX_HEALTH;
    this.speed = CONFIG.PLAYER.SPEED;
    this.baseSpeed = CONFIG.PLAYER.SPEED;
    this.fireRate = CONFIG.PLAYER.FIRE_RATE;
    this.baseFireRate = CONFIG.PLAYER.FIRE_RATE;
    this.fireCooldown = 0;

    // Stats
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.killCount = 0;
    this.score = 0;

    // Invincibility
    this.invincible = false;
    this.invincibleTimer = 0;
    this.blinkTimer = 0;
    this.visible = true;

    // Shield power-up (kept for health pickups)
    this.shield = false;
    this.shieldTimer = 0;

    // Direction for shooting (aim towards mouse or last movement)
    this.aimX = 0;
    this.aimY = -1;

    this.sprite = getSprite('player');
    this.spriteWidth = this.sprite.width;
    this.spriteHeight = this.sprite.height;
  }

  /**
   * Original update method (for compatibility).
   */
  update(dt, input) {
    this.updateWithBonuses(dt, input, {});
  }

  /**
   * Update with passive stat bonuses applied.
   * @param {number} dt
   * @param {object} input
   * @param {object} bonuses - { speedMultiplier, cooldownReduction, ... }
   */
  updateWithBonuses(dt, input, bonuses) {
    // Movement
    let dx = 0;
    let dy = 0;
    if (input.isMovingLeft()) dx -= 1;
    if (input.isMovingRight()) dx += 1;
    if (input.isMovingUp()) dy -= 1;
    if (input.isMovingDown()) dy += 1;

    // Normalize diagonal movement
    if (dx !== 0 && dy !== 0) {
      const diag = 1 / Math.sqrt(2);
      dx *= diag;
      dy *= diag;
    }

    // Update aim direction based on mouse position
    const centerX = this.x + this.width / 2;
    const centerY = this.y + this.height / 2;
    const mouseAimX = input.mouseX - centerX;
    const mouseAimY = input.mouseY - centerY;
    const aimLen = Math.sqrt(mouseAimX * mouseAimX + mouseAimY * mouseAimY);
    if (aimLen > 5) {
      this.aimX = mouseAimX / aimLen;
      this.aimY = mouseAimY / aimLen;
    } else if (dx !== 0 || dy !== 0) {
      this.aimX = dx;
      this.aimY = dy;
    }

    // Apply speed with passive bonus
    const effectiveSpeed = this.baseSpeed * (1 + (bonuses.speedMultiplier || 0));
    this.x += dx * effectiveSpeed * dt;
    this.y += dy * effectiveSpeed * dt;

    // Clamp to bounds
    this.x = Math.max(0, Math.min(CONFIG.WIDTH - this.width, this.x));
    this.y = Math.max(0, Math.min(CONFIG.HEIGHT - this.height, this.y));

    // Invincibility timer
    if (this.invincible) {
      this.invincibleTimer -= dt;
      this.blinkTimer += dt;
      this.visible = Math.floor(this.blinkTimer * 10) % 2 === 0;
      if (this.invincibleTimer <= 0) {
        this.invincible = false;
        this.visible = true;
      }
    }

    // Shield timer
    if (this.shield) {
      this.shieldTimer -= dt;
      if (this.shieldTimer <= 0) {
        this.shield = false;
      }
    }

    // Fire cooldown
    this.fireCooldown -= dt;

    return null;
  }

  /**
   * Original shoot method (for compatibility).
   */
  shoot(input) {
    return this.shootWithStats(input, null, {});
  }

  /**
   * Shoot with weapon stats and passive bonuses.
   * @param {object} input
   * @param {object|null} weaponStats - { damage, fireRate, bulletSpeed, piercing }
   * @param {object} bonuses - { cooldownReduction, damageMultiplier }
   * @returns {Bullet|null}
   */
  shootWithStats(input, weaponStats, bonuses) {
    if (!input.isShooting()) return null;

    // Calculate effective fire rate
    let effectiveFireRate;
    if (weaponStats) {
      effectiveFireRate = weaponStats.fireRate * (1 - (bonuses.cooldownReduction || 0));
    } else {
      effectiveFireRate = this.baseFireRate;
    }

    if (this.fireCooldown > 0) return null;

    this.fireCooldown = effectiveFireRate;
    this.shotsFired++;

    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;

    const bulletSpeed = weaponStats ? weaponStats.bulletSpeed : CONFIG.PLAYER.BULLET_SPEED;

    playSound('shoot');

    const bullet = new Bullet(cx, cy, this.aimX, this.aimY, true, bulletSpeed);
    // Don't set weaponDamage here — game.js handles main weapon damage separately
    return bullet;
  }

  takeDamage() {
    if (this.invincible) return false;

    if (this.shield) {
      this.shield = false;
      this.shieldTimer = 0;
      playSound('shieldHit');
      this.invincible = true;
      this.invincibleTimer = 0.5;
      this.blinkTimer = 0;
      return false;
    }

    this.health--;
    playSound('hurt');

    if (this.health <= 0) {
      this.alive = false;
      return true; // died
    }

    // Start invincibility
    this.invincible = true;
    this.invincibleTimer = CONFIG.PLAYER.INVINCIBLE_TIME;
    this.blinkTimer = 0;
    return false;
  }

  applyPowerUp(type) {
    playSound('powerup');
    switch (type) {
      case 'health':
        this.health = Math.min(this.health + 1, this.maxHealth);
        break;
      case 'shield':
        this.shield = true;
        this.shieldTimer = CONFIG.POWERUP.shield.duration;
        break;
    }
  }

  render(ctx) {
    if (!this.visible) return;

    const drawX = this.x + this.width / 2 - this.spriteWidth / 2;
    const drawY = this.y + this.height / 2 - this.spriteHeight / 2;

    ctx.drawImage(this.sprite, drawX, drawY);

    // Draw shield overlay
    if (this.shield) {
      ctx.strokeStyle = CONFIG.POWERUP.shield.color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.5 + Math.sin(Date.now() * 0.01) * 0.3;
      ctx.beginPath();
      ctx.arc(
        this.x + this.width / 2,
        this.y + this.height / 2,
        this.width,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}
