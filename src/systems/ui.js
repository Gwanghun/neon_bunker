import { CONFIG } from '../config/game-config.js';

export class UISystem {
  constructor() {
    this.waveAnnouncement = '';
    this.waveAnnouncementTimer = 0;
  }

  announceWave(waveNumber) {
    this.waveAnnouncement = `WAVE ${waveNumber}`;
    this.waveAnnouncementTimer = 2.0;
  }

  update(dt) {
    if (this.waveAnnouncementTimer > 0) {
      this.waveAnnouncementTimer -= dt;
    }
  }

  /**
   * Render HUD with vampire survivors extensions.
   * @param {object} ctx
   * @param {object} player
   * @param {object} scoreSystem
   * @param {number} waveNumber
   * @param {object} extra - { xp, xpToNextLevel, playerLevel, runTimeElapsed, inventory }
   */
  renderHUD(ctx, player, scoreSystem, waveNumber, extra = {}) {
    ctx.save();

    const { xp = 0, xpToNextLevel = 10, playerLevel = 1, runTimeElapsed = 0, inventory = null } = extra;

    // ===== Top Left: Score + Health =====
    ctx.fillStyle = CONFIG.UI.COLOR;
    ctx.font = `14px ${CONFIG.UI.FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE: ${scoreSystem.score}`, 16, 28);

    // High score
    ctx.font = `10px ${CONFIG.UI.FONT}`;
    ctx.fillStyle = '#888888';
    ctx.fillText(`HI: ${scoreSystem.highScore}`, 16, 44);

    // Multiplier
    if (scoreSystem.multiplier > 1) {
      ctx.fillStyle = '#ffff00';
      ctx.font = `12px ${CONFIG.UI.FONT}`;
      ctx.fillText(`x${scoreSystem.multiplier}`, 200, 28);
    }

    // Health - hearts below score
    const heartSize = 12;
    const heartSpacing = 18;
    const heartY = 54;
    const maxHealth = player.maxHealth || CONFIG.PLAYER.MAX_HEALTH;
    for (let i = 0; i < maxHealth; i++) {
      const hx = 16 + i * heartSpacing;
      if (i < player.health) {
        this.drawHeart(ctx, hx, heartY, heartSize, '#ff0040');
      } else {
        this.drawHeart(ctx, hx, heartY, heartSize, '#333333');
      }
    }

    // Player level
    ctx.fillStyle = '#00ffff';
    ctx.font = `10px ${CONFIG.UI.FONT}`;
    ctx.fillText(`LV.${playerLevel}`, 16, 82);

    // ===== Top Center: Run Timer =====
    const minutes = Math.floor(runTimeElapsed / 60);
    const seconds = Math.floor(runTimeElapsed % 60);
    const timeStr = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

    ctx.fillStyle = '#ffffff';
    ctx.font = `18px ${CONFIG.UI.FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(timeStr, CONFIG.WIDTH / 2, 28);

    // Wave number (smaller, below timer)
    ctx.fillStyle = '#888888';
    ctx.font = `10px ${CONFIG.UI.FONT}`;
    ctx.fillText(`WAVE ${waveNumber}`, CONFIG.WIDTH / 2, 44);

    // Wave announcement
    if (this.waveAnnouncementTimer > 0) {
      const alpha = Math.min(1, this.waveAnnouncementTimer);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#00ffff';
      ctx.font = `28px ${CONFIG.UI.FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(this.waveAnnouncement, CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 40);
      ctx.globalAlpha = 1;
    }

    // ===== Bottom: XP Bar =====
    this._renderXPBar(ctx, xp, xpToNextLevel, playerLevel);

    // ===== Bottom Left: Weapon Slots =====
    if (inventory) {
      this._renderWeaponSlots(ctx, inventory);
      this._renderPassiveSlots(ctx, inventory);
    }

