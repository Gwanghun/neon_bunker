import { CONFIG } from '../config/game-config.js';
import { AI_CONFIG } from '../config/ai-config.js';
import { EncounterDirector } from '../ai/encounter-director.js';
import { Bullet } from '../entities/bullet.js';
import { playSound } from '../assets/sounds.js';

/**
 * Wave Manager — Orchestrates wave lifecycle with AI-driven encounter direction.
 *
 * States: waiting → spawning → active → cleared → rest → (next wave)
 */

const WAVE_STATE = {
  WAITING: 'waiting',
  SPAWNING: 'spawning',
  ACTIVE: 'active',
  CLEARED: 'cleared',
  REST: 'rest',
};

export class WaveManager {
  constructor(game) {
    this.game = game;
    this.encounterDirector = new EncounterDirector();
    this.encCfg = AI_CONFIG.encounter;

    // Wave tracking
    this.waveNumber = 0;
    this.waveState = WAVE_STATE.WAITING;
    this.waveTimeElapsed = 0;

    // Spawn queue
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.spawnInterval = 0.6;

    // Rest timer
    this.restTimer = 0;

    // Enemy tracking for this wave
    this.totalWaveEnemies = 0;

    // Power-up drop tracking for current wave
    this.hadDropThisWave = false;

    // Boss state
    this.isBossWave = false;
    this.bossEnemy = null;
    this.bossAttackTimer = 0;
    this.bossAttackPhase = 'bullets'; // 'bullets' | 'charge'

    // Boss charge reset timer (replaces setTimeout)
    this._bossChargeResetTimer = 0;
    this._bossOriginalSpeed = 0;
  }

  /**
   * Reset for new game.
   */
  reset() {
    this.waveNumber = 0;
    this.waveState = WAVE_STATE.WAITING;
    this.waveTimeElapsed = 0;
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.restTimer = 0;
    this.totalWaveEnemies = 0;
    this.hadDropThisWave = false;
    this.isBossWave = false;
    this.bossEnemy = null;
    this.bossAttackTimer = 0;
    this.bossAttackPhase = 'bullets';
    this._bossChargeResetTimer = 0;
    this._bossOriginalSpeed = 0;
  }

  /**
   * Start the first wave.
   */
  start() {
    this.waveState = WAVE_STATE.REST;
    this.restTimer = 1.0; // brief initial delay
  }

  /**
   * Main update — called every frame from game.update().
   * @param {number} dt - Delta time in seconds
   * @param {object} difficultyAgent - DifficultyAgent instance
   * @param {object} balanceAgent - BalanceAgent instance
   */
  update(dt, difficultyAgent, balanceAgent) {
    try {
      this.waveTimeElapsed += dt;

      switch (this.waveState) {
        case WAVE_STATE.WAITING:
          // Waiting for start() call
          break;

        case WAVE_STATE.REST:
          this._updateRest(dt, difficultyAgent, balanceAgent);
          break;

        case WAVE_STATE.SPAWNING:
          this._updateSpawning(dt, difficultyAgent, balanceAgent);
          break;

        case WAVE_STATE.ACTIVE:
          this._updateActive(dt, difficultyAgent, balanceAgent);
          break;

        case WAVE_STATE.CLEARED:
          this._onWaveCleared(balanceAgent);
          break;
      }

      // Boss behavior update
      if (this.isBossWave && this.bossEnemy && this.bossEnemy.alive) {
        this._updateBoss(dt);
      }
    } catch (err) {
      console.warn('[WaveManager] update error:', err);
    }
  }

  /**
   * Rest phase — countdown before next wave starts.
   */
  _updateRest(dt, difficultyAgent, balanceAgent) {
    this.restTimer -= dt;
    if (this.restTimer <= 0) {
      this._startNextWave(difficultyAgent, balanceAgent);
    }
  }

  /**
   * Start the next wave using EncounterDirector.
   */
  _startNextWave(difficultyAgent, balanceAgent) {
    this.waveNumber++;
    this.waveTimeElapsed = 0;
    this.hadDropThisWave = false;

    // Notify game of wave number
    this.game.wave = this.waveNumber;

    playSound('waveStart');
    this.game.ui.announceWave(this.waveNumber);

    // Get wave plan from Encounter Director
    const difficulty = difficultyAgent ? difficultyAgent.difficulty : 0.5;
    const wavePlan = this.encounterDirector.generateWave(this.waveNumber, difficulty);

    this.isBossWave = wavePlan.isBoss;

    // Clear spawn queue for every new wave (prevents stale entries on boss waves)
    this.spawnQueue = [];

    if (wavePlan.isBoss) {
      this._spawnBoss(wavePlan, balanceAgent);
    } else {
      // Build spawn queue
      const positions = this.encounterDirector.calculateSpawnPositions(
        wavePlan.pattern,
        wavePlan.composition.length
      );

      this.spawnQueue = wavePlan.composition.map((type, i) => ({
        type,
        x: positions[i].x,
        y: positions[i].y,
      }));

      this.totalWaveEnemies = this.spawnQueue.length;
      this.game.waveEnemiesRemaining = 0;

      // Set spawn interval based on difficulty
      this.spawnInterval = difficultyAgent
        ? difficultyAgent.getSpawnInterval()
        : this.encCfg.spawnDelay.max;

      // Clamp spawn interval
      this.spawnInterval = Math.max(this.encCfg.spawnDelay.min, Math.min(this.encCfg.spawnDelay.max, this.spawnInterval));
      this.spawnTimer = 0;
    }

    this.waveState = this.spawnQueue.length > 0 ? WAVE_STATE.SPAWNING : WAVE_STATE.ACTIVE;
  }

