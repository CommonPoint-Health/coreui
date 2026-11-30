# 0069 – Density as a scale: regular, compact, dense

Date: 2026-11-27 · Status: proposed (amends the density row of CLAUDE.md §2)

## Context

Density had two values, regular (libadwaita) and compact (Terra). Users asked for a spectrum
between them, and the old compact is tight enough that a middle step is worth naming. With
OpenDyslexic the old compact squeezed the font's tall glyphs against row and control edges.

## Decision

- Density is a level from 0 to 100. Named stops: **regular** 0 (libadwaita's sizes),
  **compact** 50 (new), **dense** 100 (the old compact values, renamed).
- `_density.scss` interpolates every `--cpui-*` size between its regular and dense value from
  `--cpui-density-level` (0–1), rounded to whole pixels with CSS `round()`. The column view's cell
  padding becomes a density property (`--cpui-table-cell-padding-block`) instead of a compact-only rule.
- `DensityService.level` (0–100) is the state; `density` is the nearest named stop.
  `setDensity()` takes a stop name or a number. The service sets `--cpui-density-level` inline and
  `data-cpui-density` (nearest stop) on `<html>`. Stops are saved by name, other levels as numbers;
  a saved `compact` from before now restores the new halfway compact.
- A region uses `data-cpui-density="regular|compact|dense"`. The `compact` Sass mixin is renamed
  `dense` and matches where the nearest stop is dense.
- With OpenDyslexic (`data-cpui-font='opendyslexic'`) the level counts for half
  (`$opendyslexic-factor`), so dense with OpenDyslexic looks like compact with Adwaita Sans.
- Where the primary pointer is coarse (`@media (pointer: coarse)`: tablets, phones) the level
  also counts for half (`$coarse-pointer-factor`, added in Phase 2a C3), so dense keeps finger-sized
  targets: a dense boxed-list row is 44px on touch instead of 38px, a table row 32px instead of 28px.
  The two factors multiply.
- `CpuiAppearanceSettings` shows a scale (marks Regular, Compact, Dense; step 5) instead of a
  combo row; the layout follows while dragging and the level is saved on release.
  `aria-valuetext` names the nearest stop and the level.
- Horizontal scale marks at either end now line their label up with the scale's edge instead of
  centring it past the edge (not GTK; the indicator stays at the thumb's centre).
- Storybook's density toolbar offers all three stops; the e2e mode `compact` becomes `dense`.

## Consequences

- `Density` gains `'dense'`; `density` is a computed signal (set it through `setDensity` or `level`).
- The settings harness has `getDensity()` (number), `getDensityText()` and `setDensity(level)`
  instead of `selectDensity(label)`.
- Visual baselines named `compact` are renamed `dense` and need regenerating.
