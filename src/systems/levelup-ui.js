import { CONFIG } from '../config/game-config.js';
import { WEAPON_DEFS } from '../config/weapon-defs.js';
import { PASSIVE_DEFS } from '../config/passive-defs.js';
import { playSound } from '../assets/sounds.js';

/**
 * Level-Up UI — Shows 3 upgrade cards when the player levels up.
 * Game pauses during selection.
 * Input: 1/2/3 keys or mouse click.
 */
export class LevelUpUI {
  constructor() {
    this.choices = []; // { type, id, label, description, isNew }
    this.selectedIndex = -1;
    this.flashTimer = 0;
    this.glitchTimer = 0;
    this.active = false;
  }

  /**
   * Generate 3 level-up choices based on current inventory.
   * @param {object} inventory - Inventory instance
   * @returns {Array} choices
   */
  generateChoices(inventory) {
    const pool = [];

    // Existing weapon upgrades
    for (const weapon of inventory.getAllWeapons()) {
      const def = WEAPON_DEFS[weapon.id];
      if (def && weapon.level < def.maxLevel) {
        pool.push({
          type: 'weapon_upgrade',
          id: weapon.id,
          label: `UPGRADE Lv.${weapon.level}→${weapon.level + 1}`,
          description: def.name,
          isNew: false,
          weight: 3, // Upgrades are prioritized
        });
      }
    }

    // New weapons (if slots available)
    if (!inventory.isWeaponSlotsFull()) {
      for (const [id, def] of Object.entries(WEAPON_DEFS)) {
        if (def.type === 'main') continue; // Only auto weapons are new pickups
        if (inventory.hasWeapon(id)) continue;
        pool.push({
          type: 'new_weapon',
          id,
          label: 'NEW WEAPON',
          description: def.name + ' - ' + def.description,
          isNew: true,
          weight: 2,
        });
      }
    }

    // Existing passive upgrades
    for (const passive of inventory.getAllPassives()) {
      const def = PASSIVE_DEFS[passive.id];
      if (def && passive.level < def.maxLevel) {
        pool.push({
          type: 'passive_upgrade',
          id: passive.id,
          label: `UPGRADE Lv.${passive.level}→${passive.level + 1}`,
          description: def.name,
          isNew: false,
          weight: 3,
        });
      }
    }

    // New passives (if slots available)
    if (!inventory.isPassiveSlotsFull()) {
      for (const [id, def] of Object.entries(PASSIVE_DEFS)) {
        if (inventory.hasPassive(id)) continue;
        pool.push({
          type: 'new_passive',
          id,
          label: 'NEW MODULE',
          description: def.name + ' - ' + def.description,
          isNew: true,
          weight: 2,
        });
      }
    }

    // Weighted shuffle and pick 3
    this.choices = this._weightedSample(pool, 3);
    this.selectedIndex = -1;
    this.glitchTimer = 0.5;

    // If no choices available (all maxed), skip level-up UI
    if (this.choices.length === 0) {
      this.active = false;
      return this.choices;
    }

    this.active = true;

    return this.choices;
  }

  /**
   * Weighted random sampling without replacement.
   */
  _weightedSample(pool, count) {
    const result = [];
    const remaining = [...pool];

    for (let i = 0; i < count && remaining.length > 0; i++) {
      const totalWeight = remaining.reduce((sum, item) => sum + item.weight, 0);
      let roll = Math.random() * totalWeight;

      for (let j = 0; j < remaining.length; j++) {
        roll -= remaining[j].weight;
        if (roll <= 0) {
          result.push(remaining[j]);
          remaining.splice(j, 1);
          break;
        }
      }
    }

    return result;
  }

  /**
   * Handle input for card selection.
   * @param {object} input - Input instance
   * @returns {{ type, id } | null} Selected choice or null
   */
  handleInput(input) {
    if (!this.active || this.choices.length === 0) return null;
    if (this.glitchTimer > 0) return null; // Wait for glitch transition

    // Key selection (1, 2, 3)
    if (input.consumeKey('Digit1') || input.consumeKey('Numpad1')) {
      return this._selectCard(0);
    }
    if (input.consumeKey('Digit2') || input.consumeKey('Numpad2')) {
      return this._selectCard(1);
    }
    if (input.consumeKey('Digit3') || input.consumeKey('Numpad3')) {
      return this._selectCard(2);
    }

    // Mouse click selection
    if (input.mouseDown) {
      const cardWidth = 180;
      const cardHeight = 220;
      const totalWidth = this.choices.length * (cardWidth + 20) - 20;
      const startX = (CONFIG.WIDTH - totalWidth) / 2;
      const cardY = CONFIG.HEIGHT / 2 - cardHeight / 2;

      for (let i = 0; i < this.choices.length; i++) {
        const cardX = startX + i * (cardWidth + 20);
        if (
          input.mouseX >= cardX && input.mouseX <= cardX + cardWidth &&
          input.mouseY >= cardY && input.mouseY <= cardY + cardHeight
        ) {
          // Prevent repeated selection from held mouse
          input.mouseDown = false;
          return this._selectCard(i);
        }
      }
    }

    return null;
  }

