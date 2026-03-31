import { CONFIG } from '../config/game-config.js';
import { getSprite } from '../assets/sprites.js';
import { Bullet } from './bullet.js';
import { playSound } from '../assets/sounds.js';

export class Enemy {
  constructor(type, x, y, config = {}) {
    this.type = type;
    const defaults = CONFIG.ENEMY[type] || CONFIG.ENEMY.charger;

    this.x = x;
    this.y = y;
    this.speed = config.speed || defaults.speed;
    this.health = config.health || defaults.health;
    this.maxHealth = this.health;
    this.scoreValue = config.score || defaults.score;
    this.color = defaults.color;
    this.hitbox = config.hitbox || defaults.hitbox || 14;
    this.width = this.hitbox;
    this.height = this.hitbox;
    this.alive = true;

    // Shooter-specific
    this.fireRate = config.fireRate || defaults.fireRate || 0;
    this.fireCooldown = this.fireRate * Math.random(); // stagger initial shots
    this.bulletSpeed = config.bulletSpeed || defaults.bulletSpeed || 250;
    this.preferredDistance = config.preferredDistance || defaults.preferredDistance || 200;

    // Splitter-specific
    this.isSmall = type === 'splitter_small';

    // Movement
    this.vx = 0;
    this.vy = 0;

    // Flash on hit
    this.flashTimer = 0;

    this.sprite = getSprite(config.sprite || type);
    this.spriteWidth = this.sprite.width;
    this.spriteHeight = this.sprite.height;
  }

  update(dt, playerX, playerY) {
    const dx = playerX - (this.x + this.width / 2);
    const dy = playerY - (this.y + this.height / 2);
    const dist = Math.sqrt(dx * dx + dy * dy);
    const nx = dist > 0 ? dx / dist : 0;
    const ny = dist > 0 ? dy / dist : 0;

    let bullet = null;

    switch (this.type) {
      case 'charger':
      case 'boss':
      case 'splitter':
      case 'splitter_small':
        // Move directly toward player
        this.vx = nx * this.speed;
        this.vy = ny * this.speed;
        break;

      case 'shooter':
        // Maintain preferred distance from player
        if (dist > this.preferredDistance + 30) {
          // Move closer
          this.vx = nx * this.speed;
          this.vy = ny * this.speed;
        } else if (dist < this.preferredDistance - 30) {
          // Move away
          this.vx = -nx * this.speed;
          this.vy = -ny * this.speed;
        } else {
          // Strafe
          this.vx = -ny * this.speed * 0.5;
          this.vy = nx * this.speed * 0.5;
        }

        // Shoot at player
        this.fireCooldown -= dt;
        if (this.fireCooldown <= 0) {
          this.fireCooldown = this.fireRate;
          playSound('enemyShoot');
          bullet = new Bullet(
            this.x + this.width / 2,
            this.y + this.height / 2,
            nx, ny,
            false,
            this.bulletSpeed
          );
        }
        break;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Keep on screen (with some margin)
    this.x = Math.max(-this.width, Math.min(CONFIG.WIDTH, this.x));
    this.y = Math.max(-this.height, Math.min(CONFIG.HEIGHT, this.y));

    // Flash timer
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
    }

    return bullet;
  }

  takeDamage(amount = 1) {
    this.health -= amount;
    this.flashTimer = 0.1;
    playSound('hit');

    if (this.health <= 0) {
      this.alive = false;
      // Only play death sounds if not already dead (prevent double-play from auto weapons)
      if (!this._deathSoundPlayed) {
        this._deathSoundPlayed = true;
        playSound('death');
        playSound('explosion');
      }
      return true; // died
    }
    return false;
  }

  // Returns array of child enemies if this is a splitter
  onDeath() {
    if (this.type === 'splitter' && !this.isSmall) {
      const children = [];
      for (let i = 0; i < 2; i++) {
        const offsetX = (i === 0 ? -15 : 15);
        const offsetY = (Math.random() - 0.5) * 20;
        children.push(new Enemy('splitter_small', this.x + offsetX, this.y + offsetY));
      }
      return children;
    }
    return [];
  }

  render(ctx) {
    const drawX = this.x + this.width / 2 - this.spriteWidth / 2;
    const drawY = this.y + this.height / 2 - this.spriteHeight / 2;

    // Flash white on hit
    if (this.flashTimer > 0) {
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(drawX, drawY, this.spriteWidth, this.spriteHeight);
      ctx.globalAlpha = 1;
    }

    ctx.drawImage(this.sprite, drawX, drawY);

    // Health bar for multi-health enemies
    if (this.maxHealth > 1) {
      const barWidth = this.spriteWidth;
      const barHeight = 3;
      const barX = drawX;
      const barY = drawY - 6;
      const healthRatio = this.health / this.maxHealth;

      ctx.fillStyle = '#333333';
      ctx.fillRect(barX, barY, barWidth, barHeight);
      ctx.fillStyle = healthRatio > 0.5 ? '#00ff00' : healthRatio > 0.25 ? '#ffff00' : '#ff0000';
      ctx.fillRect(barX, barY, barWidth * healthRatio, barHeight);
    }
  }
}
