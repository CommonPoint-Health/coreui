# Status

One line per inventory row. Tick the definition-of-done boxes from CLAUDE.md §11.
Planning notes for the widget in progress go under its line.

## Phase 1

### M0 – Foundation
- [x] Design value extraction script (`tools/extract-adw-tokens.mjs`)
- [x] Re-run extraction against `reference/libadwaita-main/src/stylesheet` and commit the diff
- [x] Accent configuration with WCAG check (`styles/_accent.scss`)
- [x] Typography, density, forced-colors design values (`styles/_typography.scss`, `_density.scss`, `_forced-colors.scss`)
- [ ] Workspace, library, Storybook, Vitest, Playwright
- [x] `_mixins.scss`, `_utilities.scss`, `adwLinked` (`styles/_linked.scss`)
  - Typography/colour foundation stories; axe clean in all modes.
  - AA fixes for success fill and `.dimmed` (decision 0002, `styles/_contrast.scss`).
  - `adwLinked` story waits for `AdwButton` (M1); harness + unit tests done.
  - Undershoot is CSS-only (background-attachment local/scroll), no JS.
- [ ] ThemeService, AccentService, DensityService, FontService, BreakpointService
- [ ] Icon font build + AdwIcon
- [ ] Web font build: Adwaita Sans/Mono, OpenDyslexic (`tools/build-fonts.mjs` → `fonts/`, `_fonts.generated.scss`)
- [ ] GTK reference screenshot container

### M1 – Controls
### M2 – Lists and containers
### M3 – Overlays, feedback and choosers
### M4 – Layout and navigation

## Phase 2
Not started.
