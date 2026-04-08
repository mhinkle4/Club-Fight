# Club Fight Migration Plan (React/Three.js -> Godot)

This document proposes a phased migration from the current web stack (Vite + React + Three.js) to Godot, while preserving gameplay behavior and allowing frequent playable checkpoints.

## Goals

- Preserve current gameplay feel and progression systems.
- Avoid a risky "big bang" rewrite.
- Keep the game playable at the end of each phase.
- Use Godot MCP tools to speed scene/script setup and reduce manual editor work.

## Current Feature Baseline to Preserve

- Top-down arena movement and dash charges.
- Arrow-key aiming, space-to-shoot.
- Projectiles, enemy collisions, coin drops.
- Normal enemies + chasers.
- Score-based difficulty scaling.
- Milestone events:
  - Buff choice every 1000 points.
  - Full heal every 2000 points.
- Upgrade variants:
  - Homing bullets, spread shot, burst double shot, damage, health upgrades.
- HUD and game state flow:
  - Menu, playing, paused, level-up, game-over.

---

## Phase 0 - Project Bootstrap and Structure

**Outcome:** Godot project boots and mirrors code architecture.

Tasks:
- Create Godot 4 project folder (`godot/` or `ClubFightGodot/`).
- Define folder structure:
  - `scenes/`
  - `scripts/`
  - `resources/`
  - `ui/`
  - `autoload/`
- Set project input actions:
  - `move_up/down/left/right` (WASD)
  - `aim_up/down/left/right` (arrows)
  - `shoot`
  - `dash`
  - `pause`
- Add base scene:
  - `Main.tscn`
  - camera + world root + UI root.

MCP usage:
- `create_scene`, `add_node`, `save_scene`, `get_project_info`.

Acceptance:
- Project runs in editor.
- Input actions registered and script-accessible.

---

## Phase 1 - Core Data Model and State Machine

**Outcome:** Gameplay state is represented in Godot scripts with clear mode transitions.

Tasks:
- Implement `GameState.gd` (or autoload singleton):
  - score, time, hearts/max_hearts, dash charges, buffs, milestones.
- Implement mode enum/state machine:
  - `MENU`, `PLAYING`, `PAUSED`, `LEVELUP`, `GAMEOVER`.
- Build deterministic update loop surface:
  - `tick(delta)` for core simulation.

Suggested scripts:
- `scripts/core/game_state.gd`
- `scripts/core/mode_controller.gd`
- `autoload/game_services.gd`

Acceptance:
- Can switch between all modes with debug keys.
- State values visible in debug output.

---

## Phase 2 - Player Controller and Movement Systems

**Outcome:** Player movement/dash behavior matches current game.

Tasks:
- Implement player node (`CharacterBody3D` recommended).
- WASD movement only.
- Arrow-key aim vector independent from movement.
- Dash:
  - charge-based (max 3),
  - consume 1 on use,
  - regen 1 every 3s if missing,
  - dash invulnerability window.
- Add anti-stuck-input safeguards on focus loss (Godot equivalent of key reset).

Acceptance:
- Movement and dash feel close to current implementation.
- No "stuck moving forever" edge cases after pause/focus changes.

---

## Phase 3 - Combat: Shooting, Projectiles, Hit Resolution

**Outcome:** Projectile pipeline complete with upgrades.

Tasks:
- Projectile scene (`Projectile.tscn`) and script.
- Shooting rules:
  - base single shot,
  - burst double shot (quick succession),
  - spread shot,
  - homing behavior,
  - damage stat support.
- Projectile lifetime, movement, collision layers/masks.
- Hit handling for enemy HP and destruction events.

Acceptance:
- All shooting upgrade permutations behave correctly.
- Chasers requiring 2 hits remain intact unless modified by damage upgrades.

---

## Phase 4 - Enemy Systems and Difficulty Scaling

**Outcome:** Enemy spawning/chasing and difficulty progression are live.

Tasks:
- Enemy scenes:
  - `EnemyNormal.tscn` (red cube),
  - `EnemyChaser.tscn` (green cube, larger, slower).
