# Neon Bunker 1989 - QA Report

**Date:** 2026-03-31
**Build Status:** PASS (Vite v8.0.3, 25 modules, 0 errors)
**Dev Server:** PASS (starts in ~160ms)

---

## Issues Found & Fixed

### CRITICAL

#### 1. Wave never clears due to waveEnemiesRemaining double-counting
- **File:** `src/systems/wave-manager.js`
- **Description:** In `_startNextWave()`, `game.waveEnemiesRemaining` was explicitly set to `totalWaveEnemies` (e.g., 5). Then, each call to `game.spawnEnemy()` in `_updateSpawning()` incremented `waveEnemiesRemaining` again (via `game.js:405`). This caused the count to be double (e.g., 10 instead of 5). Since `onEnemyKilled()` only decrements by 1 per kill, the count would never reach 0, and the wave would never transition to CLEARED state. The game would be stuck on Wave 1 forever.
- **Fix:** Changed `game.waveEnemiesRemaining = this.totalWaveEnemies` to `game.waveEnemiesRemaining = 0`, allowing `spawnEnemy()` to be the sole source of increments. Also removed the redundant `game.waveEnemiesRemaining = 1` in `_spawnBoss()` for consistency.

### HIGH

#### 2. Survival guardrail never triggers (waveTimeElapsed accumulation)
- **File:** `src/engine/game.js`
- **Description:** `game.waveTimeElapsed` was accumulated across the entire game session without per-wave resets. `balanceAgent.onPlayerDeath(this.waveTimeElapsed, ...)` uses this value to detect "early deaths" (death within 5 seconds of a wave start). Since the value continuously grows, the check `waveTimeElapsed < 5` would only trigger at the very start of a game, rendering the survival guardrail (difficulty reset after consecutive early deaths) non-functional.
- **Fix:** Changed to pass `this.waveManager.waveTimeElapsed` which is properly reset to 0 at each wave start.

#### 3. Boss renders with wrong sprite (charger sprite instead of boss sprite)
- **File:** `src/entities/enemy.js`, `src/systems/wave-manager.js`
- **Description:** The boss enemy is spawned as type `'charger'` with stat overrides, but `Enemy` constructor always loaded the sprite matching the type name (`getSprite('charger')`). A dedicated 16x16 boss sprite existed in `sprites.js` but was never used. The boss rendered as a tiny 24x24 charger sprite despite having a 42x42 hitbox.
- **Fix:** Added `config.sprite` override support to `Enemy` constructor (`getSprite(config.sprite || type)`). Boss spawn now passes `sprite: 'boss'` in config.

### MEDIUM

#### 4. Boss wave announcement called twice
- **File:** `src/systems/wave-manager.js`
- **Description:** `game.ui.announceWave()` was called once in `_startNextWave()` (for all waves) and again in `_spawnBoss()` (for boss waves only), causing a redundant announcement on boss waves.
- **Fix:** Removed the duplicate `announceWave()` call from `_spawnBoss()`.

#### 5. getWaveState() returned accumulated time instead of per-wave time
- **File:** `src/engine/game.js`
- **Description:** `getWaveState().timeElapsed` returned `this.waveTimeElapsed` which accumulated across the entire game session, not per-wave.
- **Fix:** Changed to return `this.waveManager.waveTimeElapsed`.

### LOW

#### 6. Duplicate CSS loading
- **File:** `src/main.js`
- **Description:** `style.css` was imported both via `<link>` tag in `index.html` and via JS import in `main.js`, causing the stylesheet to be loaded/processed twice.
- **Fix:** Removed the `import './style.css'` from `main.js` since `index.html` already includes the `<link>` tag.

#### 7. Dead code: `shouldDropPowerUp()` function
- **File:** `src/entities/powerup.js`
- **Description:** The exported `shouldDropPowerUp()` function is never imported or called anywhere. Drop logic is handled by `balanceAgent.shouldDrop()`.
- **Status:** Not fixed (dead code, zero impact). Can be removed in a cleanup pass.

---

## Verification Summary

### Build
- `npm install`: PASS
- `npm run dev`: PASS (Vite dev server starts cleanly)
- `npx vite build`: PASS (25 modules, 0 warnings, 0 errors)

### Import/Export Chain
- All 21 source files verified
- No missing imports, no broken module references
- No circular dependencies detected

### Cross-Boundary Interface Verification
- `game.spawnEnemy(type, x, y, config)` -- signature matches across all callers
- `game.getPlayerState()` -- return shape matches all consumers
- `game.getActiveEnemies()` -- return type matches all consumers
- `difficultyAgent` method signatures match all call sites
- `balanceAgent` method signatures match all call sites
- `encounterDirector` method signatures match all call sites
- `waveManager.getState()` return shape matches debug overlay expectations
- `ui.announceWave()`, `ui.renderHUD()`, `ui.renderMenu()`, etc. all match

### Game Logic
- Collision detection (AABB): correct implementation
- Score system with kill streak multiplier: correct
- Power-up application and duration timers: correct
- Invincibility frames after damage: correct
- Shield absorb mechanic: correct
- Splitter enemy child spawning and tracking: correct
- Game over and restart flow: correct

### AI Parameter Validation
- Difficulty range: 0.1 to 0.95 -- valid, clamped correctly
- Performance score: 0.0 to 1.0 -- weighted sum of normalized metrics
- Drop chance: 0.05 to 0.40 -- clamped correctly with health/difficulty bonuses
- Max enemies on screen: 20 -- enforced via `canSpawnMore()` guardrail
- Enemy stat scaling: interpolated between at0/at05/at1 tables -- smooth curves
- Difficulty tick interval: 2000ms -- reasonable for DDA
- All config values centralized in `ai-config.js`

### Unresolved Issues
None. All discovered bugs have been fixed.

---

## Files Modified
1. `src/engine/game.js` -- Fixed waveTimeElapsed usage (Issues #2, #5)
2. `src/systems/wave-manager.js` -- Fixed double-counting, duplicate announcement, boss sprite (Issues #1, #3, #4)
3. `src/entities/enemy.js` -- Added sprite config override (Issue #3)
4. `src/main.js` -- Removed duplicate CSS import (Issue #6)
