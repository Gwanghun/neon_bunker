import { CONFIG } from '../config/game-config.js';
import { AI_CONFIG } from '../config/ai-config.js';

/**
 * Debug Overlay — Renders AI system state on screen.
 * Toggle with backtick (`) key.
 * Shows: difficulty gauge, performance score, wave budget, drop chance, guardrail log.
 */
export class DebugOverlay {
  constructor() {
    this.cfg = AI_CONFIG.debug;
    this.visible = false;
  }

  /**
   * Toggle visibility.
   */
  toggle() {
    this.visible = !this.visible;
  }

  /**
   * Render the debug overlay.
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} params
   * @param {object} params.difficultyAgent
   * @param {object} params.balanceAgent
   * @param {object} params.waveManager
   * @param {object} params.game
   */
  render(ctx, { difficultyAgent, balanceAgent, waveManager, game }) {
    if (!this.visible) return;

    try {
      ctx.save();

      const x = CONFIG.WIDTH - this.cfg.overlayWidth - this.cfg.overlayPadding;
      const y = this.cfg.overlayPadding;
      const w = this.cfg.overlayWidth;
      const lineH = this.cfg.lineHeight;

      // Background
      ctx.fillStyle = `rgba(0, 0, 0, ${this.cfg.overlayAlpha})`;
      const totalLines = 20 + (balanceAgent ? balanceAgent.guardrailLog.length : 0);
      const h = totalLines * lineH + 20;
      ctx.fillRect(x - 5, y - 5, w + 10, h);

      // Border
      ctx.strokeStyle = '#00ffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 5, y - 5, w + 10, h);

      // Title
      ctx.fillStyle = '#00ffff';
      ctx.font = `${this.cfg.fontSize + 2}px ${CONFIG.UI.FONT}`;
      ctx.textAlign = 'left';
      let curY = y + lineH;
      ctx.fillText('[ AI DEBUG ]', x, curY);
      curY += lineH + 4;

      ctx.font = `${this.cfg.fontSize}px ${CONFIG.UI.FONT}`;

      // ===== Difficulty =====
      if (difficultyAgent) {
        ctx.fillStyle = '#ffff00';
        ctx.fillText('DIFFICULTY', x, curY);
        curY += lineH;

        // Difficulty gauge bar
        const diff = difficultyAgent.difficulty;
        this._drawGaugeBar(ctx, x, curY - 8, this.cfg.barWidth, this.cfg.barHeight, diff, 0, 1);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(`${(diff * 100).toFixed(1)}%`, x + this.cfg.barWidth + 8, curY);
        curY += lineH + 2;

        // Performance score
        ctx.fillStyle = '#00ff80';
        ctx.fillText(`PERFORMANCE: ${(difficultyAgent.performanceScore * 100).toFixed(1)}%`, x, curY);
        curY += lineH;

        // Metrics
        ctx.fillStyle = '#888888';
        const m = difficultyAgent.metrics;
        ctx.fillText(`ACC:${(m.accuracy * 100).toFixed(0)}% DDG:${(m.dodgeRate * 100).toFixed(0)}%`, x, curY);
        curY += lineH;
        ctx.fillText(`KPS:${m.killSpeed.toFixed(2)} DMG:${m.damageTaken.toFixed(0)}`, x, curY);
        curY += lineH;

        // Scaling values
        ctx.fillStyle = '#666666';
        ctx.fillText(`SPD:${difficultyAgent.getSpeedMultiplier().toFixed(2)}x HP:${difficultyAgent.getHealthMultiplier().toFixed(2)}x`, x, curY);
        curY += lineH;
        ctx.fillText(`INT:${difficultyAgent.getSpawnInterval().toFixed(2)}s FR:${difficultyAgent.getFireRateMultiplier().toFixed(2)}x`, x, curY);
        curY += lineH + 4;
      }

      // ===== Wave =====
      if (waveManager) {
        ctx.fillStyle = '#ff00ff';
        ctx.fillText('WAVE', x, curY);
        curY += lineH;

        const ws = waveManager.getState();
        ctx.fillStyle = '#ffffff';
        ctx.fillText(`#${ws.waveNumber} [${ws.waveState}]`, x, curY);
        curY += lineH;

        ctx.fillStyle = '#888888';
        ctx.fillText(`ENEMIES: ${ws.enemiesRemaining} QUEUE: ${ws.spawnQueueLength}`, x, curY);
        curY += lineH;

        if (ws.isBossWave) {
          ctx.fillStyle = '#ff0040';
          ctx.fillText('** BOSS WAVE **', x, curY);
          curY += lineH;
        }

        // Budget info
        if (difficultyAgent) {
          const budget = waveManager.encounterDirector.calculateBudget(
            ws.waveNumber,
            difficultyAgent.difficulty
          );
          ctx.fillStyle = '#888888';
          ctx.fillText(`BUDGET: ${budget}`, x, curY);
          curY += lineH;
        }

        curY += 4;
      }

      // ===== Balance =====
      if (balanceAgent && game) {
        ctx.fillStyle = '#ff8000';
        ctx.fillText('BALANCE', x, curY);
        curY += lineH;

        // Drop chance
        const playerState = game.getPlayerState();
        const difficulty = difficultyAgent ? difficultyAgent.difficulty : 0.5;
        const dropChance = playerState
          ? balanceAgent.getCurrentDropChance(playerState.health, CONFIG.PLAYER.MAX_HEALTH, difficulty)
          : AI_CONFIG.balance.baseDropChance;

        ctx.fillStyle = '#ffffff';
        ctx.fillText(`DROP CHANCE: ${(dropChance * 100).toFixed(1)}%`, x, curY);
        curY += lineH;

        ctx.fillStyle = '#888888';
        ctx.fillText(`DRY STREAK: ${balanceAgent.wavesSinceLastDrop}w`, x, curY);
        curY += lineH;

        if (balanceAgent.forceDrop) {
          ctx.fillStyle = '#ffff00';
          ctx.fillText('FORCE DROP ACTIVE', x, curY);
          curY += lineH;
        }

        // Active enemies
        const activeCount = game.getActiveEnemies().length;
        ctx.fillStyle = '#888888';
        ctx.fillText(`ACTIVE: ${activeCount}/${AI_CONFIG.balance.maxEnemiesOnScreen}`, x, curY);
        curY += lineH + 4;

        // Guardrail log
        if (balanceAgent.guardrailLog.length > 0) {
          ctx.fillStyle = '#ff0040';
          ctx.fillText('GUARDRAILS', x, curY);
          curY += lineH;

          for (const entry of balanceAgent.guardrailLog) {
            const ago = ((Date.now() - entry.time) / 1000).toFixed(0);
            ctx.fillStyle = '#ff6666';
            ctx.fillText(`${ago}s: ${entry.type}`, x, curY);
            curY += lineH;
          }
        }
      }

      ctx.restore();
    } catch (err) {
      // Debug overlay should never crash the game
      console.warn('[DebugOverlay] render error:', err);
    }
  }

  /**
   * Draw a horizontal gauge bar.
   */
  _drawGaugeBar(ctx, x, y, width, height, value, min, max) {
    const ratio = Math.max(0, Math.min(1, (value - min) / (max - min)));

    // Background
    ctx.fillStyle = '#333333';
    ctx.fillRect(x, y, width, height);

    // Fill — color changes based on value
    let color;
    if (ratio < 0.3) color = '#00ff00';
    else if (ratio < 0.6) color = '#ffff00';
    else if (ratio < 0.8) color = '#ff8000';
    else color = '#ff0040';

    ctx.fillStyle = color;
    ctx.fillRect(x, y, width * ratio, height);

    // Border
    ctx.strokeStyle = '#666666';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, width, height);
  }
}
