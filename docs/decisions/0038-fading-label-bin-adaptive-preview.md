# 0038 – Fading label with a CSS mask; no CpuiBin; adaptive preview as a Storybook decorator

Date: 2026-11-22 · Status: proposed (M6 Domain E)

## Context

The last Domain E rows: CpuiFadingLabel (adw-fading-label.c, libadwaita's tab titles), CpuiBin
(adw-bin.c) and CpuiAdaptivePreview (adw-adaptive-preview.c, an inspector page that shows a window
on a phone or tablet).

## Decision

**CpuiFadingLabel** (`cpui-fading-label [label] [align]`, `layout` entry point):
- One line, `overflow: clip`, no minimum width (adw_fading_label_measure). The label is placed by
  `align` with `inset-inline-start: calc(100% × align)` and `translate: -100% × align`, which is
  size_allocate's `(width − label width) × align` without measuring.
- The fade is a `mask-image` linear gradient, 18px (FADE_WIDTH) on each cut edge: the end when
  `align` < 1, the start when `align` > 0. Gradients have no logical directions, so the angle is a
  custom property flipped under `:dir(rtl)`.
- Whether the label is cut needs both widths, which CSS cannot compare; a ResizeObserver
  (`__observeResize`) on the line and the label sets `.fade-start` / `.fade-end`. The full text is
  the `title` while cut and always in the DOM.
- Direction from the text (`dir="auto"`), as is_rtl() reads the label's base direction first.
- Offered beside the ellipsis. The tab bar's titles use it, as adw-tab.ui does (maintainer, 2026-11-22):
  a title that fits is centred, one that does not starts at the start and fades at the end
  (`justify-content: safe center`, align 0). The page's `tooltip` moved to the tab; a cut title is
  the label's own tooltip.
- The text-spacing check accepts a fading label with a `title`, as it accepts an ellipsis with one.

**CpuiBin: not ported.** CpuiBin is a widget with one child, used in GTK as a base class and to swap a
child at runtime. In Angular a component's `<ng-content>`, `@if` / `@switch` and
`ngComponentOutlet` / `ngTemplateOutlet` do both, so an `cpui-bin` would be an element with no
behaviour or style. The inventory row is closed as a skip.

**Adaptive preview: a Storybook decorator** (`.storybook/adaptive-preview.ts`, not a library export):
- Toolbar items Device (Off, Generic Phone, Generic Tablet, OnePlus 6, OnePlus 6T), Shell (Desktop,
  Mobile, Phosh, Fullscreen; Mobile by default, as DEFAULT_SHELL_PRESET) and Orientation.
- Sizes, bezels and corners from adw-adaptive-preview-presets-private.h, converted to CSS pixels as
  update_device() does (dpi from the diagonal, divided by the scale factor); frame styles from
  `_inspector.scss` `.device-view`, in the Storybook stylesheet. The screen is a size container, so
  container queries see the device's width.
- **Off by default**: only a chosen device wraps the story's template, so stories, tests and visual
  baselines are unchanged. Stories without a template, and the docs view, are left alone.
- Not ported: notches, scale to fit, the screenshot button, the "Custom" preset's size fields
  (Storybook's own viewport tool covers arbitrary sizes).

## Consequences

The fade needs a ResizeObserver per label: fine for titles and rows, not for thousands of cells.
Breakpoints written as media queries see the browser window, not the preview's screen; CpuiBreakpointBin
and container queries see the screen.
