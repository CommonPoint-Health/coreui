# 0052 – Brand colours and typeface

Date: 2026-11-24 · Status: accepted (maintainer)

## Context

Organisations using CommonPoint Health CoreUI need their brand identity on top of it: their own
colours and a typeface in place of Adwaita Sans. The accent (§6.5) already takes any
colour, but it is one colour and its AA rule only ever darkens the fill for white text.

## Decision

A brand stylesheet, `styles/_brand.scss` (configuration, forwarded from the styles entry)
with its output in `styles/_brand-colors.scss` and `styles/_typography.scss`:

- `$brand-colors: (name: colour, …)`. Each colour gets three classes and three properties:
  `.brand-<name>-bg` (background and its text colour), `.brand-<name>-fg-light` and
  `.brand-<name>-fg-dark` (`color`), `--cpui-brand-<name>-bg-color`,
  `--cpui-brand-<name>-fg-light` (text on the light scheme's window, view, card, dialog,
  popover and sidebar) and `--cpui-brand-<name>-fg-dark` (the same in the dark scheme).
- **Least change.** Each value reaches WCAG AA 4.5:1 (searching to 4.55 so 8-bit rounding
  keeps it). Two candidates are found by moving OKLab lightness only: darker until the
  target passes, and lighter until it passes. The one closer to the brand colour in ΔE_OK
  (Euclidean OKLab distance, so chroma lost to gamut mapping counts as change) wins;
  **darker on a tie** (distances compared to 4 decimals). A colour that already passes is
  unchanged. A direction that cannot reach AA is not a candidate.
- A fill may carry white text (darken) or libadwaita's dark text, `rgb(0 0 0 / 80%)`
  (lighten). The text colour is written into the `.brand-<name>-bg` rule.
- Brand colours are also accent presets, merged GNOME → `$brand-colors` →
  `$accent-presets`. As accents they follow `$accent-aa-policy` (white text, darkened fill,
  standalone checks), so a brand colour's accent fill can differ from its `-bg` fill: the
  accent must keep libadwaita's white-on-accent rule that every widget relies on.
- `$brand-contextual: (success | warning | error | danger | destructive: colour)`. The same
  classes and properties under the configured name, and libadwaita's semantic colours are
  replaced: `--<ctx>-bg-color` (fill), `--<ctx>-fg-color` (its text) and `--<ctx>-color`
  as `light-dark(fg-light, fg-dark)` (`color-scheme` is set on `:root` by the scheme
  blocks). `danger` is an alias for `error` (giving both is an error). `_contrast.scss`
  leaves replaced fills alone. Not accent presets: `.success` / `.error` / `.warning`
  already make them the local accent.
- `$brand-font-family` replaces Adwaita Sans in `--document-font-family`; OS fonts stay as
  fallbacks. `$brand-font-faces` (file, weight, style) emits `@font-face` rules from
  `$brand-font-path`; `$font-metric-overrides` applies by family name.
- OpenDyslexic cannot be swapped: `$dyslexic-font-family` is no longer `!default`, and a
  brand family named OpenDyslexic or Adwaita Mono is a build error. With a brand font, it is
  OpenDyslexic's fallback in place of Adwaita Sans. Adwaita Mono is unchanged.
- `FontService`'s `adwaita` value means "the document font"; `CpuiAppearanceSettings` takes
  `documentFontName` for the label.

Shared colour maths (contrast, OKLab lightness, ΔE_OK, the search) moved from
`_accent.scss` into the internal `styles/_color-math.scss`; output without brand
configuration is byte-identical.

## Consequences

- Brand colours are build-time only; the `-bg`, `-fg-light` and `-fg-dark` values do not
  change at runtime (the accent preset still does through `AccentService`).
- Widgets follow the contextual colours with no change of their own; a contextual fill may
  carry dark text (as libadwaita's warning does), which widgets read from `--<ctx>-fg-color`.
- `-fg-light` / `-fg-dark` are not switched by scheme; components or apps pick the one for
  the surface they draw on.
- Anything still below AA (e.g. no single colour reaches AA on every surface) is reported
  with `@warn`, `@error` under `$accent-contrast-strict`.
