/**
 * Passive Module Definitions — Stat-boosting passive items.
 * Each passive has up to 5 levels.
 */
export const PASSIVE_DEFS = {
  overclock_chip: {
    name: 'Overclock Chip',
    description: 'Reduces cooldown',
    maxLevel: 5,
    levels: [
      { cooldownReduction: 0.08 },
      { cooldownReduction: 0.16 },
      { cooldownReduction: 0.24 },
      { cooldownReduction: 0.32 },
      { cooldownReduction: 0.40 },
    ],
  },

  capacitor_pack: {
    name: 'Capacitor Pack',
    description: 'Increases damage',
    maxLevel: 5,
    levels: [
      { damageMultiplier: 0.10 },
      { damageMultiplier: 0.20 },
      { damageMultiplier: 0.30 },
      { damageMultiplier: 0.40 },
      { damageMultiplier: 0.50 },
    ],
  },

  magnet_coil: {
    name: 'Magnet Coil',
    description: 'Increases XP pickup range',
    maxLevel: 5,
    levels: [
      { pickupRange: 40 },
      { pickupRange: 80 },
      { pickupRange: 120 },
      { pickupRange: 160 },
      { pickupRange: 200 },
    ],
  },

  reactor_core: {
    name: 'Reactor Core',
    description: 'Increases max health',
    maxLevel: 5,
    levels: [
      { maxHealthBonus: 1 },
      { maxHealthBonus: 2 },
      { maxHealthBonus: 3 },
      { maxHealthBonus: 4 },
      { maxHealthBonus: 5 },
    ],
  },

  nano_armor: {
    name: 'Nano Armor',
    description: 'Increases movement speed',
    maxLevel: 5,
    levels: [
      { speedMultiplier: 0.08 },
      { speedMultiplier: 0.16 },
      { speedMultiplier: 0.24 },
      { speedMultiplier: 0.32 },
      { speedMultiplier: 0.40 },
    ],
  },
};
