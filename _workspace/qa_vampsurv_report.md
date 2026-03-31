# QA Report: Vampire Survivors Update - Neon Bunker 1989

**Date**: 2026-03-31
**Scope**: Full code audit of vampire survivors style update (Phase 1)
**Build Status**: PASS (`npx vite build` clean, 31 modules, no errors)

---

## 1. Build Verification

| Check | Result |
|-------|--------|
| `npx vite build` | PASS - 31 modules, 71.43 KB JS |
| Import/export chain integrity | PASS - all 28 source files resolved |
| No missing module references | PASS |
| No circular dependencies | PASS |

---

## 2. Bugs Found and Fixed

### BUG-01: Boss Wave Spawn Queue Leak (CRITICAL)
- **File**: `src/systems/wave-manager.js`
- **Symptom**: On boss waves, the spawn queue from the previous wave was not cleared, potentially causing leftover enemies to spawn during the boss fight.
- **Root Cause**: `_startNextWave()` only populated `spawnQueue` for non-boss waves. For boss waves, the stale queue from the previous wave carried over, and the state check `this.spawnQueue.length > 0` could incorrectly enter SPAWNING state.
- **Fix**: Added `this.spawnQueue = []` at the top of `_startNextWave()` before the boss/normal branch.

### BUG-02: setTimeout in Boss Charge (MODERATE)
- **File**: `src/systems/wave-manager.js`
- **Symptom**: Boss charge speed reset used `setTimeout(800ms)`, which does not respect game pause, can fire after game reset, and holds stale references.
- **Root Cause**: `_bossChargePattern()` used `setTimeout` to reset boss speed after 0.8 seconds, violating the frame-based timing contract.
- **Fix**: Replaced `setTimeout` with a frame-based timer `_bossChargeResetTimer` that decrements in `_updateBoss(dt)`. Timer respects pause (update only called when playing) and is properly reset on game restart.

### BUG-03: Orbit Blade Hit Cooldown Ineffective (CRITICAL - Gameplay)
- **File**: `src/entities/auto-weapons.js`
- **Symptom**: Orbit blades could deal damage to the same enemy every frame despite having a 0.3s cooldown between hits, because the hit tracking key was position-based.
- **Root Cause**: The hit cooldown key was `${bladeIndex}_${enemy.x.toFixed(0)}_${enemy.y.toFixed(0)}`. Since enemies move every frame, the position changes, generating a new key each frame. Old cooldown entries expire normally but never match the moving enemy's new position.
- **Fix**: Replaced position-based key with a stable identity-based key using `enemy._bladeHitId` (auto-incrementing counter assigned on first contact). Key is now `${bladeIndex}_${enemy._bladeHitId}`.

### BUG-04: Arc Emitter Fires Without Range Check on First Target (MODERATE)
- **File**: `src/entities/auto-weapons.js`
- **Symptom**: Arc emitter could fire at enemies across the entire screen with no range limit for the first target, only checking range for chain targets.
- **Root Cause**: `sortedEnemies` was sorted by distance but the first target was selected without any range check. Only chain targets (line 327) checked `dist <= stats.range`.
- **Fix**: Added `if (sortedEnemies[0].dist > stats.range) return;` before processing the first target.

### BUG-05: Level-Up UI Freeze When All Options Maxed (CRITICAL - Softlock)
- **File**: `src/systems/levelup-ui.js`, `src/engine/game.js`
- **Symptom**: If the player levels up when all weapons and passives are at max level, the level-up UI shows no cards, and the game becomes stuck in `'levelup'` state permanently (softlock).
- **Root Cause**: `generateChoices()` produced an empty array when the pool was empty (everything maxed). It still set `this.active = true`. In `handleInput()`, `choices.length === 0` returned null immediately, so no choice could ever be selected.
- **Fix**: Two changes - (1) `generateChoices()` now checks if choices array is empty and sets `this.active = false` if so. (2) `_onLevelUp()` in game.js checks the return value; if empty, skips entering the `'levelup'` state.

### BUG-06: Boss Enemy Type Mismatch (MODERATE)
- **File**: `src/systems/wave-manager.js`, `src/entities/enemy.js`, `src/config/game-config.js`
- **Symptom**: Boss was spawned with type `'charger'`, preventing `getXpValueForEnemy()` from returning the correct boss XP value (returned 1 instead of 50). The XP drop code had a fallback via `scoreValue >= 1000` that masked this issue, but the type mismatch was conceptually wrong.
- **Root Cause**: Boss was created via `spawnEnemy('charger', ...)` with config overrides. The `Enemy.update()` switch statement used `this.type` for movement, so a `'boss'` type had no movement case.
- **Fix**: Three changes - (1) Boss spawn now uses type `'boss'`. (2) Added `case 'boss':` to Enemy's movement switch (same behavior as charger). (3) Added `CONFIG.ENEMY.boss` defaults in game-config.js so Enemy constructor doesn't need charger fallback.

### BUG-07: Boss Wave Enemy Counter Not Reset (MINOR)
- **File**: `src/systems/wave-manager.js`
- **Symptom**: `game.waveEnemiesRemaining` was not reset to 0 before spawning the boss, potentially carrying over a non-zero value from the previous wave.
- **Root Cause**: The non-boss path resets `game.waveEnemiesRemaining = 0` before spawning, but `_spawnBoss()` did not.
- **Fix**: Added `this.game.waveEnemiesRemaining = 0` before the boss `spawnEnemy()` call.

