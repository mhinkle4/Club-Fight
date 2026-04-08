# Club Fight Godot Backlog

Post-migration backlog for gameplay quality, technical hardening, and release readiness.

## P0 - Stabilization

- Replace temporary in-script balance constants with a dedicated `BalanceResource` (`.tres`) and load at runtime.
- Add deterministic milestone tests (1000 level-up / 2000 heal) via small test harness scene.
- Add enemy/player collision damage handling parity (including dash i-frame edge cases).
- Add cooldown and burst-shot regression checks (double + spread + homing combinations).
- Add state reset guard on all mode transitions (`MENU`, `PAUSED`, `LEVELUP`, `GAMEOVER`).

## P1 - UI/UX Parity Polish

- Replace debug-style HUD text with final styled Godot theme controls.
- Implement heart icons and dash pip visuals (instead of plain labels).
- Implement proper level-up card UI with hover/focus states and keyboard/gamepad navigation.
- Add game over summary details (time survived, buffs taken, enemies defeated).
- Add in-menu settings panel (audio, camera shake, accessibility toggles).

## P1 - Gameplay Polish

- Add chaser-specific visuals (green emissive material + size profile) and spawn VFX.
- Add coin pickup VFX/sound and enemy death feedback VFX/sound.
- Tune spawn pacing against score tiers to match web build feel.
- Add lightweight camera follow smoothing and optional shake on hit/dash.

## P2 - Content Expansion

- Add at least one new enemy archetype (ranged or split-on-death).
- Add additional upgrade families (defensive, economy, utility).
- Add weighted upgrade rarity system and reroll option.
- Add run mutators for replayability.

## P2 - Technical/Release

- Add export presets for Windows in project settings and document output layout.
- Add CI smoke check:
  - headless project boot
  - basic scene load checks.
- Add crash-safe save behavior and save schema versioning.
- Add telemetry stub (optional) for balancing metrics.

## Done in Migration Branch

- Core mode/state machine.
- Player movement + aim + dash charges.
- Projectile pipeline (damage/spread/double/homing).
- Enemy spawning + chaser unlock + score scaling.
- Coin drops and pickups.
- Milestones and level-up flow.
- Basic persistence (best score + volume).