- Spawner system:
  - score-driven tier increase every 500 points.
- Chaser unlock threshold at 1000 score.
- Movement AI:
  - normal direct velocity behavior,
  - chaser re-aim behavior.

Acceptance:
- Spawn rates and speed progression follow score tiers.
- Chasers appear only after unlock threshold and behave distinctly.

---

## Phase 5 - Economy, Loot, and Milestones

**Outcome:** Coin drops and milestone logic fully mirrored.

Tasks:
- Coin drop on enemy death (current 75% chance).
- Coin pickup for score reward.
- Milestone triggers:
  - every 1000 points -> enter level-up choice mode,
  - every 2000 points -> full heal to max hearts.
- Ensure milestone trigger does not break movement/dash state.

Acceptance:
- Milestones trigger once per threshold crossing.
- Heal/buff systems persist correctly across runs.

---

## Phase 6 - UI/HUD and Menus

**Outcome:** Full UI parity with current build.

Tasks:
- Menu scene.
- HUD:
  - top-center timer,
  - score/best score,
  - dynamic hearts up to max,
  - dash charge indicators,
  - hints text.
- Pause overlay and level-up selection overlay.
- Game-over screen and restart flow.

Acceptance:
- All current flows are usable without fallback debug controls.

---

## Phase 7 - Persistence, Polish, and Tuning

**Outcome:** Production-ready parity pass.

Tasks:
- Save/load best score and settings in Godot (`ConfigFile` or save resource).
- Tune movement, dash timings, spawn rates, projectile speed/turning.
- Add audio hooks (optional parity to web SFX).
- Add VFX polish and camera tweaks.
- Remove temporary debug UI/scripts.

Acceptance:
- Playtest parity against current web version.
- No critical regressions in input, progression, or milestone flow.

---

## Phase 8 - Cutover and Decommission

**Outcome:** Godot version becomes primary.

Tasks:
- Freeze web version on a stable branch/tag.
- Update README to Godot-first workflow.
- Add export presets (Windows first).
- Define post-migration backlog (controller support, content expansion, etc.).

Acceptance:
- Team can build/run/export only from Godot path.

### Phase 8 Execution Notes (Completed)

- Web version frozen on migration branch baseline for reference parity.
- README updated to Godot-first workflow and controls.
- Windows export flow documented in README.
- Repository now treats `godot/` as implementation source of truth.
- Legacy web source is retained only for comparison/regression checks.

## Phase 9 - Post-Cutover Hardening

**Outcome:** Godot branch is maintainable for long-term development.

Tasks:
- Add explicit post-migration backlog with priorities.
- Add repo hygiene rules for Godot-generated/export artifacts.
- Define stabilization focus (tests, balance data, mode transition guards).

Acceptance:
- Team has a clear next-step backlog and clean repository defaults for Godot workflows.

### Phase 9 Execution Notes (Completed)

- Added `BACKLOG.md` with prioritized stabilization, polish, and release tasks.
- Updated `.gitignore` for Godot cache/export outputs (`godot/.godot`, build artifacts).
- Kept migration scope focused on production handoff and next-cycle planning.

---

## Recommended Branch Strategy

- `migration/godot` (main migration branch)
- Phase branches:
  - `migration/godot-phase-0`
  - `migration/godot-phase-1`
  - ...
- Merge phase branches only after passing acceptance criteria.

---

## Risk Register (and Mitigations)

- **Input feel mismatch:** tune acceleration/deceleration and camera early (Phase 2).
- **Physics/collision drift:** isolate combat collision tests in small scenes (Phase 3).
- **Milestone race conditions:** gate thresholds with explicit "last claimed tier" state (Phase 5).
- **Scope creep during migration:** freeze feature additions until Phase 6 parity.

---

## Proposed Immediate Next Steps

1. Approve this plan (or adjust phase boundaries).
2. Execute Phase 0 in `migration/godot`.
3. Build a minimal playable vertical slice by end of Phase 2:
   - move, dash, shoot in an empty arena.
4. Review feel before adding full enemy/loot complexity.

