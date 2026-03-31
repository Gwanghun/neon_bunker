export const CONFIG = {
  // Canvas
  WIDTH: 800,
  HEIGHT: 600,
  BG_COLOR: '#0a0a2e',
  FPS_TARGET: 60,
  DT_CAP: 0.05,

  // Player
  PLAYER: {
    SPEED: 200,
    FIRE_RATE: 0.15,
    BULLET_SPEED: 500,
    MAX_HEALTH: 5,
    HITBOX: 16,
    INVINCIBLE_TIME: 1.5,
    COLOR: '#00ffff',
  },

  // Enemies
  ENEMY: {
    charger: {
      speed: 120,
      health: 1,
      score: 100,
      color: '#ff0040',
      hitbox: 14,
    },
    shooter: {
      speed: 60,
      health: 2,
      score: 200,
      fireRate: 2.0,
      color: '#8000ff',
      hitbox: 14,
      bulletSpeed: 250,
      preferredDistance: 200,
    },
    splitter: {
      speed: 80,
      health: 3,
      score: 300,
      color: '#00ff80',
      hitbox: 16,
    },
    splitter_small: {
      speed: 100,
      health: 1,
      score: 50,
      color: '#00ff80',
      hitbox: 10,
    },
    boss: {
      speed: 72,
      health: 25,
      score: 5000,
      color: '#ff0040',
      hitbox: 42,
    },
  },

  // Bullets
  BULLET: {
    PLAYER_COLOR: '#ffff00',
    ENEMY_COLOR: '#ff0040',
    SIZE: 4,
    ENEMY_SIZE: 4,
  },

  // Power-ups
  POWERUP: {
    health: { color: '#ff0000', duration: 0 },
    speed_boost: { color: '#00ffff', duration: 5, multiplier: 1.5 },
    rapid_fire: { color: '#ffff00', duration: 5, multiplier: 2 },
    shield: { color: '#ff8000', duration: 10 },
    DROP_CHANCE: 0.15,
    SIZE: 12,
  },

  // Particles
  PARTICLE: {
    DEATH_COUNT_MIN: 8,
    DEATH_COUNT_MAX: 12,
    DEATH_LIFETIME_MIN: 0.3,
    DEATH_LIFETIME_MAX: 0.8,
    HIT_COUNT_MIN: 4,
    HIT_COUNT_MAX: 6,
    POWERUP_COUNT: 6,
    COLOR: '#ff00ff',
  },

  // UI
  UI: {
    COLOR: '#ffffff',
    FONT: '"Press Start 2P", monospace',
  },

  // Colors
  PALETTE: {
    bg: '#0a0a2e',
    player: '#00ffff',
    bullet: '#ffff00',
    enemy1: '#ff0040',
    enemy2: '#8000ff',
    enemy3: '#00ff80',
    powerup: '#ff8000',
    ui: '#ffffff',
    particle: '#ff00ff',
  },
};
