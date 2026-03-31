import { CONFIG } from '../config/game-config.js';
import { getSprite } from '../assets/sprites.js';

export class Bullet {
  constructor(x, y, dirX, dirY, isPlayer = true, speed = null) {
    this.isPlayer = isPlayer;
    const bulletSpeed = speed || (isPlayer ? CONFIG.PLAYER.BULLET_SPEED : CONFIG.ENEMY.shooter.bulletSpeed);
    const size = isPlayer ? CONFIG.BULLET.SIZE : CONFIG.BULLET.ENEMY_SIZE;

    this.width = size;
    this.height = size;
    this.x = x - this.width / 2;
    this.y = y - this.height / 2;
    this.alive = true;

    // Normalize direction
    const len = Math.sqrt(dirX * dirX + dirY * dirY);
    if (len > 0) {
      this.vx = (dirX / len) * bulletSpeed;
      this.vy = (dirY / len) * bulletSpeed;
    } else {
      this.vx = 0;
      this.vy = -bulletSpeed;
    }

    this.sprite = getSprite(isPlayer ? 'bullet_player' : 'bullet_enemy');
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Remove if out of bounds
    if (
      this.x < -20 || this.x > CONFIG.WIDTH + 20 ||
      this.y < -20 || this.y > CONFIG.HEIGHT + 20
    ) {
      this.alive = false;
    }
  }

  render(ctx) {
    if (this.sprite) {
      ctx.drawImage(this.sprite, this.x, this.y, this.width, this.height);
    } else {
      ctx.fillStyle = this.isPlayer ? CONFIG.BULLET.PLAYER_COLOR : CONFIG.BULLET.ENEMY_COLOR;
      ctx.fillRect(this.x, this.y, this.width, this.height);
    }
  }
}
