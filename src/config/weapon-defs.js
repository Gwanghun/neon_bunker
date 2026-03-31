/**
 * Weapon Definitions — Data table for all weapons (main + auto).
 * Each weapon has up to 8 levels and an evolution recipe (Phase 2).
 */
export const WEAPON_DEFS = {
  neon_sidearm: {
    name: 'Neon Sidearm',
    type: 'main', // Manual fire — existing player gun
    description: 'Standard issue plasma pistol',
    maxLevel: 8,
    levels: [
      { damage: 10, fireRate: 0.15, bulletSpeed: 500, piercing: 0 },
      { damage: 12, fireRate: 0.14, bulletSpeed: 520, piercing: 0 },
      { damage: 14, fireRate: 0.13, bulletSpeed: 540, piercing: 0 },
      { damage: 17, fireRate: 0.12, bulletSpeed: 560, piercing: 1 },
      { damage: 20, fireRate: 0.11, bulletSpeed: 580, piercing: 1 },
      { damage: 24, fireRate: 0.10, bulletSpeed: 600, piercing: 1 },
      { damage: 28, fireRate: 0.09, bulletSpeed: 620, piercing: 2 },
      { damage: 35, fireRate: 0.08, bulletSpeed: 650, piercing: 2 },
    ],
    evolution: { requires: 'overclock_chip', result: 'supernova_cannon' },
  },

  sentry_drone: {
    name: 'Sentry Drone',
    type: 'auto',
    description: 'Auto-targeting combat drone',
    maxLevel: 8,
    levels: [
      { damage: 5,  fireRate: 1.5, range: 200, projectiles: 1 },
      { damage: 7,  fireRate: 1.3, range: 220, projectiles: 1 },
      { damage: 9,  fireRate: 1.1, range: 240, projectiles: 1 },
      { damage: 12, fireRate: 1.0, range: 260, projectiles: 2 },
      { damage: 15, fireRate: 0.9, range: 280, projectiles: 2 },
      { damage: 18, fireRate: 0.8, range: 300, projectiles: 2 },
      { damage: 22, fireRate: 0.7, range: 320, projectiles: 3 },
      { damage: 28, fireRate: 0.6, range: 350, projectiles: 3 },
    ],
    evolution: { requires: 'capacitor_pack', result: 'hunter_swarm' },
  },

  orbit_blades: {
    name: 'Orbit Blades',
    type: 'auto',
    description: 'Rotating energy blades',
    maxLevel: 8,
    levels: [
      { damage: 8,  count: 2, radius: 60,  speed: 2.0 },
      { damage: 10, count: 2, radius: 70,  speed: 2.2 },
      { damage: 12, count: 3, radius: 80,  speed: 2.4 },
      { damage: 15, count: 3, radius: 90,  speed: 2.6 },
      { damage: 18, count: 4, radius: 100, speed: 2.8 },
      { damage: 22, count: 4, radius: 110, speed: 3.0 },
      { damage: 26, count: 5, radius: 120, speed: 3.2 },
      { damage: 32, count: 6, radius: 130, speed: 3.5 },
    ],
    evolution: { requires: 'reactor_core', result: 'neon_halo' },
  },

  arc_emitter: {
    name: 'Arc Emitter',
    type: 'auto',
    description: 'Chain lightning between enemies',
    maxLevel: 8,
    levels: [
      { damage: 12, chains: 2, range: 120, cooldown: 3.0 },
      { damage: 15, chains: 2, range: 140, cooldown: 2.7 },
      { damage: 18, chains: 3, range: 160, cooldown: 2.4 },
      { damage: 22, chains: 3, range: 180, cooldown: 2.1 },
      { damage: 26, chains: 4, range: 200, cooldown: 1.8 },
      { damage: 30, chains: 4, range: 220, cooldown: 1.5 },
      { damage: 35, chains: 5, range: 240, cooldown: 1.2 },
      { damage: 42, chains: 6, range: 260, cooldown: 1.0 },
    ],
    evolution: { requires: 'capacitor_pack', result: 'blackout_grid' },
  },
};
