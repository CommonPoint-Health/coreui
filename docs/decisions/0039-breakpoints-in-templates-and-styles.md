# 0039 – One breakpoint syntax for templates and styles

Date: 2026-11-22 · Status: proposed (M6 Domain E, maintainer request)

## Context

Breakpoints reached apps three ways that did not agree: `*cpuiBreakpoint` outside a bin used
`matchMedia` (each directive on its own), inside an `cpui-breakpoint-bin` the bin's ResizeObserver
(only the last matching breakpoint applies, as CpuiBreakpointBin does), and app styles hand-written
`@media` with their own numbers, with no way to follow a bin except its `[data-cpui-breakpoint]`
attribute. libadwaita has one model: breakpoints belong to a window (CpuiWindow) or a bin, and in
each only the last matching one applies.

## Decision

- **A Sass `breakpoint($condition, $in: viewport | bin)` mixin** (and `breakpoint-query()`) in
  `commonpoint-health-coreui/styles` takes libadwaita conditions and turns them into queries as
  `breakpoint-condition.ts` does: `@media` for the viewport, `@container cpui-breakpoint-bin` for the
  nearest bin. `sp` becomes `em` in media queries and `rem` in container queries (a container
  query's `em` is the container's font size; `rem` keeps sp in step with the text size). A bad
  condition fails the build. `styles/breakpoints.test.mjs` checks the Sass output against the
  TypeScript parser's cases.
- **The bin is a named inline-size container** (`container: cpui-breakpoint-bin / inline-size`).
  Size containment would collapse a bin without a set height, so styles inside a bin can only follow
  its width; height and aspect-ratio conditions with `$in: bin` are a build error (templates still
  check them, through the ResizeObserver). Its natural width becomes 0, which the bin's documented
  rule (size it from its container) already asked for; no existing screen changed.
- **Named breakpoints**: `small` (`max-width: 400sp`) and `medium` (`max-width: 550sp`), libadwaita's
  most used values (phones; split views collapsing). `CPUI_BREAKPOINTS` in TypeScript and
  `$breakpoints` in Sass, checked to be equal by the test. Any condition argument accepts a name.
- **Viewport breakpoints follow the bin's rule**: `BreakpointService` is the default
  `CpuiBreakpointHost`, so of the `cpuiBreakpoint` directives outside any bin only the last created one
  that matches applies (`currentBreakpoint`), as on an CpuiWindow. `matches()` still answers for one
  condition on its own. This changes behaviour for apps with several independent viewport
  breakpoints: they now exclude each other; use `matches()` or a bin for independent ones.
- **Styles keep CSS semantics**: every matching `@media` / `@container` block applies; there is no
  CSS way to say "only the last". Write ranges, or use `[data-cpui-breakpoint]` for exclusive styles.
- The bin keeps its ResizeObserver for templates: there is no shipped JavaScript API to evaluate a
  container query.

## Consequences

One syntax and one set of names from templates to styles. A media query sees the window, so in the
Storybook adaptive preview (decision 0038) only bin and container queries follow the device screen.

## Addendum (2026-11-23): dialogs are breakpoint hosts

As adw-dialog.c wraps its child in an CpuiBreakpointBin, an open dialog is a breakpoint host:
`cpuiBreakpoint` in its content follows the sheet's size, with the same last-match rule, through the
shared internal `__SizeBreakpointHost` that `cpui-breakpoint-bin` now uses too. The sheet is not a
CSS container (its natural width comes from its content), so styles inside a dialog use the
sheet's `[data-cpui-breakpoint]` rather than `cpui.breakpoint(…, $in: bin)`.
