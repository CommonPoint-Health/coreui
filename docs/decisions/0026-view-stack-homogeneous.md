# 0026 – View stack: homogeneous by default, with CSS grid stacking

Date: 2026-11-15 · Status: accepted

## Context

`CpuiViewStack:hhomogeneous` / `:vhomogeneous` (adw-view-stack.c L1320–1400, L1525–1560) size the stack to its
largest page on each axis; both default to true. Until M6 the web stack showed only the visible page
(`display: none` on the others), so it was sized to that page.

## Decision

- Both inputs exist and **default to true**, as in libadwaita.
- When either is on, the stack is a one-cell CSS grid and every page sits in that cell. Hidden pages keep the
  `hidden` attribute but are laid out with `visibility: hidden` (out of the accessibility tree and of reach),
  and also get `inert`. On an axis that is not homogeneous a hidden page uses `contain: inline-size` /
  `block-size`, so it does not count there. Both off: the old `display: none`.
- Pages with `visible` false never count, as GTK skips invisible children.
- Lazy pages (`cpuiViewStackPageContent`) count only once their content exists; a page not yet shown has no
  size to give. This is a documented difference from GTK, which always has every child.

## Consequences

Stacks whose pages differ in size now keep the largest size, so switching does not move what is around them;
stacks in a sized container (the usual case) do not change. Apps that want the old behaviour set both inputs
false. Hidden, non-lazy pages are laid out (not rendered), which costs layout time for very large pages.
