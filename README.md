# Club Fight (Godot Primary)

Club Fight is now migrated to Godot as the primary runtime.

## Project layout

- `godot/` - active game project (primary)
- `src/` - legacy web implementation (reference only)

## Run (Godot)

### Option A: Open in Godot Editor

1. Open Godot 4.5+.
2. Import/open project at:
   - `godot/project.godot`
3. Press Play.

### Option B: Run from terminal (headless smoke test)

Use your local Godot executable with:

`"<path-to-godot-exe>" --path "<repo>/godot" --headless --quit`

## Controls

- `WASD` move
- `Arrow keys` aim
- `Space` shoot / menu select
- `Shift` dash
- `Esc` pause/menu back

## Export (Windows)

1. In Godot Editor: `Project -> Export...`
2. Add `Windows Desktop` preset.
3. Set output executable path (for example `build/windows/ClubFight.exe`).
4. Export project.

## Legacy web version

The old web build remains in this repo for reference, but is no longer the primary target.

- Keep using it only for parity checks/regression comparison.
- New feature work should be added in `godot/`.
