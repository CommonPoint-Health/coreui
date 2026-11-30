# 0002 – AA adjustments to libadwaita's semantic fills and dimmed text

Date: 2026-11-14 · Status: accepted (maintainer)

## Context

axe on the first foundation stories found two places where libadwaita's own
colours fall below WCAG 2.2 AA 4.5:1:

| Pair | Light | Dark |
|---|---|---|
| white on `--success-bg-color` (green-4 / green-5) | 2.29:1 | 3.25:1 |
| `.dimmed` text (`--dim-opacity` 55 %) on the window background | 3.21:1 | passes |

Destructive, error and warning fills pass, and so does high contrast.

## Decision

1. **Semantic fills follow `$accent-aa-policy`** (the accent policy of
   CLAUDE.md §6.5). With the default `'darken-fill'` policy, the OKLab lightness of the destructive, success
   and error fills is lowered until white text reaches 4.5:1; hue and chroma
   are kept. Success becomes `rgb(0 136 74)` light and `rgb(0 136 81)` dark.
   `'dark-text'` and `'none'` behave as they do for the accent.
2. **`--dim-opacity` is computed per scheme**: the lowest value (1 % steps,
   never below libadwaita's) at which dimmed text reaches 4.5:1 on every
   surface (window, view, card, dialog, popover, sidebars, header bar,
   overview). Light: 55 % → 69 %. Dark stays 55 %, and high contrast stays 90 %.
3. Every `*-fg-color` / `*-bg-color` pair is checked at build time and
   reported (`@error` with `$accent-contrast-strict`).
4. **Selected rows are not dimmed** (added 2026-11-14, M2). A selected list row
   is tinted with 25 % of the accent (`$view_selected_color`); dimmed text on
   it reaches only 4.4:1 with the default accent, and the accent can change at
   runtime. Dimmed text inside a selected row (action-row subtitles, property
   titles) is drawn at full opacity; its smaller size keeps the hierarchy.
5. **Dimmed text inside entries** (added 2026-11-27, Phase 2a). An entry adds
   its own 10 % `currentColor` fill, so a dimmed unit suffix on a dark card was
   4.1:1. `--cpui-field-dim-opacity` is computed like `--dim-opacity` but over
   that fill on every surface (light 71 %, dark 62 %, high contrast 90 %,
   forced colours 100 %), and the entry box uses it as its `--dim-opacity`.
   Dimmed text elsewhere is unchanged.

## How

`tools/extract-adw-tokens.mjs` now also emits `$scheme-values`: the per-scheme
values resolved to plain colours, for build-time use only. The hand-written
`styles/_contrast.scss` reads it and emits overrides after the generated colour
tokens in the `cpui.tokens` layer. The generated files are not edited.
`AccentService` (runtime accents) uses the same rule for the accent.