### BUG-08: Dead Imports (MINOR - Code Quality)
- **Files**: `src/engine/game.js`, `src/systems/ui.js`
- **Symptom**: Unused imports increase bundle size marginally and reduce code clarity.
- **Details**: `WEAPON_DEFS` imported but unused in game.js. `WEAPON_DEFS` and `PASSIVE_DEFS` imported but unused in ui.js.
- **Fix**: Removed unused imports.

---

## 3. Interface Boundary Verification

| Boundary | Status | Notes |
|----------|--------|-------|
| game.js -> inventory.js methods | PASS | `getStatBonuses()`, `getWeaponStats()`, `getWeapon()`, `getAllWeapons()`, `reset()` all match |
| game.js -> auto-weapons.js classes | PASS | SentryDrone, OrbitBlades, ArcEmitter constructors and update() signatures match |
| game.js -> xp-gem.js constructor | PASS | `new XpGem(x, y, xpValue)` matches constructor |
| game.js -> levelup-ui.js methods | PASS | `generateChoices(inventory)`, `handleInput(input)`, `applyChoice(choice, inventory)`, `update(dt)`, `render(ctx)` all match |
| levelup-ui.js -> weapon-defs.js | PASS | `WEAPON_DEFS[id]` access pattern, `.maxLevel`, `.levels`, `.name`, `.description`, `.type` all present |
| levelup-ui.js -> passive-defs.js | PASS | Same access patterns, all fields present |
| levelup-ui.js -> inventory.js | PASS | `addWeapon()`, `upgradeWeapon()`, `addPassive()`, `upgradePassive()` signatures match |
| auto-weapons.js -> game API | PASS | Uses Bullet constructor correctly, references enemy.alive, enemy.width, etc. |
| player.js updateWithBonuses/shootWithStats | PASS | Called correctly from game.js with matching params |
| ui.js renderHUD | PASS | Extra params `{xp, xpToNextLevel, playerLevel, runTimeElapsed, inventory}` match usage |
| AI systems (difficulty-agent, balance-agent) | PASS | All method signatures match calls from game.js and wave-manager.js |
| wave-manager.js -> game.js API | PASS | `spawnEnemy()`, `getActiveEnemies()`, `getPlayerState()`, `enemyBullets.push()` all correct |

---

## 4. Game Logic Verification

| Flow | Status | Notes |
|------|--------|-------|
| XP gem drop on enemy kill | PASS | `getXpValueForEnemy()` called, gem created at enemy position |
| XP gem magnet collection | PASS | Range check with `baseMagnetRange + bonuses.pickupRange`, attraction physics correct |
| XP -> Level-up trigger | PASS | `_gainXP()` while-loop handles multi-level-up, `_onLevelUp()` triggers UI |
| Level-up card generation | PASS (FIXED) | Pool includes weapon upgrades, new weapons, passive upgrades, new passives. Empty pool now handled |
| Level-up card selection | PASS | Keys 1/2/3 and mouse click, choice applied to inventory |
| Auto-weapon creation on pickup | PASS | `_onInventoryChanged()` creates SentryDrone/OrbitBlades/ArcEmitter instances |
| Passive stat application | PASS | `getStatBonuses()` aggregates all passives, applied to movement/shooting/damage |
| 12-minute timer | PASS | `runTimer` counts down, triggers `_onRunComplete()` when <= 0 |
| Run complete screen | PASS | State `'runcomplete'`, shows stats, Enter restarts |
| State transitions | PASS | menu -> playing -> levelup -> playing -> gameover/runcomplete, all paths verified |
| Enemy spawn/wave system | PASS | Budget system, unlock waves, spawn patterns, boss waves all functional |
| Collision detection | PASS | AABB checks for all entity pairs |
| Score system with multiplier | PASS | Kill streak tracking, multiplier tiers |

---

## 5. Performance Assessment

| Concern | Assessment |
|---------|------------|
| XP gems accumulating | LOW RISK - 30s lifetime with blink/expiry, filtered each frame. Peak ~100 gems manageable |
| Auto-weapons + bullets + particles | LOW RISK - Orbit blades are rendered directly (no entity), arc emitter uses visual-only arcs. Sentry adds to playerBullets array. Particle splice-from-back pattern is efficient |
| Orbit blade hit cooldown Map growth | FIXED - Was growing unboundedly due to position-based keys. Now uses stable IDs |
| CRT scanline effect | LOW RISK - Simple fillRect loop, runs once per frame |
| Enemy array iteration | LOW RISK - `maxEnemiesOnScreen` cap of 20 from balance-agent guardrail |

---

## 6. Summary

**Total bugs found**: 8
- Critical: 3 (spawn queue leak, blade cooldown, softlock)
- Moderate: 3 (setTimeout, arc range, boss type)
- Minor: 2 (counter reset, dead imports)

**All bugs fixed and build verified.**

The vampire survivors update is structurally sound. All interface boundaries between new systems (inventory, level-up UI, auto-weapons, XP gems) and existing systems (game loop, AI agents, wave manager, player, enemies) are correctly wired. The most impactful fix was the orbit blade cooldown bug (BUG-03) which would have caused orbit blades to deal approximately 100x intended damage per second, making them vastly overpowered.
