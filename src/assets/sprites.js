const spriteCache = {};

function createSprite(pixelData, scale = 3) {
  const h = pixelData.length;
  const w = pixelData[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const color = pixelData[y][x];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
  }
  return canvas;
}

const _ = null;
const C = '#00ffff';  // cyan - player
const c = '#008888';  // dark cyan
const W = '#ffffff';  // white
const R = '#ff0040';  // red - enemy1
const r = '#aa0030';  // dark red
const P = '#8000ff';  // purple - enemy2
const p = '#5500aa';  // dark purple
const G = '#00ff80';  // green - enemy3
const g = '#00aa55';  // dark green
const Y = '#ffff00';  // yellow - bullet
const O = '#ff8000';  // orange - powerup
const o = '#aa5500';  // dark orange
const M = '#ff00ff';  // magenta
const H = '#ff0000';  // health red
const S = '#4444ff';  // shield blue
const B = '#0088ff';  // boss blue
const b = '#0044aa';  // dark blue (xp gem)
const L = '#44aaff';  // light blue (xp gem)

// Player ship (8x8) - arrow/ship shape
const PLAYER_DATA = [
  [_, _, _, C, C, _, _, _],
  [_, _, C, C, C, C, _, _],
  [_, C, c, C, C, c, C, _],
  [_, C, C, W, W, C, C, _],
  [C, C, c, C, C, c, C, C],
  [C, _, C, C, C, C, _, C],
  [C, _, _, C, C, _, _, C],
  [_, _, _, c, c, _, _, _],
];

// Charger enemy (8x8) - aggressive arrow shape
const CHARGER_DATA = [
  [_, _, _, r, r, _, _, _],
  [_, _, r, R, R, r, _, _],
  [_, r, R, R, R, R, r, _],
  [r, R, R, W, W, R, R, r],
  [_, R, R, R, R, R, R, _],
  [_, _, R, R, R, R, _, _],
  [_, R, _, R, R, _, R, _],
  [R, _, _, _, _, _, _, R],
];

// Shooter enemy (8x8) - has "guns"
const SHOOTER_DATA = [
  [P, _, _, p, p, _, _, P],
  [P, _, p, P, P, p, _, P],
  [P, p, P, P, P, P, p, P],
  [_, P, P, W, W, P, P, _],
  [_, P, P, P, P, P, P, _],
  [_, _, P, P, P, P, _, _],
  [_, _, p, _, _, p, _, _],
  [_, _, P, _, _, P, _, _],
];

// Splitter enemy (8x8) - organic blob shape
const SPLITTER_DATA = [
  [_, _, G, G, G, G, _, _],
  [_, G, G, g, g, G, G, _],
  [G, G, g, W, W, g, G, G],
  [G, G, G, g, g, G, G, G],
  [G, G, G, G, G, G, G, G],
  [_, G, G, G, G, G, G, _],
  [_, G, _, G, G, _, G, _],
  [_, _, _, G, G, _, _, _],
];

// Splitter small (6x6)
const SPLITTER_SMALL_DATA = [
  [_, G, G, G, G, _],
  [G, g, W, W, g, G],
  [G, G, g, g, G, G],
  [G, G, G, G, G, G],
  [_, G, G, G, G, _],
  [_, _, G, G, _, _],
];

// Player bullet (4x4)
const BULLET_PLAYER_DATA = [
  [_, Y, Y, _],
  [Y, Y, Y, Y],
  [Y, Y, Y, Y],
  [_, Y, Y, _],
];

// Enemy bullet (4x4)
const BULLET_ENEMY_DATA = [
  [_, R, R, _],
  [R, R, R, R],
  [R, R, R, R],
  [_, R, R, _],
];

// Power-up: Health (8x8)
const POWERUP_HEALTH_DATA = [
  [_, _, _, _, _, _, _, _],
  [_, H, H, _, _, H, H, _],
  [H, H, H, H, H, H, H, H],
  [H, H, H, H, H, H, H, H],
  [_, H, H, H, H, H, H, _],
  [_, _, H, H, H, H, _, _],
  [_, _, _, H, H, _, _, _],
  [_, _, _, _, _, _, _, _],
];

// Power-up: Speed (8x8) - lightning bolt
const POWERUP_SPEED_DATA = [
  [_, _, _, C, C, C, _, _],
  [_, _, C, C, C, _, _, _],
  [_, C, C, C, _, _, _, _],
  [C, C, C, C, C, C, _, _],
  [_, _, C, C, C, C, _, _],
  [_, _, _, C, C, _, _, _],
  [_, _, C, C, _, _, _, _],
  [_, C, C, _, _, _, _, _],
];

// Power-up: Rapid fire (8x8)
const POWERUP_RAPID_DATA = [
  [_, Y, _, _, _, _, Y, _],
  [_, Y, _, _, _, _, Y, _],
  [_, Y, _, Y, Y, _, Y, _],
  [_, Y, _, Y, Y, _, Y, _],
  [_, Y, _, Y, Y, _, Y, _],
  [_, _, _, Y, Y, _, _, _],
  [_, _, _, Y, Y, _, _, _],
  [_, _, _, _, _, _, _, _],
];

// Power-up: Shield (8x8)
const POWERUP_SHIELD_DATA = [
  [_, _, S, S, S, S, _, _],
  [_, S, S, S, S, S, S, _],
  [S, S, S, W, W, S, S, S],
  [S, S, S, S, S, S, S, S],
  [S, S, S, S, S, S, S, S],
  [_, S, S, S, S, S, S, _],
  [_, _, S, S, S, S, _, _],
  [_, _, _, S, S, _, _, _],
];