  _selectCard(index) {
    if (index >= this.choices.length) return null;

    this.selectedIndex = index;
    this.flashTimer = 0.3;
    this.active = false;
    playSound('cardSelect');

    return this.choices[index];
  }

  /**
   * Apply the selected choice to the inventory.
   * @param {object} choice
   * @param {object} inventory
   */
  applyChoice(choice, inventory) {
    if (!choice) return;

    switch (choice.type) {
      case 'new_weapon':
        inventory.addWeapon(choice.id);
        break;
      case 'weapon_upgrade':
        inventory.upgradeWeapon(choice.id);
        break;
      case 'new_passive':
        inventory.addPassive(choice.id);
        break;
      case 'passive_upgrade':
        inventory.upgradePassive(choice.id);
        break;
    }
  }

  /**
   * Update timers.
   */
  update(dt) {
    if (this.glitchTimer > 0) {
      this.glitchTimer -= dt;
    }
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
    }
  }

  /**
   * Render the level-up UI overlay.
   */
  render(ctx) {
    if (!this.active && this.flashTimer <= 0) return;

    ctx.save();

    // Dim background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    // CRT glitch effect during transition
    if (this.glitchTimer > 0) {
      const intensity = this.glitchTimer / 0.5;
      this._drawGlitchEffect(ctx, intensity);
    }

    // Selection flash
    if (this.flashTimer > 0) {
      const alpha = this.flashTimer / 0.3;
      ctx.fillStyle = `rgba(0, 255, 255, ${alpha * 0.3})`;
      ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
    }

    if (!this.active) {
      ctx.restore();
      return;
    }

    // Title
    ctx.fillStyle = '#00ffff';
    ctx.font = `20px ${CONFIG.UI.FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('LEVEL UP', CONFIG.WIDTH / 2, 100);

    ctx.fillStyle = '#888888';
    ctx.font = `10px ${CONFIG.UI.FONT}`;
    ctx.fillText('CHOOSE AN UPGRADE', CONFIG.WIDTH / 2, 125);

    // Draw cards
    const cardWidth = 180;
    const cardHeight = 220;
    const totalWidth = this.choices.length * (cardWidth + 20) - 20;
    const startX = (CONFIG.WIDTH - totalWidth) / 2;
    const cardY = CONFIG.HEIGHT / 2 - cardHeight / 2;

    for (let i = 0; i < this.choices.length; i++) {
      const choice = this.choices[i];
      const cardX = startX + i * (cardWidth + 20);

      // Check hover
      const isHovered = this._isMouseOverCard(cardX, cardY, cardWidth, cardHeight);

      this._drawCard(ctx, cardX, cardY, cardWidth, cardHeight, choice, i, isHovered);
    }

    // Key hints
    ctx.fillStyle = '#666666';
    ctx.font = `10px ${CONFIG.UI.FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('PRESS 1, 2, OR 3 TO SELECT', CONFIG.WIDTH / 2, CONFIG.HEIGHT - 60);

    ctx.restore();
  }

  _isMouseOverCard(cardX, cardY, cardWidth, cardHeight) {
    // We can't access input directly here, so we won't do hover effect
    // Hover is handled by mouse position in handleInput
    return false;
  }

  _drawCard(ctx, x, y, w, h, choice, index, isHovered) {
    // Card background
    const bgAlpha = isHovered ? 0.9 : 0.8;
    ctx.fillStyle = `rgba(10, 10, 50, ${bgAlpha})`;
    ctx.fillRect(x, y, w, h);

    // Border
    const borderColor = choice.isNew ? '#ff00ff' : '#00ffff';
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    // Glow on hover
    if (isHovered) {
      ctx.shadowColor = borderColor;
      ctx.shadowBlur = 10;
      ctx.strokeRect(x, y, w, h);
      ctx.shadowBlur = 0;
    }

    // Key number
    ctx.fillStyle = '#ffff00';
    ctx.font = `16px ${CONFIG.UI.FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${index + 1}`, x + w / 2, y + 28);

    // Label (NEW WEAPON / UPGRADE etc.)
    const labelColor = choice.isNew ? '#ff00ff' : '#00ff80';
    ctx.fillStyle = labelColor;
    ctx.font = `8px ${CONFIG.UI.FONT}`;
    ctx.fillText(choice.label, x + w / 2, y + 55);

    // Icon area (simple representation)
    this._drawWeaponIcon(ctx, x + w / 2, y + 100, choice);

    // Description
    ctx.fillStyle = '#ffffff';
    ctx.font = `9px ${CONFIG.UI.FONT}`;
    const lines = this._wrapText(choice.description, 18);
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x + w / 2, y + 155 + i * 14);
    }

    // Type indicator
    const typeLabel = choice.type.includes('weapon') ? 'WEAPON' : 'MODULE';
    ctx.fillStyle = '#444444';
    ctx.font = `7px ${CONFIG.UI.FONT}`;
    ctx.fillText(typeLabel, x + w / 2, y + h - 15);
  }

  _drawWeaponIcon(ctx, cx, cy, choice) {
    ctx.save();

    switch (choice.id) {
      case 'neon_sidearm':
        // Pistol icon
        ctx.fillStyle = '#00ffff';
        ctx.fillRect(cx - 8, cy - 3, 16, 6);
        ctx.fillRect(cx + 2, cy - 3, 4, 12);
        break;

      case 'sentry_drone':
        // Triangle drone
        ctx.fillStyle = '#00ffff';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 10);
        ctx.lineTo(cx + 10, cy + 8);
        ctx.lineTo(cx - 10, cy + 8);
        ctx.closePath();
        ctx.fill();
        break;

      case 'orbit_blades':
        // Rotating blades circle
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, 15, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 3; i++) {
          const a = (Math.PI * 2 * i) / 3 + Date.now() * 0.003;
          const bx = cx + Math.cos(a) * 15;
          const by = cy + Math.sin(a) * 15;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(bx - 2, by - 5, 4, 10);
        }
        break;

      case 'arc_emitter':
        // Lightning bolt
        ctx.strokeStyle = '#4488ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 5, cy - 12);
        ctx.lineTo(cx + 2, cy - 2);
        ctx.lineTo(cx - 3, cy);
        ctx.lineTo(cx + 5, cy + 12);
        ctx.stroke();
        break;

      case 'overclock_chip':
        // Gear/chip
        ctx.fillStyle = '#ff8000';
        ctx.fillRect(cx - 8, cy - 8, 16, 16);
        ctx.fillStyle = '#0a0a2e';
        ctx.fillRect(cx - 4, cy - 4, 8, 8);
        break;

      case 'capacitor_pack':
        // Battery
        ctx.fillStyle = '#ff0040';
        ctx.fillRect(cx - 6, cy - 10, 12, 20);
        ctx.fillRect(cx - 3, cy - 13, 6, 3);
        break;

      case 'magnet_coil':
        // U-magnet
        ctx.strokeStyle = '#ff00ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 10, 0, Math.PI);
        ctx.stroke();
        ctx.fillStyle = '#ff00ff';
        ctx.fillRect(cx - 13, cy - 8, 6, 12);
        ctx.fillRect(cx + 7, cy - 8, 6, 12);
        break;

      case 'reactor_core':
        // Atom/circle
        ctx.strokeStyle = '#00ff80';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#00ff80';
        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fill();
        break;

      case 'nano_armor':
        // Shield
        ctx.fillStyle = '#00ffff';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 12);
        ctx.lineTo(cx + 10, cy - 6);
        ctx.lineTo(cx + 8, cy + 8);
        ctx.lineTo(cx, cy + 12);
        ctx.lineTo(cx - 8, cy + 8);
        ctx.lineTo(cx - 10, cy - 6);
        ctx.closePath();
        ctx.fill();
        break;

      default:
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 8, cy - 8, 16, 16);
    }

    ctx.restore();
  }

  _wrapText(text, maxChars) {
    if (text.length <= maxChars) return [text];
    const words = text.split(' ');
    const lines = [];
    let currentLine = '';

    for (const word of words) {
      if ((currentLine + ' ' + word).trim().length > maxChars) {
        if (currentLine) lines.push(currentLine.trim());
        currentLine = word;
      } else {
        currentLine = (currentLine + ' ' + word).trim();
      }
    }
    if (currentLine) lines.push(currentLine.trim());
    return lines;
  }

  _drawGlitchEffect(ctx, intensity) {
    // CRT glitch bars
    const barCount = Math.floor(intensity * 8);
    for (let i = 0; i < barCount; i++) {
      const y = Math.random() * CONFIG.HEIGHT;
      const h = 2 + Math.random() * 4;
      const offset = (Math.random() - 0.5) * 20 * intensity;
      ctx.fillStyle = `rgba(0, 255, 255, ${intensity * 0.3})`;
      ctx.fillRect(offset, y, CONFIG.WIDTH, h);
    }
  }
}
