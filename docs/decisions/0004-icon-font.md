# 0004 – Icon font build

Date: 2026-11-14 · Status: accepted; sources and rendering rules superseded by
[0006](0006-commonpoint-health-coreui-icon-set.md) (layers, outputs and codepoints still apply)

`tools/build-icon-font.mjs` turns 792 symbolic SVGs into one icon font: the
Adwaita icon theme (646), GTK's widget icons (127) and libadwaita's (19).
109 GTK icons are shadowed by theme icons of the same name, which leaves
683 icons and 806 glyphs.

## Rendering rules (follow GTK, not a browser)

- **Lookup order:** icon theme first, then GTK's and libadwaita's resource
  icons (`gtkicontheme.c`: themes before the hicolor/resource fallback).
  libadwaita's icons are all named `cpui-*`, so they never collide with GTK's.
- **Traditional symbolic icons** (no `gpa:version`) are painted from classes,
  as `gtksvgparser.c` does after styles: no class → foreground fill;
  `transparent-fill` → none; `success|warning|error(-fill)` → that colour;
  `*-stroke` classes → a 2px round stroke. Literal fill colours are ignored.
  Consequence: `night-light-disabled-symbolic` draws no slash, because its slash
  path has no stroke class. That is what GTK shows too.
- **GTK path icons** (`gpa:version` ≥ 1): `gpa:fill` / `gpa:stroke` give the
  paint, and only paths whose `gpa:states` include the initial `gpa:state` are
  drawn. `sand-watch` draws nothing in its initial state, so the build
  draws all its paths (reported).
- **Geometry** via Skia path ops (`canvaskit-wasm`): strokes expanded,
  transforms and clip paths applied, everything clipped to the viewBox (some
  theme icons have artwork outside it), shapes unioned per layer, nonzero
  winding. Conics become cubics (k = 4w / 3(1+w), < 0.03 % error), and outlines
  are written as CFF (`opentype.js`, 1600 units per em, 0.01px precision).
- Masks, filters and embedded images are skipped and reported. Only one icon
  uses them: `legacy/preferences-desktop-appearance-symbolic`.

## Layers

A font glyph has one colour and no alpha. Each icon becomes stacked glyphs:

1. the base: foreground at full opacity;
2. dimmed foreground parts, with their opacity kept exactly (for example 0.349 from
   the theme's `fill-opacity="0.34902"`);
3. coloured parts (`success`, `warning`, `error`, `accent`), in paint order.

An opaque shape cuts what it covers out of the other layers, so stacking
order does not matter where shapes overlap. In forced-colors mode every
layer takes the inherited system colour at full opacity, with
`forced-color-adjust: none`; otherwise Chrome's text backplate would hide
the lower layers.

## Outputs and codepoints

- `fonts/CommonPointHealthCoreUIIcons.woff2`: next to the web fonts, so apps need a
  single `assets` entry (CLAUDE.md §4 has the font in `icon/`; this location
  is chosen for that reason). It uses the null-transform WOFF2 encoder from
  decision 0003.
- `icon/icons.generated.ts`: the `IconName` union, glyph data and the RTL map.
- `icon/icons.manifest.json`: codepoints. They are Private Use Area (U+E000…)
  and reused across builds for the same icon and layer, so they stay stable.
- RTL: `<name>-rtl` (and `-ltr`) as `choose_icon()` builds them. CpuiIcon
  renders both glyph sets and picks one with CSS `:dir()`, so any `dir`
  attribute works without JavaScript or CDK `Directionality`.

## Dev dependencies

`canvaskit-wasm` (BSD-3-Clause), `opentype.js` (MIT), `fast-xml-parser`
(MIT). They are build tools only. The library's runtime dependencies are
unchanged.
