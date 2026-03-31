import { CONFIG } from '../config/game-config.js';
import { AI_CONFIG } from '../config/ai-config.js';

/**
 * Balance Agent — Guardrails and fine-tuning for game balance.
 * Adjusts power-up drop rates, caps difficulty, enforces survival guarantees,
 * and limits on-screen enemy counts.
 */
export class BalanceAgent {
  constructor() {
    this.cfg = AI_CONFIG.balance;

    // Track waves without power-up drops
    this.wavesSinceLastDrop = 0;
    this.forceDrop = false;

    // Track consecutive early deaths for survival guardrail
    this.consecutiveEarlyDeaths = 0;

    // Guardrail event log (for debug overlay)
    this.guardrailLog = [];
    this._maxLogEntries = AI_CONFIG.debug.maxGuardrailLogs;
  }

  /**
   * Reset state (called on game start).
   */
  reset() {
    this.wavesSinceLastDrop = 0;
    this.forceDrop = false;
    this.consecutiveEarlyDeaths = 0;
    this.guardrailLog = [];
  }

  /**
   * Calculate power-up drop chance given current game state.
   * @param {number} playerHealth - Current health
   * @param {number} maxHealth - Max health
   * @param {number} difficulty - Current difficulty (0.0~1.0)
   * @returns {number} Drop probability (0.0~1.0)
   */
  getDropChance(playerHealth, maxHealth, difficulty) {
    try {
      // Forced drop overrides everything
      if (this.forceDrop) {
        return 1.0;
      }

      const healthRatio = maxHealth > 0 ? playerHealth / maxHealth : 1;
      let chance = this.cfg.baseDropChance;

      // Health-based bonus
      if (healthRatio <= this.cfg.lowHealthThreshold) {
        chance += this.cfg.lowHealthBonus;
      } else if (healthRatio <= this.cfg.midHealthThreshold) {
        chance += this.cfg.midHealthBonus;
      }

      // Difficulty-based bonus (higher difficulty = slight compensation)
      chance += difficulty * this.cfg.difficultyDropBonus;

      return Math.max(this.cfg.minDropChance, Math.min(this.cfg.maxDropChance, chance));
    } catch (err) {
      console.warn('[BalanceAgent] getDropChance error, returning base:', err);
      return this.cfg.baseDropChance;
    }
  }

  /**
   * Check if a power-up should drop (replacing the old shouldDropPowerUp).
   * @param {number} playerHealth
   * @param {number} maxHealth
   * @param {number} difficulty
   * @returns {boolean}
   */
  shouldDrop(playerHealth, maxHealth, difficulty) {
    const chance = this.getDropChance(playerHealth, maxHealth, difficulty);
    const dropped = Math.random() < chance;

    if (dropped && this.forceDrop) {
      this.forceDrop = false;
      this._logGuardrail('GUARANTEED_DROP', 'Forced power-up drop after dry streak');
    }

    return dropped;
  }

  /**
   * Called when a wave ends. Track power-up drought.
   * @param {boolean} hadDrop - Whether any power-up dropped during this wave
   */
  onWaveEnd(hadDrop) {
    if (hadDrop) {
      this.wavesSinceLastDrop = 0;
    } else {
      this.wavesSinceLastDrop++;
    }

    // Guaranteed drop guardrail
    if (this.wavesSinceLastDrop >= this.cfg.guaranteedDropAfterWaves) {
      this.forceDrop = true;
      this._logGuardrail('DRY_STREAK', `No drops for ${this.wavesSinceLastDrop} waves, forcing next drop`);
    }
  }

  /**
   * Called when player dies. Track early deaths for survival guardrail.
   * @param {number} waveTimeElapsed - How long the player survived in this wave
   * @param {object} difficultyAgent - Reference to adjust difficulty
   */
  onPlayerDeath(waveTimeElapsed, difficultyAgent) {
    try {
      // "Early death" = died within first 5 seconds of a wave
      if (waveTimeElapsed < 5) {
        this.consecutiveEarlyDeaths++;
      } else {
        this.consecutiveEarlyDeaths = 0;
      }

      // Survival guardrail: too many early deaths
      if (this.consecutiveEarlyDeaths >= this.cfg.consecutiveDeathsForReset) {
        if (difficultyAgent) {
          difficultyAgent.difficulty = this.cfg.deathResetDifficulty;
          this._logGuardrail('SURVIVAL_RESET', `${this.consecutiveEarlyDeaths} early deaths, difficulty reset to ${this.cfg.deathResetDifficulty}`);
        }
        this.consecutiveEarlyDeaths = 0;
      }
    } catch (err) {
      console.warn('[BalanceAgent] onPlayerDeath error:', err);
    }
  }

  /**
   * Check if spawning more enemies is allowed (enemy cap guardrail).
   * @param {number} currentEnemyCount - Number of alive enemies on screen
   * @returns {boolean}
   */
  canSpawnMore(currentEnemyCount) {
    const allowed = currentEnemyCount < this.cfg.maxEnemiesOnScreen;
    if (!allowed) {
      this._logGuardrail('ENEMY_CAP', `Cap reached (${currentEnemyCount}/${this.cfg.maxEnemiesOnScreen})`);
    }
    return allowed;
  }

  /**
   * Apply difficulty cap guardrail.
   * @param {object} difficultyAgent
   */
  enforceDifficultyCap(difficultyAgent) {
    try {
      if (difficultyAgent && difficultyAgent.difficulty > AI_CONFIG.difficulty.max) {
        difficultyAgent.difficulty = AI_CONFIG.difficulty.max;
        this._logGuardrail('DIFFICULTY_CAP', `Capped at ${AI_CONFIG.difficulty.max}`);
      }
    } catch (err) {
      console.warn('[BalanceAgent] enforceDifficultyCap error:', err);
    }
  }

  /**
   * Fine-tune enemy stats based on difficulty and balance considerations.
   * Returns a config override object to pass to Enemy constructor.
   * @param {string} type - Enemy type
   * @param {object} difficultyAgent - DifficultyAgent instance
   * @returns {object} Config overrides for Enemy
   */
  getEnemyStatOverrides(type, difficultyAgent) {
    try {
      const defaults = CONFIG.ENEMY[type];
      if (!defaults || !difficultyAgent) return {};

      const speedMult = difficultyAgent.getSpeedMultiplier();
      const healthMult = difficultyAgent.getHealthMultiplier();
      const fireRateMult = difficultyAgent.getFireRateMultiplier();

      const overrides = {
        speed: defaults.speed * speedMult,
        health: Math.max(1, Math.round(defaults.health * healthMult)),
      };

      // Fire rate for shooters
      if (defaults.fireRate) {
        overrides.fireRate = defaults.fireRate * fireRateMult;
      }

      return overrides;
    } catch (err) {
      console.warn('[BalanceAgent] getEnemyStatOverrides error:', err);
      return {};
    }
  }

  /**
   * Get current drop chance for display (debug overlay).
   * @param {number} playerHealth
   * @param {number} maxHealth
   * @param {number} difficulty
   * @returns {number}
   */
  getCurrentDropChance(playerHealth, maxHealth, difficulty) {
    return this.getDropChance(playerHealth, maxHealth, difficulty);
  }

  /**
   * Log a guardrail activation event.
   */
  _logGuardrail(type, message) {
    const entry = {
      time: Date.now(),
      type,
      message,
    };
    this.guardrailLog.push(entry);
    if (this.guardrailLog.length > this._maxLogEntries) {
      this.guardrailLog.shift();
    }
    console.log(`[BalanceAgent:${type}] ${message}`);
  }
}
