import { CONFIG } from '../config/game-config.js';

class Particle {
  constructor(x, y, vx, vy, color, lifetime, size = 3) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.lifetime = lifetime;
    this.maxLifetime = lifetime;
    this.size = size;
    this.alive = true;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 0.98;
    this.vy *= 0.98;
    this.lifetime -= dt;
    if (this.lifetime <= 0) {
      this.alive = false;
    }
  }

  render(ctx) {
    const alpha = Math.max(0, this.lifetime / this.maxLifetime);
    const currentSize = this.size * alpha;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.fillRect(
      this.x - currentSize / 2,
      this.y - currentSize / 2,
      currentSize,
      currentSize
    );
    ctx.globalAlpha = 1;
  }
}

export class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  // Enemy death explosion
  emitDeath(x, y, color) {
    const count = CONFIG.PARTICLE.DEATH_COUNT_MIN +
      Math.floor(Math.random() * (CONFIG.PARTICLE.DEATH_COUNT_MAX - CONFIG.PARTICLE.DEATH_COUNT_MIN));
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const speed = 50 + Math.random() * 150;
      const lifetime = CONFIG.PARTICLE.DEATH_LIFETIME_MIN +
        Math.random() * (CONFIG.PARTICLE.DEATH_LIFETIME_MAX - CONFIG.PARTICLE.DEATH_LIFETIME_MIN);
      this.particles.push(new Particle(
        x, y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        color || CONFIG.PARTICLE.COLOR,
        lifetime,
        2 + Math.random() * 3
      ));
    }
  }

  // Player hit effect
  emitHit(x, y) {
    const count = CONFIG.PARTICLE.HIT_COUNT_MIN +
      Math.floor(Math.random() * (CONFIG.PARTICLE.HIT_COUNT_MAX - CONFIG.PARTICLE.HIT_COUNT_MIN));
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 30 + Math.random() * 100;
      this.particles.push(new Particle(
        x, y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        '#ff0000',
        0.3 + Math.random() * 0.3,
        2 + Math.random() * 2
      ));
    }
  }

  // Power-up pickup effect
  emitPowerUp(x, y) {
    for (let i = 0; i < CONFIG.PARTICLE.POWERUP_COUNT; i++) {
      const angle = (Math.PI * 2 * i) / CONFIG.PARTICLE.POWERUP_COUNT;
      const speed = 60 + Math.random() * 80;
      this.particles.push(new Particle(
        x, y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        CONFIG.PALETTE.powerup,
        0.4 + Math.random() * 0.3,
        3
      ));
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].update(dt);
      if (!this.particles[i].alive) {
        this.particles.splice(i, 1);
      }
    }
  }

  render(ctx) {
    for (const p of this.particles) {
      p.render(ctx);
    }
  }

  clear() {
    this.particles = [];
  }
}
