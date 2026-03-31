import { CONFIG } from '../config/game-config.js';
import { WEAPON_DEFS } from '../config/weapon-defs.js';
import { Bullet } from './bullet.js';
import { playSound } from '../assets/sounds.js';

/**
 * Auto-Weapon System — Independent auto-firing weapons.
 * Each weapon class updates and renders independently.
 */

// ===== Sentry Drone =====

export class SentryDrone {
  constructor() {
    this.id = 'sentry_drone';
    this.cooldownTimer = 0;

    // Drone visual position (orbits player slightly)
    this.orbitAngle = 0;
    this.orbitRadius = 25;
    this.orbitSpeed = 1.5;
  }

  /**
   * @param {number} dt
   * @param {object} player
   * @param {Array} enemies
   * @param {Array} playerBullets - Push new bullets here
   * @param {number} level - Current weapon level (1-based)
   * @param {object} bonuses - { cooldownReduction, damageMultiplier }
   */
  update(dt, player, enemies, playerBullets, level, bonuses) {
    const def = WEAPON_DEFS.sentry_drone;
    const stats = def.levels[level - 1];
    if (!stats) return;

    // Orbit around player
    this.orbitAngle += this.orbitSpeed * dt;
    const droneX = player.x + player.width / 2 + Math.cos(this.orbitAngle) * this.orbitRadius;
    const droneY = player.y + player.height / 2 + Math.sin(this.orbitAngle) * this.orbitRadius;

    // Cooldown
    const effectiveFireRate = stats.fireRate * (1 - (bonuses.cooldownReduction || 0));
    this.cooldownTimer -= dt;

    if (this.cooldownTimer <= 0) {
      // Find nearest enemies within range
      const targets = this._findNearestEnemies(droneX, droneY, enemies, stats.range, stats.projectiles);

      for (const target of targets) {
        const dx = (target.x + target.width / 2) - droneX;
        const dy = (target.y + target.height / 2) - droneY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 0) {
          const bullet = new Bullet(droneX, droneY, dx / dist, dy / dist, true, 400);
          // Store base damage on bullet for damage calculation
          bullet.weaponDamage = Math.floor(stats.damage * (1 + (bonuses.damageMultiplier || 0)));
          playerBullets.push(bullet);
        }
      }

      if (targets.length > 0) {
        playSound('droneShot');
        this.cooldownTimer = effectiveFireRate;
      }
    }
  }

  _findNearestEnemies(x, y, enemies, range, count) {
    const inRange = [];
    for (const enemy of enemies) {
      if (!enemy.alive) continue;
      const dx = (enemy.x + enemy.width / 2) - x;
      const dy = (enemy.y + enemy.height / 2) - y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= range) {
        inRange.push({ enemy, dist });
      }
    }
    inRange.sort((a, b) => a.dist - b.dist);
    return inRange.slice(0, count).map(e => e.enemy);
  }

  render(ctx, player) {
    const droneX = player.x + player.width / 2 + Math.cos(this.orbitAngle) * this.orbitRadius;
    const droneY = player.y + player.height / 2 + Math.sin(this.orbitAngle) * this.orbitRadius;

    // Draw small cyan triangle (drone)
    ctx.fillStyle = '#00ffff';
    ctx.beginPath();
    const size = 5;
    const angle = this.orbitAngle + Math.PI;
    ctx.moveTo(droneX + Math.cos(angle) * size, droneY + Math.sin(angle) * size);
    ctx.lineTo(droneX + Math.cos(angle + 2.3) * size * 0.7, droneY + Math.sin(angle + 2.3) * size * 0.7);
    ctx.lineTo(droneX + Math.cos(angle - 2.3) * size * 0.7, droneY + Math.sin(angle - 2.3) * size * 0.7);
    ctx.closePath();
    ctx.fill();

    // Glow
    ctx.shadowColor = '#00ffff';
    ctx.shadowBlur = 4;
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

// ===== Orbit Blades =====

// Auto-incrementing ID for orbit blade hit tracking
let _nextEnemyHitId = 0;

export class OrbitBlades {
  constructor() {
    this.id = 'orbit_blades';
    this.angle = 0;

    // Track damage cooldown per enemy (prevent infinite damage per frame)
    this._hitCooldowns = new Map();
    this._hitCooldownDuration = 0.3; // seconds between hits on same enemy
  }

  /**
   * @param {number} dt
   * @param {object} player
   * @param {Array} enemies
   * @param {number} level
   * @param {object} bonuses
   * @param {object} particles - ParticleSystem for hit effects
   */
  update(dt, player, enemies, level, bonuses, particles) {
    const def = WEAPON_DEFS.orbit_blades;
    const stats = def.levels[level - 1];
    if (!stats) return;

    // Rotate blades
    this.angle += stats.speed * dt;

    // Update hit cooldowns
    for (const [key, timer] of this._hitCooldowns.entries()) {
      const newTimer = timer - dt;
      if (newTimer <= 0) {
        this._hitCooldowns.delete(key);
      } else {
        this._hitCooldowns.set(key, newTimer);
      }
    }

    // Check blade-enemy collisions
    const pcx = player.x + player.width / 2;
    const pcy = player.y + player.height / 2;
    const bladeCount = stats.count;
    const effectiveDamage = Math.floor(stats.damage * (1 + (bonuses.damageMultiplier || 0)));

    for (let i = 0; i < bladeCount; i++) {
      const bladeAngle = this.angle + (Math.PI * 2 * i) / bladeCount;
      const bx = pcx + Math.cos(bladeAngle) * stats.radius;
      const by = pcy + Math.sin(bladeAngle) * stats.radius;
      const bladeHitbox = 10; // blade collision radius

      for (const enemy of enemies) {
        if (!enemy.alive) continue;

        // Assign stable identity for hit tracking
        if (enemy._bladeHitId === undefined) {
          enemy._bladeHitId = _nextEnemyHitId++;
        }

        // Check if already hit recently
        const hitKey = `${i}_${enemy._bladeHitId}`;
        if (this._hitCooldowns.has(hitKey)) continue;

        const ex = enemy.x + enemy.width / 2;
        const ey = enemy.y + enemy.height / 2;
        const dx = bx - ex;
        const dy = by - ey;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < bladeHitbox + enemy.width / 2) {
          // Hit!
          this._hitCooldowns.set(hitKey, this._hitCooldownDuration);
          const killed = enemy.takeDamage(effectiveDamage);
          playSound('bladeHit');

          if (particles) {
            particles.emitHit(ex, ey);
          }

          // Return killed enemy info via callback-style (game.js handles kill logic)
          if (killed) {
            enemy._killedByAutoWeapon = true;
          }
        }
      }
    }
  }

  render(ctx, player, level) {
    const def = WEAPON_DEFS.orbit_blades;
    const stats = def.levels[level - 1];
    if (!stats) return;

    const pcx = player.x + player.width / 2;
    const pcy = player.y + player.height / 2;
    const bladeCount = stats.count;

    for (let i = 0; i < bladeCount; i++) {
      const bladeAngle = this.angle + (Math.PI * 2 * i) / bladeCount;
      const bx = pcx + Math.cos(bladeAngle) * stats.radius;
      const by = pcy + Math.sin(bladeAngle) * stats.radius;

      // Draw blade
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(bladeAngle + Math.PI / 2);

      // Blade shape (white/cyan elongated diamond)
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#00ffff';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(3, 0);
      ctx.lineTo(0, 6);
      ctx.lineTo(-3, 0);
      ctx.closePath();
      ctx.fill();

      // Inner glow
      ctx.fillStyle = '#00ffff';
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(2, 0);
      ctx.lineTo(0, 4);
      ctx.lineTo(-2, 0);
      ctx.closePath();
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.restore();
    }

    // Draw orbit trail (subtle)
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(pcx, pcy, stats.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// ===== Arc Emitter =====

export class ArcEmitter {
  constructor() {
    this.id = 'arc_emitter';
    this.cooldownTimer = 0;

    // Active arcs for visual rendering
    this.activeArcs = []; // { points: [{x,y}], timer: 0.3 }
  }

  /**
   * @param {number} dt
   * @param {object} player
   * @param {Array} enemies
   * @param {number} level
   * @param {object} bonuses
   */
  update(dt, player, enemies, level, bonuses) {
    const def = WEAPON_DEFS.arc_emitter;
    const stats = def.levels[level - 1];
    if (!stats) return;

    // Update active arcs (visual)
    for (let i = this.activeArcs.length - 1; i >= 0; i--) {
      this.activeArcs[i].timer -= dt;
      if (this.activeArcs[i].timer <= 0) {
        this.activeArcs.splice(i, 1);
      }
    }

    // Cooldown
    const effectiveCooldown = stats.cooldown * (1 - (bonuses.cooldownReduction || 0));
    this.cooldownTimer -= dt;

    if (this.cooldownTimer <= 0) {
      this.cooldownTimer = effectiveCooldown;

      // Find nearest enemy
      const pcx = player.x + player.width / 2;
      const pcy = player.y + player.height / 2;

      const sortedEnemies = enemies
        .filter(e => e.alive)
        .map(e => {
          const dx = (e.x + e.width / 2) - pcx;
          const dy = (e.y + e.height / 2) - pcy;
          return { enemy: e, dist: Math.sqrt(dx * dx + dy * dy) };
        })
        .sort((a, b) => a.dist - b.dist);

      if (sortedEnemies.length === 0) return;

      // First target must be within range
      if (sortedEnemies[0].dist > stats.range) return;

      const effectiveDamage = Math.floor(stats.damage * (1 + (bonuses.damageMultiplier || 0)));

      // Chain lightning
      const hitEnemies = new Set();
      const arcPoints = [];
      let currentX = pcx;
      let currentY = pcy;

      // First target
      const firstTarget = sortedEnemies[0].enemy;
      hitEnemies.add(firstTarget);
      const killed = firstTarget.takeDamage(effectiveDamage);
      if (killed) {
        firstTarget._killedByAutoWeapon = true;
      }

      arcPoints.push({ x: currentX, y: currentY });
      currentX = firstTarget.x + firstTarget.width / 2;
      currentY = firstTarget.y + firstTarget.height / 2;
      arcPoints.push({ x: currentX, y: currentY });

      // Chain to additional enemies
      for (let chain = 1; chain < stats.chains; chain++) {
        let bestTarget = null;
        let bestDist = Infinity;

        for (const enemy of enemies) {
          if (!enemy.alive || hitEnemies.has(enemy)) continue;
          const dx = (enemy.x + enemy.width / 2) - currentX;
          const dy = (enemy.y + enemy.height / 2) - currentY;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist <= stats.range && dist < bestDist) {
            bestDist = dist;
            bestTarget = enemy;
          }
        }

        if (!bestTarget) break;

        hitEnemies.add(bestTarget);
        const chainKilled = bestTarget.takeDamage(effectiveDamage);
        if (chainKilled) {
          bestTarget._killedByAutoWeapon = true;
        }

        currentX = bestTarget.x + bestTarget.width / 2;
        currentY = bestTarget.y + bestTarget.height / 2;
        arcPoints.push({ x: currentX, y: currentY });
      }

      // Store arc for rendering
      if (arcPoints.length >= 2) {
        this.activeArcs.push({ points: arcPoints, timer: 0.3 });
        playSound('arcZap');
      }
    }
  }

  render(ctx) {
    // Draw active lightning arcs
    for (const arc of this.activeArcs) {
      const alpha = Math.min(1, arc.timer / 0.15);

      for (let i = 0; i < arc.points.length - 1; i++) {
        const p1 = arc.points[i];
        const p2 = arc.points[i + 1];

        // Main bolt
        ctx.strokeStyle = `rgba(100, 200, 255, ${alpha})`;
        ctx.lineWidth = 3;
        ctx.shadowColor = '#4488ff';
        ctx.shadowBlur = 8;

        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);

        // Jagged lightning segments
        const segments = 5;
        const dx = (p2.x - p1.x) / segments;
        const dy = (p2.y - p1.y) / segments;

        for (let s = 1; s < segments; s++) {
          const jx = p1.x + dx * s + (Math.random() - 0.5) * 12;
          const jy = p1.y + dy * s + (Math.random() - 0.5) * 12;
          ctx.lineTo(jx, jy);
        }

        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        // Inner bright core
        ctx.strokeStyle = `rgba(200, 230, 255, ${alpha * 0.8})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }

      ctx.shadowBlur = 0;
    }
  }
}
