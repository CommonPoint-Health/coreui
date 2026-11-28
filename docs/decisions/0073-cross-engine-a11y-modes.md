# 0073 – Cross-engine a11y suite: engine-sensitive modes only

Date: 2026-11-27 · Status: accepted (maintainer)

## Context

Phase 2a D1 added WebKit and Firefox projects for `e2e/a11y` and `e2e/text-spacing` in all eight
modes: 308 stories × (8 a11y modes + 2 text-spacing fonts) × 2 engines = 6 160 tests on top of the
Chromium suites. axe's DOM and ARIA rules (roles, names, attributes, landmarks) read the DOM, which
is the same in every engine, so most of those runs repeat Chromium's results. What differs between
engines is what they draw: colours (`color-mix()`, OKLab relative colours) for `color-contrast`, and
box sizes for `target-size` (2.5.8). Under forced colours `color-contrast` is already off outside
Chromium (the browsers' default system palettes are below AA), which leaves only rules Chromium
already checks.

## Decision

- WebKit and Firefox run `e2e/a11y` in light, dark, hc-dark and dense only (a `grep` on the
  project in `playwright.config.ts`). Dropped there: hc (its colours are covered by hc-dark and
  light), rtl, opendyslexic and forced-colors.
- `e2e/text-spacing` keeps both fonts in both engines: layout is what differs between engines.
- Chromium keeps every mode in every suite.

## Consequences

- 3 696 tests instead of 6 160 (−40 %).
- An engine bug that shows only in RTL, OpenDyslexic or forced colours is not caught by axe there;
  the regression suite (all three engines) and manual checks remain for those.
