# 0029 – Container breakpoints: CpuiBreakpointBin and apply / unapply

Date: 2026-11-22 · Status: proposed (M6 Domain E)

## Context

`cpuiBreakpoint` (M3) turns libadwaita's condition syntax into a media query, so it only follows the
viewport. CpuiBreakpointBin (adw-breakpoint-bin.c) checks its breakpoints against its own allocation,
and only one of them applies at a time: the last added whose condition matches. CpuiBreakpoint also has
`apply` / `unapply` signals. CSS container queries cannot evaluate libadwaita's conditions (`sp`
units relative to the text scale, `or`, aspect ratios as crosswise comparisons) and cannot switch which
template is rendered.

## Decision

- **One parser, two back ends.** `parseBreakpointCondition` builds a condition tree once;
  `breakpointConditionMediaQuery` produces the same media query strings as before, and
  `evaluateBreakpointCondition(tree, {width, height, rootFontSize})` checks a size the way
  adw_breakpoint_condition_check does: inclusive bounds, pt at 96 dpi, sp in step with the root font
  size (as the media query's em), aspect ratios compared crosswise. Both are exported from the root
  entry point.
- **The nearest host decides.** `CPUI_BREAKPOINT_HOST` is an optional token; `cpuiBreakpoint` registers
  with it when present and falls back to `BreakpointService` (the viewport) when not. `<cpui-breakpoint-bin>`
  (`layout`) provides it; breakpoints register in document order and the last matching one applies
  (`currentBreakpoint`, mirrored to `data-cpui-breakpoint`). Viewport breakpoints keep their M3
  behaviour: each one that matches applies.
- **Measured with a ResizeObserver created in the constructor** behind `isPlatformBrowser`, not in
  `afterNextRender`, which did not run reliably for a bin inside Storybook's story root. Nothing
  applies before the first measurement or on the server. The bin is a one-cell grid with zero minimum
  size, so its content does not decide its own breakpoint (GTK gives the bin no minimum size either).
- **Focus kept.** When the current breakpoint changes, the element focused inside the bin gets focus
  back after render if it is still in the document.
- **`apply` / `unapply` outputs.** `unapply` is emitted before the view is cleared and `apply` after it
  is created, as GTK emits them around applying setters. Outputs cannot be bound in the `*` shorthand,
  so they need the long form `<ng-template cpuiBreakpoint="…" (apply)="…">`. An `applies` signal is
  exposed (`exportAs: 'cpuiBreakpoint'`) for templates that only need the state.

## Consequences

Container breakpoints cost one ResizeObserver per bin. Breakpoints still switch templates, not property
setters: CpuiBreakpoint's `add_setter` has no Angular equivalent, and bindings to `applies()` cover it.