// XP Gem Small (4x4) - blue diamond
const XP_GEM_SMALL_DATA = [
  [_, L, L, _],
  [L, B, B, L],
  [L, B, B, L],
  [_, L, L, _],
];

// XP Gem Medium (6x6) - green diamond
const XP_GEM_MEDIUM_DATA = [
  [_, _, G, G, _, _],
  [_, G, G, G, G, _],
  [G, G, g, g, G, G],
  [G, G, g, g, G, G],
  [_, G, G, G, G, _],
  [_, _, G, G, _, _],
];

// XP Gem Large (8x8) - yellow diamond
const XP_GEM_LARGE_DATA = [
  [_, _, _, Y, Y, _, _, _],
  [_, _, Y, Y, Y, Y, _, _],
  [_, Y, Y, Y, Y, Y, Y, _],
  [Y, Y, Y, W, W, Y, Y, Y],
  [Y, Y, Y, W, W, Y, Y, Y],
  [_, Y, Y, Y, Y, Y, Y, _],
  [_, _, Y, Y, Y, Y, _, _],
  [_, _, _, Y, Y, _, _, _],
];

// Sentry Drone (6x6) - cyan triangle
const SENTRY_DRONE_DATA = [
  [_, _, C, C, _, _],
  [_, C, C, C, C, _],
  [_, C, W, W, C, _],
  [C, C, C, C, C, C],
  [_, c, C, C, c, _],
  [_, _, c, c, _, _],
];

// Orbit Blade (4x8) - white/cyan elongated blade
const ORBIT_BLADE_DATA = [
  [_, W, W, _],
  [W, C, C, W],
  [W, C, C, W],
  [W, W, W, W],
  [W, C, C, W],
  [W, C, C, W],
  [_, W, W, _],
  [_, _, _, _],
];

// Boss (16x16)
const BOSS_DATA = [
  [_, _, _, _, _, R, R, R, R, R, R, _, _, _, _, _],
  [_, _, _, R, R, R, r, r, r, r, R, R, R, _, _, _],
  [_, _, R, R, r, R, R, R, R, R, R, r, R, R, _, _],
  [_, R, R, R, R, R, R, R, R, R, R, R, R, R, R, _],
  [_, R, R, W, W, R, R, R, R, R, R, W, W, R, R, _],
  [R, R, R, W, W, R, R, r, r, R, R, W, W, R, R, R],
  [R, R, R, R, R, R, r, R, R, r, R, R, R, R, R, R],
  [R, R, R, R, R, R, R, R, R, R, R, R, R, R, R, R],
  [R, r, R, R, R, R, R, R, R, R, R, R, R, R, r, R],
  [R, _, R, R, R, R, R, R, R, R, R, R, R, R, _, R],
  [R, _, _, R, R, R, R, R, R, R, R, R, R, _, _, R],
  [_, _, _, R, R, _, R, R, R, R, _, R, R, _, _, _],
  [_, _, _, R, _, _, _, R, R, _, _, _, R, _, _, _],
  [_, _, R, R, _, _, _, _, _, _, _, _, R, R, _, _],
  [_, _, R, _, _, _, _, _, _, _, _, _, _, R, _, _],
  [_, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _],
];

export function getSprite(name) {
  if (spriteCache[name]) return spriteCache[name];

  let data;
  let scale = 3;

  switch (name) {
    case 'player': data = PLAYER_DATA; break;
    case 'charger': data = CHARGER_DATA; break;
    case 'shooter': data = SHOOTER_DATA; break;
    case 'splitter': data = SPLITTER_DATA; break;
    case 'splitter_small': data = SPLITTER_SMALL_DATA; scale = 2; break;
    case 'bullet_player': data = BULLET_PLAYER_DATA; scale = 1; break;
    case 'bullet_enemy': data = BULLET_ENEMY_DATA; scale = 1; break;
    case 'powerup_health': data = POWERUP_HEALTH_DATA; scale = 2; break;
    case 'powerup_speed_boost': data = POWERUP_SPEED_DATA; scale = 2; break;
    case 'powerup_rapid_fire': data = POWERUP_RAPID_DATA; scale = 2; break;
    case 'powerup_shield': data = POWERUP_SHIELD_DATA; scale = 2; break;
    case 'boss': data = BOSS_DATA; scale = 3; break;
    case 'xp_gem_small': data = XP_GEM_SMALL_DATA; scale = 1; break;
    case 'xp_gem_medium': data = XP_GEM_MEDIUM_DATA; scale = 1; break;
    case 'xp_gem_large': data = XP_GEM_LARGE_DATA; scale = 1; break;
    case 'sentry_drone': data = SENTRY_DRONE_DATA; scale = 1; break;
    case 'orbit_blade': data = ORBIT_BLADE_DATA; scale = 1; break;
    default:
      // Fallback: colored rectangle
      const fallback = document.createElement('canvas');
      fallback.width = 16;
      fallback.height = 16;
      const fctx = fallback.getContext('2d');
      fctx.fillStyle = '#ff00ff';
      fctx.fillRect(0, 0, 16, 16);
      spriteCache[name] = fallback;
      return fallback;
  }

  const sprite = createSprite(data, scale);
  spriteCache[name] = sprite;
  return sprite;
}

// Preload all sprites
export function preloadSprites() {
  const names = [
    'player', 'charger', 'shooter', 'splitter', 'splitter_small',
    'bullet_player', 'bullet_enemy',
    'powerup_health', 'powerup_speed_boost', 'powerup_rapid_fire', 'powerup_shield',
    'boss',
    'xp_gem_small', 'xp_gem_medium', 'xp_gem_large',
    'sentry_drone', 'orbit_blade',
  ];
  for (const name of names) {
    getSprite(name);
  }
}