    ctx.restore();
  }

  _renderXPBar(ctx, xp, xpToNextLevel, playerLevel) {
    const barHeight = 8;
    const barY = CONFIG.HEIGHT - barHeight - 2;
    const barWidth = CONFIG.WIDTH - 4;
    const barX = 2;

    // Background
    ctx.fillStyle = '#111133';
    ctx.fillRect(barX, barY, barWidth, barHeight);

    // Fill
    const ratio = Math.min(1, xp / xpToNextLevel);
    ctx.fillStyle = '#00ffff';
    ctx.shadowColor = '#00ffff';
    ctx.shadowBlur = 4;
    ctx.fillRect(barX, barY, barWidth * ratio, barHeight);
    ctx.shadowBlur = 0;

    // Border
    ctx.strokeStyle = '#004488';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barWidth, barHeight);

    // XP text
    ctx.fillStyle = '#ffffff';
    ctx.font = `7px ${CONFIG.UI.FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${xp}/${xpToNextLevel}`, CONFIG.WIDTH / 2, barY - 2);
  }

  _renderWeaponSlots(ctx, inventory) {
    const slotSize = 18;
    const slotSpacing = 22;
    const startX = 8;
    const startY = CONFIG.HEIGHT - 38;

    ctx.fillStyle = '#666666';
    ctx.font = `7px ${CONFIG.UI.FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('WPN', startX, startY - 4);

    const weapons = inventory.getAllWeapons();

    for (let i = 0; i < inventory.maxWeaponSlots; i++) {
      const x = startX + i * slotSpacing;
      const y = startY;

      // Slot background
      ctx.fillStyle = i < weapons.length ? '#1a1a4a' : '#0a0a1a';
      ctx.fillRect(x, y, slotSize, slotSize);

      // Slot border
      ctx.strokeStyle = i < weapons.length ? '#00ffff' : '#222244';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, slotSize, slotSize);

      // Weapon icon/level
      if (i < weapons.length) {
        const weapon = weapons[i];
        ctx.fillStyle = '#00ffff';
        ctx.font = `6px ${CONFIG.UI.FONT}`;
        ctx.textAlign = 'center';

        // Simple icon based on weapon ID
        const initial = weapon.id.charAt(0).toUpperCase();
        ctx.fillText(initial, x + slotSize / 2, y + 10);

        // Level indicator
        ctx.fillStyle = '#ffff00';
        ctx.font = `5px ${CONFIG.UI.FONT}`;
        ctx.fillText(`${weapon.level}`, x + slotSize / 2, y + 16);
      }
    }
  }

  _renderPassiveSlots(ctx, inventory) {
    const slotSize = 18;
    const slotSpacing = 22;
    const startX = CONFIG.WIDTH - 8 - inventory.maxPassiveSlots * slotSpacing;
    const startY = CONFIG.HEIGHT - 38;

    ctx.fillStyle = '#666666';
    ctx.font = `7px ${CONFIG.UI.FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('MOD', CONFIG.WIDTH - 8, startY - 4);

    const passives = inventory.getAllPassives();

    for (let i = 0; i < inventory.maxPassiveSlots; i++) {
      const x = startX + i * slotSpacing;
      const y = startY;

      // Slot background
      ctx.fillStyle = i < passives.length ? '#1a1a4a' : '#0a0a1a';
      ctx.fillRect(x, y, slotSize, slotSize);

      // Slot border
      ctx.strokeStyle = i < passives.length ? '#ff00ff' : '#222244';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, slotSize, slotSize);

      // Passive icon/level
      if (i < passives.length) {
        const passive = passives[i];
        ctx.fillStyle = '#ff00ff';
        ctx.font = `6px ${CONFIG.UI.FONT}`;
        ctx.textAlign = 'center';

        const initial = passive.id.charAt(0).toUpperCase();
        ctx.fillText(initial, x + slotSize / 2, y + 10);

        // Level indicator
        ctx.fillStyle = '#ffff00';
        ctx.font = `5px ${CONFIG.UI.FONT}`;
        ctx.fillText(`${passive.level}`, x + slotSize / 2, y + 16);
      }
    }
  }

  renderMenu(ctx) {
    ctx.save();

    // Title
    ctx.fillStyle = '#00ffff';
    ctx.font = `32px ${CONFIG.UI.FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('NEON BUNKER', CONFIG.WIDTH / 2, 180);

    ctx.fillStyle = '#ff00ff';
    ctx.font = `20px ${CONFIG.UI.FONT}`;
    ctx.fillText('1 9 8 9', CONFIG.WIDTH / 2, 220);

    // Subtitle
    ctx.fillStyle = '#888888';
    ctx.font = `10px ${CONFIG.UI.FONT}`;
    ctx.fillText('SURVIVOR ARENA', CONFIG.WIDTH / 2, 260);

    // Instructions
    ctx.fillStyle = CONFIG.UI.COLOR;
    ctx.font = `12px ${CONFIG.UI.FONT}`;
    ctx.fillText('WASD / ARROWS - MOVE', CONFIG.WIDTH / 2, 340);
    ctx.fillText('MOUSE / SPACE - SHOOT', CONFIG.WIDTH / 2, 365);
    ctx.fillText('ESC / P - PAUSE', CONFIG.WIDTH / 2, 390);

    // Start prompt (blinking)
    if (Math.floor(Date.now() / 500) % 2 === 0) {
      ctx.fillStyle = '#ffff00';
      ctx.font = `14px ${CONFIG.UI.FONT}`;
      ctx.fillText('PRESS ENTER TO START', CONFIG.WIDTH / 2, 470);
    }

    ctx.restore();
  }

  renderPaused(ctx) {
    ctx.save();

    // Dim overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    ctx.fillStyle = '#00ffff';
    ctx.font = `28px ${CONFIG.UI.FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 20);

    ctx.fillStyle = CONFIG.UI.COLOR;
    ctx.font = `12px ${CONFIG.UI.FONT}`;
    ctx.fillText('PRESS ESC TO RESUME', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 + 30);

    ctx.restore();
  }

  renderGameOver(ctx, scoreSystem, waveNumber, extra = {}) {
    ctx.save();

    const { runTimeElapsed = 0, playerLevel = 1 } = extra;

    // Dim overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    // Game Over text
    ctx.fillStyle = '#ff0040';
    ctx.font = `32px ${CONFIG.UI.FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 100);

    // Stats
    ctx.fillStyle = CONFIG.UI.COLOR;
    ctx.font = `14px ${CONFIG.UI.FONT}`;
    ctx.fillText(`SCORE: ${scoreSystem.score}`, CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 50);
    ctx.fillText(`WAVE: ${waveNumber}`, CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 25);
    ctx.fillText(`LEVEL: ${playerLevel}`, CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2);

    // Survival time
    const minutes = Math.floor(runTimeElapsed / 60);
    const seconds = Math.floor(runTimeElapsed % 60);
    ctx.fillStyle = '#00ffff';
    ctx.font = `12px ${CONFIG.UI.FONT}`;
    ctx.fillText(`TIME: ${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`, CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 + 25);

    if (scoreSystem.score >= scoreSystem.highScore) {
      ctx.fillStyle = '#ffff00';
      ctx.font = `12px ${CONFIG.UI.FONT}`;
      ctx.fillText('NEW HIGH SCORE!', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 + 50);
    } else {
      ctx.fillStyle = '#888888';
      ctx.font = `12px ${CONFIG.UI.FONT}`;
      ctx.fillText(`BEST: ${scoreSystem.highScore}`, CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 + 50);
    }

    // Restart prompt
    if (Math.floor(Date.now() / 500) % 2 === 0) {
      ctx.fillStyle = '#00ffff';
      ctx.font = `12px ${CONFIG.UI.FONT}`;
      ctx.fillText('PRESS ENTER TO RESTART', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 + 100);
    }

    ctx.restore();
  }

  /**
   * Render the "Run Complete" screen (survived 12 minutes).
   */
  renderRunComplete(ctx, scoreSystem, waveNumber, extra = {}) {
    ctx.save();

    const { runTimeElapsed = 0, playerLevel = 1 } = extra;

    // Dim overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    // Victory text
    ctx.fillStyle = '#00ff80';
    ctx.font = `28px ${CONFIG.UI.FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('RUN COMPLETE', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 100);

    ctx.fillStyle = '#ffff00';
    ctx.font = `14px ${CONFIG.UI.FONT}`;
    ctx.fillText('YOU SURVIVED THE NEON BUNKER!', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 65);

    // Stats
    ctx.fillStyle = CONFIG.UI.COLOR;
    ctx.font = `14px ${CONFIG.UI.FONT}`;
    ctx.fillText(`SCORE: ${scoreSystem.score}`, CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 25);
    ctx.fillText(`WAVE: ${waveNumber}`, CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2);
    ctx.fillText(`LEVEL: ${playerLevel}`, CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 + 25);

    // Time
    const minutes = Math.floor(runTimeElapsed / 60);
    const seconds = Math.floor(runTimeElapsed % 60);
    ctx.fillStyle = '#00ffff';
    ctx.font = `12px ${CONFIG.UI.FONT}`;
    ctx.fillText(`TIME: ${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`, CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 + 50);

    if (scoreSystem.score >= scoreSystem.highScore) {
      ctx.fillStyle = '#ffff00';
      ctx.font = `12px ${CONFIG.UI.FONT}`;
      ctx.fillText('NEW HIGH SCORE!', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 + 75);
    }

    // Restart prompt
    if (Math.floor(Date.now() / 500) % 2 === 0) {
      ctx.fillStyle = '#00ffff';
      ctx.font = `12px ${CONFIG.UI.FONT}`;
      ctx.fillText('PRESS ENTER TO PLAY AGAIN', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 + 120);
    }

    ctx.restore();
  }

  drawHeart(ctx, x, y, size, color) {
    ctx.fillStyle = color;
    const s = size / 12;
    // Pixel heart using rects
    ctx.fillRect(x + 1 * s, y + 0 * s, 4 * s, 2 * s);
    ctx.fillRect(x + 7 * s, y + 0 * s, 4 * s, 2 * s);
    ctx.fillRect(x + 0 * s, y + 2 * s, 12 * s, 2 * s);
    ctx.fillRect(x + 0 * s, y + 4 * s, 12 * s, 2 * s);
    ctx.fillRect(x + 1 * s, y + 6 * s, 10 * s, 2 * s);
    ctx.fillRect(x + 2 * s, y + 8 * s, 8 * s, 2 * s);
    ctx.fillRect(x + 3 * s, y + 10 * s, 6 * s, 1 * s);
    ctx.fillRect(x + 4 * s, y + 11 * s, 4 * s, 1 * s);
  }
}