  /**
   * Spawn boss enemy.
   */
  _spawnBoss(wavePlan, balanceAgent) {
    const bc = wavePlan.bossConfig;
    const spawnPos = this.encounterDirector.calculateSpawnPositions('circle', 1)[0];

    // Reset enemy counter for boss wave
    this.game.waveEnemiesRemaining = 0;

    // Use spawnEnemy API — boss uses charger defaults with stat overrides
    this.bossEnemy = this.game.spawnEnemy('boss', spawnPos.x, spawnPos.y, {
      health: bc.health,
      hitbox: bc.hitbox,
      speed: bc.speed,
      score: bc.score,
      fireRate: bc.fireRate,
      bulletSpeed: bc.bulletSpeed,
      sprite: 'boss',
    });

    this.totalWaveEnemies = 1;
    this.bossAttackTimer = bc.fireRate;
    this.bossAttackPhase = 'bullets';

    this.waveState = WAVE_STATE.ACTIVE;
  }

  /**
   * Spawning phase — spawn enemies from queue with delay.
   */
  _updateSpawning(dt, difficultyAgent, balanceAgent) {
    this.spawnTimer -= dt;

    if (this.spawnTimer <= 0 && this.spawnQueue.length > 0) {
      // Check enemy cap before spawning
      const activeCount = this.game.getActiveEnemies().length;
      if (!balanceAgent || balanceAgent.canSpawnMore(activeCount)) {
        const spawn = this.spawnQueue.shift();
        if (spawn) {
          // Get stat overrides from balance agent
          const overrides = balanceAgent && difficultyAgent
            ? balanceAgent.getEnemyStatOverrides(spawn.type, difficultyAgent)
            : {};

          this.game.spawnEnemy(spawn.type, spawn.x, spawn.y, overrides);
        }
      }

      this.spawnTimer = this.spawnInterval;
    }

    // Transition to active when queue empty
    if (this.spawnQueue.length === 0) {
      this.waveState = WAVE_STATE.ACTIVE;
    }
  }

  /**
   * Active phase — enemies are alive, check for wave clear.
   */
  _updateActive(dt, difficultyAgent, balanceAgent) {
    // Check if all enemies are dead and spawn queue is empty
    if (this.game.waveEnemiesRemaining <= 0 && this.spawnQueue.length === 0) {
      this.waveState = WAVE_STATE.CLEARED;
    }
  }

  /**
   * Wave cleared — transition to rest.
   */
  _onWaveCleared(balanceAgent) {
    // Notify balance agent
    if (balanceAgent) {
      balanceAgent.onWaveEnd(this.hadDropThisWave);
    }

    // Clean up boss state
    this.isBossWave = false;
    this.bossEnemy = null;

    // Start rest period
    this.restTimer = this.encCfg.restBetweenWaves;
    this.waveState = WAVE_STATE.REST;
  }

  /**
   * Update boss attack patterns.
   */
  _updateBoss(dt) {
    try {
      if (!this.bossEnemy || !this.bossEnemy.alive) return;

      // Handle boss charge speed reset (frame-based, replaces setTimeout)
      if (this._bossChargeResetTimer > 0) {
        this._bossChargeResetTimer -= dt;
        if (this._bossChargeResetTimer <= 0) {
          this.bossEnemy.speed = this._bossOriginalSpeed;
        }
      }

      this.bossAttackTimer -= dt;

      if (this.bossAttackTimer <= 0) {
        const bossConfig = this.encounterDirector.cfg;
        this.bossAttackTimer = bossConfig.bossAttackInterval;

        if (this.bossAttackPhase === 'bullets') {
          // Circular bullet pattern
          this._bossBulletPattern();
          this.bossAttackPhase = 'charge';
        } else {
          // Charge toward player
          this._bossChargePattern();
          this.bossAttackPhase = 'bullets';
        }
      }
    } catch (err) {
      console.warn('[WaveManager] boss update error:', err);
    }
  }

  /**
   * Boss fires circular bullet pattern.
   */
  _bossBulletPattern() {
    if (!this.bossEnemy || !this.bossEnemy.alive) return;

    const count = this.encCfg.bossBulletCount;
    const cx = this.bossEnemy.x + this.bossEnemy.width / 2;
    const cy = this.bossEnemy.y + this.bossEnemy.height / 2;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);

      const bullet = new Bullet(cx, cy, dx, dy, false, this.encCfg.bossBulletSpeed);
      this.game.enemyBullets.push(bullet);
    }

    playSound('enemyShoot');
  }

  /**
   * Boss charges toward the player.
   */
  _bossChargePattern() {
    if (!this.bossEnemy || !this.bossEnemy.alive) return;

    const playerState = this.game.getPlayerState();
    if (!playerState) return;

    // Set boss speed temporarily high in direction of player
    const dx = playerState.x - this.bossEnemy.x;
    const dy = playerState.y - this.bossEnemy.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > 0) {
      this._bossOriginalSpeed = CONFIG.ENEMY.charger.speed * 0.6;
      this.bossEnemy.speed = this.encCfg.bossChargeSpeed;
      // Reset speed after 0.8 seconds via frame-based timer
      this._bossChargeResetTimer = 0.8;
    }
  }

  /**
   * Notify that a power-up dropped this wave.
   */
  onPowerUpDropped() {
    this.hadDropThisWave = true;
  }

  /**
   * Get current wave state for external use.
   */
  getState() {
    return {
      waveNumber: this.waveNumber,
      waveState: this.waveState,
      enemiesRemaining: this.game.waveEnemiesRemaining,
      spawnQueueLength: this.spawnQueue.length,
      isBossWave: this.isBossWave,
      restTimer: this.restTimer,
      timeElapsed: this.waveTimeElapsed,
    };
  }
}
