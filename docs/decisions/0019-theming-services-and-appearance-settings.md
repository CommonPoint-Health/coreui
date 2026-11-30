# 0019 – Theming services: system scheme, saved choices, system accent, appearance settings

Date: 2026-11-15 · Status: proposed (M6 Domain B)

## Context

M6 Domain B (`docs/spec/phase-1-gap-closure.md`) asks for a colour scheme that follows the OS live with
`color-scheme` on `:root`, CpuiStyleManager's prefer-light / prefer-dark, saved theme and accent choices, a
'system' accent from CSS `AccentColor`, and a reusable settings component. A few points needed a choice.

## Decision

1. **prefer-light / prefer-dark.** `ColorScheme` gains `prefer-light` and `prefer-dark`; `system` stays and
   means CPUI_COLOR_SCHEME_DEFAULT (= prefer-light). The dark state is computed as `get_is_dark()` in
   `adw-style-manager.c`, with the system scheme read from `prefers-color-scheme: dark` / `light`
   (`none` when neither matches). Browsers report "light" when the OS states no preference, so in practice
   `prefer-dark` differs from `system` only where the query matches neither (some embedded views); there it
   pins `data-cpui-color-scheme="dark"`, since the CSS alone would fall back to light.
2. **`color-scheme` on `:root`.** The generated colour tokens already set `color-scheme: light` on `:root`
   and `dark` under the same media query / pinned attribute that switches the palette. That is kept instead
   of `color-scheme: light dark`: with `light dark` the browser picks by the OS preference and would ignore a
   pinned scheme; the explicit value always matches the scheme in use, so native controls and scrollbars
   follow both the OS and a pin. No change to the generated files.
3. **Saved choices and app defaults.** `THEME_STORAGE` (keys `color-scheme`, `contrast`) and `ACCENT_STORAGE`
   (key `accent`; `default` for the build accent) work like `DENSITY_STORAGE` / `FONT_STORAGE`. In
   `provideCommonPointHealthCoreUI()` the app's `theme.colorScheme` / `theme.contrast` / `accent.initial` are
   defaults: they are applied without saving, and a value the user saved takes precedence.
4. **System accent.** `setAccent('system')` reads the computed value of `AccentColor` (a probe element, browser
   only, behind `CSS.supports('color', 'AccentColor')`), applies the AA policy to it as to any runtime colour,
   and reads it again when the window regains focus (there is no change event). Where unsupported it falls
   back to the build default. `AccentService.selected()` says which preset is in effect; the new
   `AccentConfig.defaultPreset` (default `'blue'`) names the preset of the Sass `$accent`, and
   `presetLabels` names org presets in the settings.
5. **CpuiAppearanceSettings rows.** Colour scheme is a toggle group (System / Light / Dark; prefer-* show as
   System). Contrast is one switch, "High Contrast": on pins `more`; off returns to `system`, or pins `normal`
   while the OS asks for more contrast (otherwise off would not turn it off). Density and font are combo rows
   (font family names are not translated). The accent row is a radio group of round swatches in the row body
   so it wraps on narrow screens: GTK colour swatch styles (`_color-chooser.scss`) with libadwaita's
   `.circular` radius, as GNOME Settings shows accents; the System swatch is drawn with the CSS system colours
   `AccentColor` / `AccentColorText`.
6. **Storybook.** The toolbar applies colour scheme, contrast, accent, density and font through the services
   (an environment initializer added to every story's application, plus an effect for later changes), with
   in-memory storage so localStorage never overrides the toolbar. Direction and locale stay direct.

## Consequences

`ThemeService.setColorScheme` / `setContrast` and `AccentService.setAccent` / `reset` now return promises
(the save); existing callers that ignore the result are unaffected, and `setAccent` still throws
synchronously for an invalid value. An app that pins a scheme through `provideCommonPointHealthCoreUI` and also shows
the settings lets the user override it.
