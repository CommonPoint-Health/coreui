# Phase 5 – Graphing and charts

Scoped by the maintainer on 2026-11-23 (decision 0046). Starts when Phase 4 is done.
Status: **draft**, review first.

## Goal

Port Cerner's charting library (carbon-graphs, `carbon-graphs-main/`, the charts Terra apps
use) to CommonPoint Health CoreUI, styled and behaving like GNOME's Graphs app (`Graphs-main/`, GNOME
Circle). Entry point(s) under `commonpoint-health-coreui/charts/…`.

## Sources and what each is for

| Source | Use it for |
|---|---|
| `carbon-graphs-main/src/main/js/controls/` | chart types: Line, Bar, Bubble, Scatter, Pie, Gantt, Timeline, PairedResult, and the shared Graph axes; API shape, clinical features (reference ranges, critical values, paired results), a11y, locales (`src/main/js/locale`) |
| `Graphs-main/data/styles/adwaita.mplstyle`, `adwaita-dark.mplstyle` | the Adwaita look for figures: colours, line widths, fonts, grid, ticks, legend |
| `Graphs-main/graphs/canvas/`, `style_editor/`, `export_figure.vala` | interaction (pan, zoom, selection), style editing and export |

Graphs draws with matplotlib, so it is a reference for look and UX, not for rendering code.
carbon-graphs' LESS styles are not used (as with Terra, CLAUDE.md §12).

## Review questions

1. Which chart types do CommonPoint apps need first? Order the port by that.
2. Rendering: SVG, canvas or both (SVG for accessibility and small series, canvas for large
   ones). Record the choice in a decision.
3. Dependencies: carbon-graphs builds on D3 v5. Decide whether to depend on current D3 modules
   (scales, shapes, axes only) or write what is needed. Any runtime dependency needs a decision
   (CLAUDE.md §12).
4. Heavy computation (downsampling long time series, curve fitting) may use Rust compiled to
   WebAssembly if it is clearly faster (CLAUDE.md §13).
5. Accessibility: every chart has a text or table alternative, keyboard access to data points,
   and does not rely on colour alone. Forced colours and high contrast.
6. Theming: chart colours come from the design values (accent, the palette, status colours),
   follow light / dark / high contrast, and react to runtime accent and scheme changes.

## Findings

Not reviewed yet.
