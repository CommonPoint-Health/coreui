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
- [x] Web font build: Adwaita Sans/Mono, OpenDyslexic (`tools/build-fonts.mjs` → `fonts/`, `_fonts.generated.scss`)
  - Null-transform WOFF2, byte-identical tables verified (decision 0003). Loads in Chromium; Firefox/Safari not yet tested.
- [ ] GTK reference screenshot container: files written (`containers/gtk-reference/`), **not yet built**
  - Podman machine has 1.1 GB free; the build needs ~6 GB. Enlarge the VM disk, then run
    `npm run gtk-reference:build` and `npm run gtk-reference:capture`, and commit `e2e/gtk-reference/screens/`.
  - Widget factory gets libadwaita's stylesheet through an LD_PRELOAD shim calling `adw_init()`.

M0 is complete except the GTK reference capture (container written, build blocked on Podman disk space).

### M1 – Controls
### M2 – Lists and containers
### M3 – Overlays, feedback and choosers
### M4 – Layout and navigation

## Phase 2
Not started.
