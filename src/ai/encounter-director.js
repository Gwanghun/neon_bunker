import { CONFIG } from '../config/game-config.js';
import { AI_CONFIG } from '../config/ai-config.js';

/**
 * Encounter Director — Decides wave composition and spawn patterns.
 * Uses a budget system to determine enemy count/type per wave.
 * Handles boss waves every N waves.
 */
export class EncounterDirector {
  constructor() {
    this.cfg = AI_CONFIG.encounter;
  }

  /**
   * Generate a wave plan for the given wave number and difficulty.
   * @param {number} waveNumber - Current wave (1-based)
   * @param {number} difficulty - 0.0~1.0 from DifficultyAgent
   * @returns {{ composition: Array, pattern: string, isBoss: boolean, bossConfig: object|null }}
   */
  generateWave(waveNumber, difficulty) {
    try {
      const isBoss = waveNumber > 0 && waveNumber % this.cfg.bossInterval === 0;

      if (isBoss) {
        return this._generateBossWave(waveNumber, difficulty);
      }

      const budget = this.calculateBudget(waveNumber, difficulty);
      const composition = this._selectComposition(budget, waveNumber, difficulty);
      const pattern = this._selectSpawnPattern(waveNumber);

      return { composition, pattern, isBoss: false, bossConfig: null };
    } catch (err) {
      console.warn('[EncounterDirector] generateWave error, using fallback:', err);
      return this._fallbackWave(waveNumber);
    }
  }

  /**
   * Calculate wave budget based on wave number and difficulty.
   * Formula: floor((baseBudget + wave * budgetPerWave) * (min + difficulty * range))
   */
  calculateBudget(waveNumber, difficulty) {
    const base = this.cfg.baseBudget + waveNumber * this.cfg.budgetPerWave;
    const multiplier = this.cfg.budgetDifficultyMin + difficulty * this.cfg.budgetDifficultyRange;
    return Math.floor(base * multiplier);
  }

  /**
   * Fill composition array with enemies that fit the budget.
   */
  _selectComposition(budget, waveNumber, difficulty) {
    const composition = [];
    let remaining = budget;

    // Determine available types based on wave
    const available = [];
    for (const [type, unlockWave] of Object.entries(this.cfg.enemyUnlockWave)) {
      if (waveNumber >= unlockWave) {
        available.push({ type, cost: this.cfg.enemyCost[type] });
      }
    }

    // Sort by cost descending so we try expensive enemies first when appropriate
    available.sort((a, b) => b.cost - a.cost);

    // Spend budget
    while (remaining > 0) {
      // Filter to types we can afford
      const affordable = available.filter(e => e.cost <= remaining);
      if (affordable.length === 0) break;

      // Weighted random selection: higher difficulty favors expensive enemies
      const selected = this._weightedSelect(affordable, difficulty, waveNumber);
      composition.push(selected.type);
      remaining -= selected.cost;
    }

    return composition;
  }

  /**
   * Weighted random selection among affordable enemy types.
   * Higher difficulty biases toward more expensive (harder) enemies.
   */
  _weightedSelect(affordable, difficulty, waveNumber) {
    // Build weights: more expensive types get higher weight at higher difficulty
    const weights = affordable.map(e => {
      const costWeight = 1 + (e.cost - 1) * difficulty * 1.5;
      return costWeight;
    });

    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let roll = Math.random() * totalWeight;

    for (let i = 0; i < affordable.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return affordable[i];
    }

    return affordable[affordable.length - 1];
  }

  /**
   * Select spawn pattern based on wave number.
   * Early waves use random; later waves use varied patterns.
   */
  _selectSpawnPattern(waveNumber) {
    const patterns = this.cfg.patterns;

    if (waveNumber <= 2) {
      return 'random';
    }

    // Cycle through patterns with some randomness
    const patternIndex = (waveNumber + Math.floor(Math.random() * 2)) % patterns.length;
    return patterns[patternIndex];
  }

  /**
   * Generate boss wave configuration.
   */
  _generateBossWave(waveNumber, difficulty) {
    const bossConfig = {
      health: waveNumber * this.cfg.bossHealthPerWave,
      hitbox: CONFIG.ENEMY.charger.hitbox * this.cfg.bossSizeMultiplier,
      speed: CONFIG.ENEMY.charger.speed * 0.6,
      score: waveNumber * 100 * this.cfg.bossScoreMultiplier,
      fireRate: this.cfg.bossAttackInterval,
      bulletSpeed: this.cfg.bossBulletSpeed,
      bulletCount: this.cfg.bossBulletCount,
      chargeSpeed: this.cfg.bossChargeSpeed,
    };

    return {
      composition: ['boss'],
      pattern: 'circle',
      isBoss: true,
      bossConfig,
    };
  }

