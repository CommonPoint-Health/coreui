# Status

One line per inventory row. Tick the definition-of-done boxes from CLAUDE.md §11.
Planning notes for the widget in progress go under its line.

## Phase 1

### M0 – Foundation
- [x] Design value extraction script (`tools/extract-adw-tokens.mjs`)
- [x] Re-run extraction against `reference/libadwaita-main/src/stylesheet` and commit the diff
- [x] Accent configuration with WCAG check (`styles/_accent.scss`)
- [x] Typography, density, forced-colors design values (`styles/_typography.scss`, `_density.scss`, `_forced-colors.scss`)
- [x] Workspace, library, Storybook, Vitest, Playwright (decision 0001)
  - `npm test` (unit), `npm run test:stories` (stories in Chromium), `npm run test:tools` (build scripts),
    `npm run e2e` (visual / a11y / text-spacing / gtk-reference against `npm run build-storybook`).
  - Visual baselines are per platform (`e2e/visual/__screenshots__/<platform>/`); darwin committed.
- [x] `_mixins.scss`, `_utilities.scss`, `adwLinked` (`styles/_linked.scss`)
  - Typography/colour foundation stories; axe clean in all modes.
  - AA fixes for success fill and `.dimmed` (decision 0002, `styles/_contrast.scss`).
  - `adwLinked` story waits for `AdwButton` (M1); harness + unit tests done.
  - Undershoot is CSS-only (background-attachment local/scroll), no JS.
- [x] ThemeService, AccentService, DensityService, FontService, BreakpointService
  - `provideAdwaitaClinical()` restores saved density/font in an app initializer (async storage supported).
  - AccentService ports the Sass AA maths (OKLab + CSS Color 4 gamut mapping); unit tests prove parity with the Sass presets.
  - Breakpoints: libadwaita condition syntax → media queries (sp → em, so they follow text size); `*adwBreakpoint` with `else`.
  - Media queries go through CDK `BreakpointObserver` (SSR-safe: no match on the server).
  - The user-facing settings UI (scheme, density, font) needs M1 widgets (switch, toggle group); built then.
- [x] Icon font build + AdwIcon (`icon` entry point, harness, stories)
  - 683 icons / 806 glyphs, GTK rendering rules, layered multi-colour + dimmed parts (decision 0004).
  - Verified against the source SVGs on a contact sheet; forced-colors, dark, RTL checked in Chromium.
- [x] Icon source switched to the Adwaita Clinical icon set (`icons/`, decision 0006)
  - 1,189 icons / 1,371 glyphs (3 drawn for 32 px), 29 upstream-name aliases (`icons/aliases.json`).
  - Browser paint rules (authored stroke widths kept); stroke precision and conic fixes.
  - Every glyph compared with its SVG in Chromium (64 px pixel diff + overlays of the outliers).
  - Open: licence/provenance of the Adwaita-style part for NOTICE (maintainer).
- [x] Web font build: Adwaita Sans/Mono, OpenDyslexic (`tools/build-fonts.mjs` → `fonts/`, `_fonts.generated.scss`)
  - Null-transform WOFF2, byte-identical tables verified (decision 0003). Loads in Chromium; Firefox/Safari not yet tested.
- [x] GTK reference screenshot container (`containers/gtk-reference/`, `npm run gtk-reference:build|capture`)
  - GTK 4.25.1 and libadwaita main built from `reference/` on Fedora rawhide (GLib 2.90.1); ministream fetched at the pinned tag (decision 0005).
  - Widget factory gets libadwaita's stylesheet through an LD_PRELOAD shim calling `adw_init()`.
  - Captures run `--privileged` (glycin's bwrap sandbox needs namespaces).
  - First screens committed: widget factory and adwaita demo × light, dark, hc, hc-dark, accent-teal.
    Per-widget scenes are added with each widget from M1 on.

M0 is complete.

### M1 – Controls
### M2 – Lists and containers
### M3 – Overlays, feedback and choosers
### M4 – Layout and navigation

## Phase 2
Not started.
