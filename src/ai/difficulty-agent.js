import { AI_CONFIG } from '../config/ai-config.js';

/**
 * Difficulty Agent — Dynamic Difficulty Adjustment (DDA)
 * Monitors player performance metrics and adjusts difficulty score (0.0~1.0).
 * Ticks every N seconds (not every frame) to minimize overhead.
 */
export class DifficultyAgent {
  constructor() {
    this.cfg = AI_CONFIG.difficulty;

    // Core difficulty value
    this.difficulty = this.cfg.initial;

    // Player performance metrics (updated externally)
    this.metrics = {
      accuracy: 0,
      dodgeRate: 1,
      killSpeed: 0,
      survivalTime: 0,
      damageTaken: 0,
    };

    // Tracking for dodge rate calculation
    this._bulletsDodged = 0;
    this._bulletsEncountered = 0;

    // Tracking for kill speed
    this._killsThisTick = 0;
    this._tickStartTime = 0;

    // Tracking for damage taken per tick
    this._damageThisTick = 0;

    // Tick timing
    this._timeSinceLastTick = 0;

    // Performance score (exposed for debug)
    this.performanceScore = 0.5;

    // History for smoothing
    this._performanceHistory = [];
    this._historyMaxLength = 5;
  }

  /**
   * Reset agent state (called on game start).
   */
  reset() {
    this.difficulty = this.cfg.initial;
    this.performanceScore = 0.5;
    this.metrics = {
      accuracy: 0,
      dodgeRate: 1,
      killSpeed: 0,
      survivalTime: 0,
      damageTaken: 0,
    };
    this._bulletsDodged = 0;
    this._bulletsEncountered = 0;
    this._killsThisTick = 0;
    this._tickStartTime = 0;
    this._damageThisTick = 0;
    this._timeSinceLastTick = 0;
    this._performanceHistory = [];
  }

  /**
   * Called every frame — accumulates time and ticks when interval elapses.
   * @param {number} dt - Delta time in seconds
   * @param {object} game - Game instance (for getPlayerState)
   */
  update(dt, game) {
    try {
      this._timeSinceLastTick += dt * 1000; // convert to ms

      if (this._timeSinceLastTick >= this.cfg.tickInterval) {
        this._tick(game);
        this._timeSinceLastTick = 0;
      }
    } catch (err) {
      console.warn('[DifficultyAgent] update error:', err);
    }
  }

  /**
   * Periodic evaluation — adjusts difficulty based on player performance.
   */
  _tick(game) {
    try {
      const playerState = game.getPlayerState();
      if (!playerState) return;

      // Update metrics from game state
      this.metrics.accuracy = playerState.accuracy || 0;
      this.metrics.survivalTime = playerState.survivalTime || 0;

      // Calculate kill speed (kills per second over this tick interval)
      const tickSeconds = this.cfg.tickInterval / 1000;
      this.metrics.killSpeed = this._killsThisTick / tickSeconds;

      // Dodge rate
      if (this._bulletsEncountered > 0) {
        this.metrics.dodgeRate = this._bulletsDodged / this._bulletsEncountered;
      } else {
        this.metrics.dodgeRate = 1; // no bullets = perfect dodge
      }

      // Damage taken (normalized)
      this.metrics.damageTaken = this._damageThisTick;

      // Calculate performance score
      this.performanceScore = this._calculatePerformanceScore();

      // Store in history for smoothing
      this._performanceHistory.push(this.performanceScore);
      if (this._performanceHistory.length > this._historyMaxLength) {
        this._performanceHistory.shift();
      }

      // Use smoothed performance
      const smoothedPerformance = this._performanceHistory.reduce((a, b) => a + b, 0) / this._performanceHistory.length;

      // Adjust difficulty
      const delta = (smoothedPerformance - this.cfg.performanceTarget) * this.cfg.changeRate;
      const clampedDelta = Math.max(-this.cfg.maxDeltaPerTick, Math.min(this.cfg.maxDeltaPerTick, delta));

      this.difficulty = Math.max(this.cfg.min, Math.min(this.cfg.max, this.difficulty + clampedDelta));

      // Reset per-tick counters
      this._killsThisTick = 0;
      this._damageThisTick = 0;
      this._bulletsDodged = 0;
      this._bulletsEncountered = 0;
    } catch (err) {
      console.warn('[DifficultyAgent] tick error:', err);
    }
  }

  /**
   * Calculate composite performance score (0.0~1.0).
   */
  _calculatePerformanceScore() {
    const w = this.cfg.weights;

    const accuracyScore = this.metrics.accuracy;
    const dodgeScore = this.metrics.dodgeRate;
    const killSpeedScore = Math.min(1, this.metrics.killSpeed / this.cfg.killSpeedMax);
    const damageScore = 1 - Math.min(1, this.metrics.damageTaken / this.cfg.damageTakenMax);

    return (
      accuracyScore * w.accuracy +
      dodgeScore * w.dodgeRate +
      killSpeedScore * w.killSpeed +
      damageScore * w.damage
    );
  }

  // ===== Event Notifications =====

  /**
   * Called when player kills an enemy.
   */
  onEnemyKilled() {
    this._killsThisTick++;
  }

  /**
   * Called when player takes damage.
   */
  onPlayerDamaged() {
    this._damageThisTick++;
  }

  /**
   * Called when an enemy bullet is destroyed (dodged or left screen).
   */
  onBulletDodged() {
    this._bulletsDodged++;
    this._bulletsEncountered++;
  }

  /**
   * Called when player is hit by a bullet.
   */
  onBulletHit() {
    this._bulletsEncountered++;
  }

  // ===== Scaling Getters =====

  /**
   * Interpolate a scaling value based on current difficulty.
   * @param {{ at0: number, at05: number, at1: number }} table
   * @returns {number}
   */
  _interpolateScaling(table) {
    const d = this.difficulty;
    if (d <= 0.5) {
      // Interpolate between at0 and at05
      const t = d / 0.5;
      return table.at0 + (table.at05 - table.at0) * t;
    } else {
      // Interpolate between at05 and at1
      const t = (d - 0.5) / 0.5;
      return table.at05 + (table.at1 - table.at05) * t;
    }
  }

  /**
   * Get enemy speed multiplier for current difficulty.
   */
  getSpeedMultiplier() {
    return this._interpolateScaling(this.cfg.scaling.speedMultiplier);
  }

  /**
   * Get enemy health multiplier for current difficulty.
   */
  getHealthMultiplier() {
    return this._interpolateScaling(this.cfg.scaling.healthMultiplier);
  }

  /**
   * Get spawn interval for current difficulty (in seconds).
   */
  getSpawnInterval() {
    return this._interpolateScaling(this.cfg.scaling.spawnInterval);
  }

  /**
   * Get enemy fire rate multiplier for current difficulty.
   * Lower = faster shooting.
   */
  getFireRateMultiplier() {
    return this._interpolateScaling(this.cfg.scaling.fireRateMultiplier);
  }
}
