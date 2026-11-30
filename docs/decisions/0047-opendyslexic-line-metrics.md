# 0047 – OpenDyslexic line metrics

Date: 2026-11-23 · Status: accepted (maintainer)

## Context

With OpenDyslexic selected (`data-cpui-font='opendyslexic'`), every control and row grew
by half in height. The cause is the font's vertical metrics, not its glyphs:

| | Adwaita Sans | OpenDyslexic |
|---|---|---|
| units per em | 2048 | 1000 |
| ascent / descent (hhea = OS/2 typo) | 1984 / 494 (0.97 / 0.24 em) | 1300 / 520 (1.30 / 0.52 em) |
| `line-height: normal` | 1.21 em | 1.82 em |
| x-height | 0.55 em | 0.56 em |

Measured in the demo at the same size: text 1.81× wider, lines 1.5× taller, x-height 1.08×.
Because the x-heights match, shrinking the font (`size-adjust`) would cost legibility
without fixing the height; the height comes from the tall line box.

CLAUDE.md §8a says the OpenDyslexic mode does not change letter, word or line spacing on
its own. This decision is a deliberate exception for the line box.

## Decision

The OpenDyslexic `@font-face` rules get line-metric overrides
(`$font-metric-overrides` in `styles/_typography.scss`, app-overridable):

- `ascent-override: 100%`, `descent-override: 30%`, `line-gap-override: 0%`.
- A `normal` line becomes 1.30 em: about Adwaita Sans's 1.21 em times the fonts' x-height
  ratio (1.08×).
- No `size-adjust`, and no explicit `line-height` on the root: Adwaita Sans keeps its own
  metrics and components keep `line-height: normal` where libadwaita does.

Letter and word spacing and glyph widths are unchanged; OpenDyslexic stays wider, and
components must still fit it (§8a).

## Consequences

- The font files are not modified: the overrides are `@font-face` descriptors, so the
  WOFF2 files stay byte-identical to the source tables (decision 0003, OFL Reserved Font
  Name) and the build check is unaffected.
- Ascenders and descenders can extend past the line box (ascent 1.30 → 1.00 em). Text in
  containers that clip (`overflow: hidden`, `text-overflow: ellipsis`) must be checked in
  the OpenDyslexic visual baselines; raise `ascent` / `descent` if a glyph is cut.
- The WCAG 1.4.12 text-spacing suite still sets `line-height: 1.5` explicitly, which the
  overrides do not affect.
- Visual baselines for the OpenDyslexic mode change and must be regenerated.