  /**
   * Fallback wave if generation fails — simple charger wave.
   */
  _fallbackWave(waveNumber) {
    const count = Math.min(3 + waveNumber, 10);
    return {
      composition: Array(count).fill('charger'),
      pattern: 'random',
      isBoss: false,
      bossConfig: null,
    };
  }

  /**
   * Calculate spawn positions for a given pattern.
   * @param {string} pattern - Pattern name
   * @param {number} count - Number of enemies
   * @returns {Array<{x: number, y: number}>}
   */
  calculateSpawnPositions(pattern, count) {
    try {
      switch (pattern) {
        case 'circle':
          return this._circlePositions(count);
        case 'v_formation':
          return this._vFormationPositions(count);
        case 'edge_rush':
          return this._edgeRushPositions(count);
        case 'random':
        default:
          return this._randomPositions(count);
      }
    } catch (err) {
      console.warn('[EncounterDirector] spawn position error, using random:', err);
      return this._randomPositions(count);
    }
  }

  /**
   * Random positions along screen edges.
   */
  _randomPositions(count) {
    const positions = [];
    for (let i = 0; i < count; i++) {
      positions.push(this._getRandomEdgePosition());
    }
    return positions;
  }

  /**
   * Circle formation — enemies spawn at equal angles from screen edges.
   */
  _circlePositions(count) {
    const positions = [];
    const cx = CONFIG.WIDTH / 2;
    const cy = CONFIG.HEIGHT / 2;
    const radius = Math.max(CONFIG.WIDTH, CONFIG.HEIGHT) / 2 + this.cfg.spawnMargin;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      positions.push({
        x: cx + Math.cos(angle) * radius,
        y: cy + Math.sin(angle) * radius,
      });
    }
    return positions;
  }

  /**
   * V-formation — enemies enter from the top in a V shape.
   */
  _vFormationPositions(count) {
    const positions = [];
    const centerX = CONFIG.WIDTH / 2;
    const startY = -this.cfg.spawnMargin;
    const spacing = 40;

    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / 2);
      const side = i % 2 === 0 ? -1 : 1;
      const x = centerX + side * (row + 1) * spacing;
      const y = startY - row * spacing * 0.5;
      positions.push({ x, y });
    }
    return positions;
  }

  /**
   * Edge rush — all enemies spawn from one random edge.
   */
  _edgeRushPositions(count) {
    const positions = [];
    const side = Math.floor(Math.random() * 4);
    const margin = this.cfg.spawnMargin;

    for (let i = 0; i < count; i++) {
      let x, y;
      const spread = (i / Math.max(count - 1, 1));

      switch (side) {
        case 0: // top
          x = CONFIG.WIDTH * 0.1 + CONFIG.WIDTH * 0.8 * spread;
          y = -margin;
          break;
        case 1: // right
          x = CONFIG.WIDTH + margin;
          y = CONFIG.HEIGHT * 0.1 + CONFIG.HEIGHT * 0.8 * spread;
          break;
        case 2: // bottom
          x = CONFIG.WIDTH * 0.1 + CONFIG.WIDTH * 0.8 * spread;
          y = CONFIG.HEIGHT + margin;
          break;
        case 3: // left
          x = -margin;
          y = CONFIG.HEIGHT * 0.1 + CONFIG.HEIGHT * 0.8 * spread;
          break;
      }

      positions.push({ x, y });
    }
    return positions;
  }

  /**
   * Get a single random edge position.
   */
  _getRandomEdgePosition() {
    const side = Math.floor(Math.random() * 4);
    const margin = this.cfg.spawnMargin;
    let x, y;

    switch (side) {
      case 0: x = Math.random() * CONFIG.WIDTH; y = -margin; break;
      case 1: x = CONFIG.WIDTH + margin; y = Math.random() * CONFIG.HEIGHT; break;
      case 2: x = Math.random() * CONFIG.WIDTH; y = CONFIG.HEIGHT + margin; break;
      case 3: x = -margin; y = Math.random() * CONFIG.HEIGHT; break;
    }

    return { x, y };
  }
}
