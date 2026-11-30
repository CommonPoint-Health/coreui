# 0058 – Skeleton loader

Date: 2026-11-26 · Status: proposed

## Context

Phase 2a Domain A asks for a skeleton loader; libadwaita has none. Design: the Phase 2a
`skeleton` mockup (decision 0053).

## Decision

- **Platform first.** `.skeleton` is a utility class in `cpui.utilities` (with `.circle`,
  `.card` for the card radius and `.button` for a control's height and radius), so a plain
  element is enough for avatars, media and cards.
- **Look.** The current colour at 10 %, pulsing to `--dim-opacity` over 1.6 s; no animation
  under reduced motion; `GrayText` under forced colours. No new colours.
- **`cpui-skeleton`** exists only for what the class cannot do: text `lines`, each one
  line-height (`1lh`) tall in the surrounding font so nothing shifts when the text arrives,
  with a bar 0.62 em high, widths 92–100 % and the last line of a paragraph at 55 %; `width`
  for a single line; `shape` for circles and rectangles; and `delay` (default 300 ms), during
  which it keeps its space but draws nothing, so fast loads never flash.
- **Accessibility.** Skeletons are `aria-hidden`. The loading region carries
  `aria-busy="true"` and the app announces "Loading…" once (CDK `LiveAnnouncer`). This is
  documented in the stories rather than hidden in the component, because the region, not the
  placeholder, knows when loading starts and ends.
- `loading` on the column view and grid view (placeholder rows under real headers) is built
  with the column-view additions.
