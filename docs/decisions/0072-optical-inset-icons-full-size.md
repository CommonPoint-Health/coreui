# 0072 – Optically inset icons drawn at full size

Date: 2026-11-27 · Status: accepted (maintainer)

## Context

21 line-art specialty icons in the CommonPoint Health CoreUI icon set (`beaker`, `cardiology`, `neurology`,
`oncology`, …) carry `data-optical-inset` (`crowded` or `standard`): their artwork sits in a
top-level group with a centred `translate(t t) scale(s)` (s = 0.82 or 0.90). The scale also thins
their 1.15 stroke to 0.94–1.03 px. Next to the set's usual 2 px outlines they look smaller and
lighter. The SVGs are generated outside this repository and are not edited here (CLAUDE.md §8).

Options compared at 16 and 48 px (2026-11-27): as shipped; full size with the 1.15 px stroke;
full size or inset with a 1.5 px stroke. Heavier strokes clog the detailed glyphs (brain, heart
line) at 16 px; only full size at 1.15 px improves them without new problems.

## Decision

- `tools/build-icon-font.mjs` drops that one transform when an SVG has `data-optical-inset` and a
  top-level group's transform is exactly a centred uniform scale. Nothing else changes: the
  stroke stays at the authored 1.15 px, and the build reports each icon it draws this way.
- Interim only. A redraw in the icon set's source, with geometry simplified for 2 px outlines,
  remains the fix (Phase 2b); once the redrawn icons drop the attribute, this rule does nothing.

## Consequences

- The 21 glyphs fill the same box as their neighbours; they are still lighter (1.15 px against
  2 px). Codepoints and names are unchanged.
- Stories that show these icons get new visual baselines.

## Review

2026-11-27: the maintainer compared the icons before and after in context (header bar, sidebar,
boxed list, next to icons without an inset, light and dark, 16 and 32 px) and accepted the
full-size result as the resolution. The lighter stroke is accepted; a redraw is no longer required.
