/**
 * AI System Configuration — Central parameter store
 * All AI tuning parameters are defined here. No hardcoding in agent code.
 */
export const AI_CONFIG = {
  // ===== Encounter Director =====
  encounter: {
    baseBudget: 5,
    budgetPerWave: 2,
    budgetDifficultyMin: 0.7,
    budgetDifficultyRange: 0.6, // multiplier = min + difficulty * range

    // Enemy costs
    enemyCost: {
      charger: 1,
      shooter: 2,
      splitter: 3,
    },

    // Enemy unlock waves
    enemyUnlockWave: {
      charger: 1,
      shooter: 3,
      splitter: 5,
    },

    // Spawn patterns
    patterns: ['random', 'circle', 'v_formation', 'edge_rush'],

    // Spawn timing
    spawnDelay: { min: 0.3, max: 1.0 },
    restBetweenWaves: 3.0,

    // Boss waves
    bossInterval: 5,
    bossHealthPerWave: 5,      // health = wave * bossHealthPerWave
    bossSizeMultiplier: 3,
    bossScoreMultiplier: 10,
    bossAttackInterval: 2.5,   // seconds between attack pattern switches
    bossBulletCount: 12,       // circular bullet count
    bossChargeSpeed: 250,
    bossBulletSpeed: 200,

    // Edge spawn margin
    spawnMargin: 30,
  },

  // ===== Difficulty Agent =====
  difficulty: {
    initial: 0.5,
    min: 0.1,
    max: 0.95,
    changeRate: 0.1,           // max delta per tick = (perf - 0.5) * changeRate
    maxDeltaPerTick: 0.05,     // absolute cap on change per tick
    tickInterval: 2000,        // ms between difficulty evaluations

    // Performance score thresholds
    performanceTarget: 0.5,    // center point
    increaseThreshold: 0.6,    // above this => difficulty increases
    decreaseThreshold: 0.4,    // below this => difficulty decreases

    // Performance weight factors
    weights: {
      accuracy: 0.3,
      dodgeRate: 0.3,
      killSpeed: 0.2,
      damage: 0.2,
    },

    // Kill speed normalization
    killSpeedMax: 2.0,         // kills/second at max performance
    damageTakenMax: 3,         // damage count at min performance

    // Difficulty scaling tables
    scaling: {
      speedMultiplier:    { at0: 0.7, at05: 1.0, at1: 1.4 },
      healthMultiplier:   { at0: 0.8, at05: 1.0, at1: 1.3 },
      spawnInterval:      { at0: 2.5, at05: 1.5, at1: 0.8 },
      fireRateMultiplier: { at0: 1.5, at05: 1.0, at1: 0.6 }, // lower = faster shooting
    },
  },

  // ===== Balance Agent =====
  balance: {
    // Power-up drop chances
    baseDropChance: 0.15,
    maxDropChance: 0.40,
    minDropChance: 0.05,

    // Health-based drop bonus
    lowHealthThreshold: 0.4,
    lowHealthBonus: 0.15,
    midHealthThreshold: 0.6,
    midHealthBonus: 0.05,

    // Difficulty-based drop bonus multiplier
    difficultyDropBonus: 0.05,

    // Guardrails
    maxEnemiesOnScreen: 20,
    guaranteedDropAfterWaves: 3,
    consecutiveDeathsForReset: 3,
    deathResetDifficulty: 0.2,

    // Enemy stat fine-tuning range
    statAdjustmentRange: 0.15, // +-15% fine-tuning on top of difficulty scaling
  },

  // ===== Debug Overlay =====
  debug: {
    toggleKey: 'Backquote',    // ` key (D conflicts with movement)
    maxGuardrailLogs: 5,
    overlayAlpha: 0.85,
    overlayPadding: 10,
    overlayWidth: 260,
    fontSize: 10,
    lineHeight: 14,
    barWidth: 120,
    barHeight: 10,
  },
};
