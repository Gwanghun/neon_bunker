import { CONFIG } from '../config/game-config.js';
import { Renderer } from './renderer.js';
import { Input } from './input.js';
import { checkCollision } from './collision.js';
import { Player } from '../entities/player.js';
import { Enemy } from '../entities/enemy.js';
import { PowerUp } from '../entities/powerup.js';
import { XpGem, getXpValueForEnemy } from '../entities/xp-gem.js';
import { SentryDrone, OrbitBlades, ArcEmitter } from '../entities/auto-weapons.js';
import { ParticleSystem } from '../systems/particle.js';
import { ScoreSystem } from '../systems/score.js';
import { UISystem } from '../systems/ui.js';
import { Inventory } from '../systems/inventory.js';
import { LevelUpUI } from '../systems/levelup-ui.js';
import { preloadSprites } from '../assets/sprites.js';
import { initSounds, playSound } from '../assets/sounds.js';

// AI System imports
import { DifficultyAgent } from '../ai/difficulty-agent.js';
import { BalanceAgent } from '../ai/balance-agent.js';
import { WaveManager } from '../systems/wave-manager.js';
import { DebugOverlay } from '../systems/debug-overlay.js';
import { AI_CONFIG } from '../config/ai-config.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.input = new Input(canvas);
    this.ctx = this.renderer.ctx;

    // State: menu | playing | paused | gameover | levelup | runcomplete
    this.state = 'menu';

    // Entities
    this.player = null;
    this.enemies = [];
    this.playerBullets = [];
    this.enemyBullets = [];
    this.powerups = [];
    this.xpGems = [];

    // Systems
    this.particles = new ParticleSystem();
    this.scoreSystem = new ScoreSystem();
    this.ui = new UISystem();
    this.inventory = new Inventory();
    this.levelUpUI = new LevelUpUI();

    // Auto-weapon instances (created when acquired)
    this.autoWeapons = {};

    // AI Systems
    this.difficultyAgent = new DifficultyAgent();
    this.balanceAgent = new BalanceAgent();
    this.waveManager = new WaveManager(this);
    this.debugOverlay = new DebugOverlay();

    // Wave tracking (maintained for API compatibility)
    this.wave = 0;
    this.waveEnemiesRemaining = 0;
    this.waveTimeElapsed = 0;

    // Timing
    this.lastTime = 0;
    this.survivalTime = 0;

    // XP / Level system
    this.xp = 0;
    this.xpToNextLevel = 10;
    this.playerLevel = 1;

    // Run timer (12 minutes = 720 seconds)
    this.runTimer = 720;
    this.runTimeElapsed = 0;

    // Pause toggle debounce
    this.pauseDebounce = false;

    // Init
    preloadSprites();
    initSounds();
  }

  start() {
    requestAnimationFrame((t) => {
      this.lastTime = t;
      this.loop(t);
    });
  }

  loop(timestamp) {
    const rawDt = (timestamp - this.lastTime) / 1000;
    this.lastTime = timestamp;
    const dt = Math.min(rawDt, CONFIG.DT_CAP);

    this.handleInput();
    this.update(dt);
    this.render();

    requestAnimationFrame((t) => this.loop(t));
  }

  handleInput() {
    // Debug overlay toggle (backtick key)
    if (this.input.consumeKey(AI_CONFIG.debug.toggleKey)) {
      this.debugOverlay.toggle();
    }

    switch (this.state) {
      case 'menu':
        if (this.input.consumeKey('Enter')) {
          playSound('select');
          this.startGame();
        }
        break;

      case 'playing':
        if (this.input.consumeKey('Escape') || this.input.consumeKey('KeyP')) {
          this.state = 'paused';
          playSound('select');
        }
        break;

      case 'paused':
        if (this.input.consumeKey('Escape') || this.input.consumeKey('KeyP')) {
          this.state = 'playing';
          playSound('select');
        }
        break;

      case 'levelup':
        // Handled in update() via levelUpUI.handleInput
        break;

      case 'gameover':
      case 'runcomplete':
        if (this.input.consumeKey('Enter')) {
          playSound('select');
          this.startGame();
        }
        break;
    }
  }

  startGame() {
    this.state = 'playing';
    this.player = new Player(
      CONFIG.WIDTH / 2 - CONFIG.PLAYER.HITBOX / 2,
      CONFIG.HEIGHT / 2 - CONFIG.PLAYER.HITBOX / 2
    );
    this.enemies = [];
    this.playerBullets = [];
    this.enemyBullets = [];
    this.powerups = [];
    this.xpGems = [];
    this.particles.clear();
    this.scoreSystem.reset();
    this.wave = 0;
    this.waveEnemiesRemaining = 0;
    this.waveTimeElapsed = 0;
    this.survivalTime = 0;

    // XP / Level reset
    this.xp = 0;
    this.playerLevel = 1;
    this.xpToNextLevel = this._calcXpToNextLevel(1);

    // Run timer reset
    this.runTimer = 720;
    this.runTimeElapsed = 0;

    // Inventory
    this.inventory.reset();
    this.autoWeapons = {};

    // Level-up UI
    this.levelUpUI = new LevelUpUI();

    // Reset AI systems
    this.difficultyAgent.reset();
    this.balanceAgent.reset();
    this.waveManager.reset();
    this.waveManager.start();
  }

  _calcXpToNextLevel(level) {
    return Math.floor(10 * Math.pow(1.2, level));
  }

  update(dt) {
    // Level-up state: only update the UI
    if (this.state === 'levelup') {
      this.levelUpUI.update(dt);

      const choice = this.levelUpUI.handleInput(this.input);
      if (choice) {
        this.levelUpUI.applyChoice(choice, this.inventory);
        this._onInventoryChanged();
        this.state = 'playing';
      }
      return;
    }

    if (this.state !== 'playing') return;

    this.survivalTime += dt;
    this.waveTimeElapsed += dt;

    // Run timer
    this.runTimeElapsed += dt;
    this.runTimer -= dt;
    if (this.runTimer <= 0) {
      this.runTimer = 0;
      this._onRunComplete();
      return;
    }

    // Get passive bonuses
    const bonuses = this.inventory.getStatBonuses();

    // Update player (with passive bonuses)
    this.player.updateWithBonuses(dt, this.input, bonuses);
    const mainWeaponStats = this.inventory.getWeaponStats('neon_sidearm');
    const bullet = this.player.shootWithStats(this.input, mainWeaponStats, bonuses);
    if (bullet) {
      this.playerBullets.push(bullet);
    }

    // Update auto-weapons
    for (const [weaponId, weapon] of Object.entries(this.autoWeapons)) {
      const weaponData = this.inventory.getWeapon(weaponId);
      if (!weaponData) continue;

      if (weapon instanceof OrbitBlades) {
        weapon.update(dt, this.player, this.enemies, weaponData.level, bonuses, this.particles);
      } else if (weapon instanceof ArcEmitter) {
        weapon.update(dt, this.player, this.enemies, weaponData.level, bonuses);
      } else if (weapon instanceof SentryDrone) {
        weapon.update(dt, this.player, this.enemies, this.playerBullets, weaponData.level, bonuses);
      }
    }

    // Check for auto-weapon kills (orbit blades, arc emitter)
    for (const enemy of this.enemies) {
      if (!enemy.alive && enemy._killedByAutoWeapon) {
        enemy._killedByAutoWeapon = false;
        this.onEnemyKilled(enemy);
      }
    }

    // Update enemies
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      const enemyBullet = enemy.update(
        dt,
        this.player.x + this.player.width / 2,
        this.player.y + this.player.height / 2
      );
      if (enemyBullet) {
        this.enemyBullets.push(enemyBullet);
      }
    }

    // Update bullets
    for (const b of this.playerBullets) b.update(dt);
    for (const b of this.enemyBullets) b.update(dt);

    // Update powerups
    for (const p of this.powerups) p.update(dt);

    // Update XP gems
    const playerCX = this.player.x + this.player.width / 2;
    const playerCY = this.player.y + this.player.height / 2;
    const baseMagnetRange = 50;
    const magnetRange = baseMagnetRange + bonuses.pickupRange;

    for (const gem of this.xpGems) {
      gem.update(dt, playerCX, playerCY, magnetRange);
    }

    // Update systems
    this.particles.update(dt);
    this.scoreSystem.update(dt);
    this.ui.update(dt);

    // -- Collision checks --

    // Player bullets vs enemies
    for (const bullet of this.playerBullets) {
      if (!bullet.alive) continue;
      for (const enemy of this.enemies) {
        if (!enemy.alive) continue;
        if (checkCollision(bullet, enemy)) {
          // Calculate damage
          let damage = 1;
          if (bullet.weaponDamage) {
            damage = bullet.weaponDamage;
          } else if (mainWeaponStats) {
            damage = Math.floor(mainWeaponStats.damage * (1 + bonuses.damageMultiplier));
          }

          // Check piercing
          const piercing = mainWeaponStats ? mainWeaponStats.piercing || 0 : 0;
          if (!bullet.weaponDamage) {
            // Main weapon bullet
            if (!bullet._piercedCount) bullet._piercedCount = 0;
            bullet._piercedCount++;
            if (bullet._piercedCount > piercing) {
              bullet.alive = false;
            }
          } else {
            // Auto-weapon bullet (no piercing)
            bullet.alive = false;
          }

          this.player.shotsHit++;
          const killed = enemy.takeDamage(damage);
          if (killed) {
            this.onEnemyKilled(enemy);
          }
        }
      }
    }

    // Enemy bullets vs player
    let bulletsHitPlayer = 0;
    if (!this.player.invincible) {
      for (const bullet of this.enemyBullets) {
        if (!bullet.alive) continue;
        if (checkCollision(bullet, this.player)) {
          bullet.alive = false;
          bulletsHitPlayer++;
          this.particles.emitHit(
            this.player.x + this.player.width / 2,
            this.player.y + this.player.height / 2
          );
          this.difficultyAgent.onBulletHit();
          const died = this.player.takeDamage();
          if (died) {
            this.onPlayerDeath();
            return;
          }
          this.difficultyAgent.onPlayerDamaged();
        }
      }
    }

    // Player vs powerups (health only now)
    for (const powerup of this.powerups) {
      if (!powerup.alive) continue;
      if (checkCollision(this.player, powerup)) {
        powerup.alive = false;
        this.player.applyPowerUp(powerup.type);
        this.particles.emitPowerUp(
          powerup.x + powerup.width / 2,
          powerup.y + powerup.height / 2
        );
      }
    }

    // Player vs XP gems
    for (const gem of this.xpGems) {
      if (!gem.alive) continue;
      if (checkCollision(this.player, gem)) {
        gem.alive = false;
        this._gainXP(gem.xpValue);
        playSound('xpPickup');
      }
    }

    // Player vs enemies (contact damage)
    if (!this.player.invincible) {
      for (const enemy of this.enemies) {
        if (!enemy.alive) continue;
        if (checkCollision(this.player, enemy)) {
          this.particles.emitHit(
            this.player.x + this.player.width / 2,
            this.player.y + this.player.height / 2
          );
          const died = this.player.takeDamage();
          if (died) {
            this.onPlayerDeath();
            return;
          }
          this.difficultyAgent.onPlayerDamaged();
        }
      }
    }

    // Track dodged enemy bullets
    const prevEnemyBulletCount = this.enemyBullets.length;
    this.enemyBullets = this.enemyBullets.filter(b => b.alive);
    const destroyedBullets = prevEnemyBulletCount - this.enemyBullets.length;
    const dodgedBullets = destroyedBullets - bulletsHitPlayer;
    for (let i = 0; i < dodgedBullets; i++) {
      this.difficultyAgent.onBulletDodged();
    }

    // Cleanup dead entities
    this.enemies = this.enemies.filter(e => e.alive);
    this.playerBullets = this.playerBullets.filter(b => b.alive);
    this.powerups = this.powerups.filter(p => p.alive);
    this.xpGems = this.xpGems.filter(g => g.alive);

    // AI System ticks
    this.difficultyAgent.update(dt, this);
    this.balanceAgent.enforceDifficultyCap(this.difficultyAgent);
    this.waveManager.update(dt, this.difficultyAgent, this.balanceAgent);
  }

  _gainXP(amount) {
    this.xp += amount;

    while (this.xp >= this.xpToNextLevel) {
      this.xp -= this.xpToNextLevel;
      this.playerLevel++;
      this.xpToNextLevel = this._calcXpToNextLevel(this.playerLevel);

      // Trigger level-up
      this._onLevelUp();
    }
  }

  _onLevelUp() {
    playSound('levelUp');
    const choices = this.levelUpUI.generateChoices(this.inventory);

    // If no choices available (all weapons/passives maxed), skip level-up UI
    if (!choices || choices.length === 0) {
      return; // Stay in 'playing' state
    }

    this.state = 'levelup';
  }

  /**
   * Called after inventory changes to sync auto-weapon instances.
   */
  _onInventoryChanged() {
    for (const weapon of this.inventory.getAllWeapons()) {
      if (weapon.id === 'neon_sidearm') continue; // Main weapon handled by player

      if (!this.autoWeapons[weapon.id]) {
        // Create new auto-weapon instance
        switch (weapon.id) {
          case 'sentry_drone':
            this.autoWeapons[weapon.id] = new SentryDrone();
            break;
          case 'orbit_blades':
            this.autoWeapons[weapon.id] = new OrbitBlades();
            break;
          case 'arc_emitter':
            this.autoWeapons[weapon.id] = new ArcEmitter();
            break;
        }
      }
    }

    // Apply passive bonuses to player immediately
    const bonuses = this.inventory.getStatBonuses();
    if (bonuses.maxHealthBonus > 0 && this.player) {
      const newMax = CONFIG.PLAYER.MAX_HEALTH + bonuses.maxHealthBonus;
      if (this.player.maxHealth < newMax) {
        const diff = newMax - this.player.maxHealth;
        this.player.maxHealth = newMax;
        this.player.health += diff; // Heal the gained HP
      }
    }
  }

  onEnemyKilled(enemy) {
    this.player.killCount++;
    this.scoreSystem.addScore(enemy.scoreValue);
    this.player.score = this.scoreSystem.score;

    // Notify difficulty agent
    this.difficultyAgent.onEnemyKilled();

    // Particles
    this.particles.emitDeath(
      enemy.x + enemy.width / 2,
      enemy.y + enemy.height / 2,
      enemy.color
    );

    // Splitter spawns children
    const children = enemy.onDeath();
    for (const child of children) {
      this.enemies.push(child);
      this.waveEnemiesRemaining++;
    }

    this.waveEnemiesRemaining--;

    // XP gem drop
    const xpValue = getXpValueForEnemy(enemy.type);
    // Boss drops multiple gems
    if (enemy.type === 'boss' || enemy.scoreValue >= 1000) {
      // Large boss drop
      for (let i = 0; i < 5; i++) {
        const offsetX = (Math.random() - 0.5) * 30;
        const offsetY = (Math.random() - 0.5) * 30;
        this.xpGems.push(new XpGem(
          enemy.x + enemy.width / 2 + offsetX,
          enemy.y + enemy.height / 2 + offsetY,
          10
        ));
      }
    } else {
      this.xpGems.push(new XpGem(
        enemy.x + enemy.width / 2,
        enemy.y + enemy.height / 2,
        xpValue
      ));
    }

    // Health drop — low chance (5%)
    if (Math.random() < 0.05) {
      this.powerups.push(new PowerUp(
        enemy.x + enemy.width / 2,
        enemy.y + enemy.height / 2,
        'health'
      ));
    }

    // Notify wave manager (for tracking)
    // Note: removed the old balance-agent drop system for powerups
  }

  _onRunComplete() {
    this.state = 'runcomplete';
    this.player.score = this.scoreSystem.score;
    if (this.scoreSystem.score > this.scoreSystem.highScore) {
      this.scoreSystem.highScore = this.scoreSystem.score;
      this.scoreSystem.saveHighScore();
    }
    playSound('runComplete');
  }

  onPlayerDeath() {
    this.state = 'gameover';
    this.player.score = this.scoreSystem.score;
    if (this.scoreSystem.score > this.scoreSystem.highScore) {
      this.scoreSystem.highScore = this.scoreSystem.score;
      this.scoreSystem.saveHighScore();
    }

    // Notify balance agent of death for survival guardrail
    this.balanceAgent.onPlayerDeath(this.waveManager.waveTimeElapsed, this.difficultyAgent);

    playSound('gameOver');
  }

  render() {
    this.renderer.clear();

    switch (this.state) {
      case 'menu':
        this.ui.renderMenu(this.ctx);
        break;

      case 'playing':
      case 'paused':
        this._renderGameWorld();

        // HUD
        if (this.player) {
          this.ui.renderHUD(this.ctx, this.player, this.scoreSystem, this.wave, {
            xp: this.xp,
            xpToNextLevel: this.xpToNextLevel,
            playerLevel: this.playerLevel,
            runTimeElapsed: this.runTimeElapsed,
            inventory: this.inventory,
          });
        }

        // Debug overlay
        this.debugOverlay.render(this.ctx, {
          difficultyAgent: this.difficultyAgent,
          balanceAgent: this.balanceAgent,
          waveManager: this.waveManager,
          game: this,
        });

        if (this.state === 'paused') {
          this.ui.renderPaused(this.ctx);
        }
        break;

      case 'levelup':
        this._renderGameWorld();

        // HUD below level-up overlay
        if (this.player) {
          this.ui.renderHUD(this.ctx, this.player, this.scoreSystem, this.wave, {
            xp: this.xp,
            xpToNextLevel: this.xpToNextLevel,
            playerLevel: this.playerLevel,
            runTimeElapsed: this.runTimeElapsed,
            inventory: this.inventory,
          });
        }

        // Level-up UI overlay
        this.levelUpUI.render(this.ctx);
        break;

      case 'gameover':
        this._renderGameWorld();

        this.debugOverlay.render(this.ctx, {
          difficultyAgent: this.difficultyAgent,
          balanceAgent: this.balanceAgent,
          waveManager: this.waveManager,
          game: this,
        });

        this.ui.renderGameOver(this.ctx, this.scoreSystem, this.wave, {
          runTimeElapsed: this.runTimeElapsed,
          playerLevel: this.playerLevel,
        });
        break;

      case 'runcomplete':
        this._renderGameWorld();

        this.ui.renderRunComplete(this.ctx, this.scoreSystem, this.wave, {
          runTimeElapsed: this.runTimeElapsed,
          playerLevel: this.playerLevel,
        });
        break;
    }

    // CRT effect always on
    this.renderer.applyCRTEffect();
  }

  _renderGameWorld() {
    // XP gems (below everything else)
    this.renderer.renderEntities(this.xpGems);

    // Powerups
    this.renderer.renderEntities(this.powerups);

    // Bullets
    this.renderer.renderEntities(this.enemyBullets);
    this.renderer.renderEntities(this.playerBullets);

    // Enemies
    this.renderer.renderEntities(this.enemies);

    // Player
    if (this.player && this.player.alive) {
      this.player.render(this.ctx);
    }

    // Auto-weapons rendering
    if (this.player && this.player.alive) {
      for (const [weaponId, weapon] of Object.entries(this.autoWeapons)) {
        const weaponData = this.inventory.getWeapon(weaponId);
        if (!weaponData) continue;

        if (weapon instanceof SentryDrone) {
          weapon.render(this.ctx, this.player);
        } else if (weapon instanceof OrbitBlades) {
          weapon.render(this.ctx, this.player, weaponData.level);
        } else if (weapon instanceof ArcEmitter) {
          weapon.render(this.ctx);
        }
      }
    }

    // Particles
    this.particles.render(this.ctx);
  }

  // ===== Public API for AI System =====

  spawnEnemy(type, x, y, config = {}) {
    const enemy = new Enemy(type, x, y, config);
    this.enemies.push(enemy);
    this.waveEnemiesRemaining++;
    return enemy;
  }

  getPlayerState() {
    if (!this.player) return null;
    return {
      x: this.player.x,
      y: this.player.y,
      health: this.player.health,
      score: this.scoreSystem.score,
      killCount: this.player.killCount,
      accuracy: this.player.shotsFired > 0
        ? this.player.shotsHit / this.player.shotsFired
        : 0,
      survivalTime: this.survivalTime,
    };
  }

  getActiveEnemies() {
    return this.enemies.filter(e => e.alive);
  }

  getWaveState() {
    return {
      current: this.wave,
      enemiesRemaining: this.waveEnemiesRemaining,
      timeElapsed: this.waveManager.waveTimeElapsed,
    };
  }
}
