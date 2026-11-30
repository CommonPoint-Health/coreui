# 0034 – Wrap box on flexbox

Date: 2026-11-22 · Status: proposed (M6 Domain E)

## Context

CpuiWrapBox (adw-wrap-layout.c) wraps children into lines with child and line spacing, justify
(none / fill / spread, last line optional), a float `align`, pack direction, wrap reverse, a wrap
policy, homogeneous lines and a natural line length. Flexbox with `flex-wrap` does the same line
breaking: a child wraps once it no longer fits at its natural (flex-basis `auto`) size, which is
CPUI_WRAP_NATURAL. Per decision 0041 the browser's layout is used and our code fills only the gaps.

## Decision

- **Flexbox carries the layout.** `column-gap` / `row-gap` from the spacings (px / pt / sp as the clamp,
  `lengthUnitCss`), `flex-grow: 1` for fill, `space-between` for spread, `row-reverse` for end-to-start,
  `wrap-reverse`, `column` for vertical. `wrapPolicy="minimum"` starts children at `min-content` and
  lets them grow to `max-content`.
- **`align` rounds** to `start` (< 0.25), `center` or `end` (> 0.75): `justify-content` has no
  fractional position. `start` / `end` are writing-mode keywords, so end-to-start packing keeps the
  line at the start, as allocate_line does.
- **Unjustified last line:** a zero-basis `::after` filler with a huge grow factor ends the last line
  and takes its free space; a negative margin cancels the gap before it so it always fits. That line
  therefore packs at its start whatever `align` is, and at the end when packed end-to-start.
- **Spread with one child per line:** GTK stretches a line's only child; CSS can only stretch a box's
  only child (`:only-child`).
- **Homogeneous lines:** CSS cannot size flex lines alike. A ResizeObserver pass reads every child's
  block size and gives each the largest (lines are as large as their largest child, so all lines end
  up equal, which is what box_allocate_homogeneous does at natural size).
- **Natural line length:** inline-size containment with `contain-intrinsic-inline-size` sets the box's
  content size where it is sized to its content (a popover, an inline-block), capped at 100 %. A
  stretched box ignores it, as GTK allocates past the natural size. Horizontal only (no block-size
  containment of the inline axis exists for columns).

## Consequences

No JavaScript runs unless `lineHomogeneous` is set. The three approximations above are documented
on the component and in its story.
