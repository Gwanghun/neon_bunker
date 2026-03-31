import { WEAPON_DEFS } from '../config/weapon-defs.js';
import { PASSIVE_DEFS } from '../config/passive-defs.js';

/**
 * Inventory System — Manages weapon and passive module slots.
 * 6 weapon slots (first is always neon_sidearm).
 * 6 passive slots.
 */
export class Inventory {
  constructor() {
    this.maxWeaponSlots = 6;
    this.maxPassiveSlots = 6;

    // { id: string, level: number }
    this.weapons = [];
    this.passives = [];
  }

  /**
   * Initialize inventory with default weapon.
   */
  init() {
    this.weapons = [{ id: 'neon_sidearm', level: 1 }];
    this.passives = [];
  }

  /**
   * Reset inventory.
   */
  reset() {
    this.init();
  }

  // ===== Weapon Operations =====

  addWeapon(id) {
    if (this.hasWeapon(id)) return false;
    if (this.weapons.length >= this.maxWeaponSlots) return false;
    if (!WEAPON_DEFS[id]) return false;

    this.weapons.push({ id, level: 1 });
    return true;
  }

  upgradeWeapon(id) {
    const weapon = this.getWeapon(id);
    if (!weapon) return false;

    const def = WEAPON_DEFS[id];
    if (!def) return false;
    if (weapon.level >= def.maxLevel) return false;

    weapon.level++;
    return true;
  }

  getWeapon(id) {
    return this.weapons.find(w => w.id === id) || null;
  }

  hasWeapon(id) {
    return this.weapons.some(w => w.id === id);
  }

  getAllWeapons() {
    return this.weapons;
  }

  isWeaponSlotsFull() {
    return this.weapons.length >= this.maxWeaponSlots;
  }

  /**
   * Get weapon stats for a given weapon id (with current level).
   */
  getWeaponStats(id) {
    const weapon = this.getWeapon(id);
    if (!weapon) return null;

    const def = WEAPON_DEFS[id];
    if (!def) return null;

    return def.levels[weapon.level - 1];
  }

  // ===== Passive Operations =====

  addPassive(id) {
    if (this.hasPassive(id)) return false;
    if (this.passives.length >= this.maxPassiveSlots) return false;
    if (!PASSIVE_DEFS[id]) return false;

    this.passives.push({ id, level: 1 });
    return true;
  }

  upgradePassive(id) {
    const passive = this.getPassive(id);
    if (!passive) return false;

    const def = PASSIVE_DEFS[id];
    if (!def) return false;
    if (passive.level >= def.maxLevel) return false;

    passive.level++;
    return true;
  }

  getPassive(id) {
    return this.passives.find(p => p.id === id) || null;
  }

  hasPassive(id) {
    return this.passives.some(p => p.id === id);
  }

  getAllPassives() {
    return this.passives;
  }

  isPassiveSlotsFull() {
    return this.passives.length >= this.maxPassiveSlots;
  }

  // ===== Stat Bonuses =====

  /**
   * Aggregate all passive effects into a single bonuses object.
   * @returns {{ cooldownReduction: number, damageMultiplier: number, pickupRange: number, maxHealthBonus: number, speedMultiplier: number }}
   */
  getStatBonuses() {
    const bonuses = {
      cooldownReduction: 0,
      damageMultiplier: 0,
      pickupRange: 0,
      maxHealthBonus: 0,
      speedMultiplier: 0,
    };

    for (const passive of this.passives) {
      const def = PASSIVE_DEFS[passive.id];
      if (!def) continue;

      const stats = def.levels[passive.level - 1];
      if (!stats) continue;

      for (const [key, value] of Object.entries(stats)) {
        if (key in bonuses) {
          bonuses[key] += value;
        }
      }
    }

    return bonuses;
  }
}
