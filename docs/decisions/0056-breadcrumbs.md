# 0056 – Breadcrumbs

Date: 2026-11-26 · Status: proposed

## Context

Decision 0051 accepted `CpuiBreadcrumbs` with the Nautilus path bar as its GNOME pattern
(not in the reference trees). Design: the Phase 2a `breadcrumbs` mockup (decision 0053).

## Decision

- `nav[cpui-breadcrumbs]` on the native landmark, named "Breadcrumb" (`$localize`) unless the
  app sets `aria-label`; an `ol` inside (APG Breadcrumb). Locations are data (`items`:
  `label`, `href`, `link`, `icon`), not projected content, because folding needs to render a
  location either in the bar or in the overflow menu.
- Earlier locations are borderless links, the last is text with `aria-current="page"`. `/`
  separators (`aria-hidden`) are not mirrored in RTL.
- `link` resolves through the app's `Router` when one is provided (optional, like the
  navigation pages, decision 0016): plain primary clicks navigate in the app, modified clicks
  keep the browser's link behaviour.
- **Folding.** Natural widths are measured in an off-screen copy, so the result never depends
  on the folded layout. Middle locations fold into a flat "…" `cpui-menu-button` (labelled "Show
  n hidden locations"), oldest first; then the first location shows only its icon, named by its
  label. The current location never folds; it truncates with an ellipsis last. The mockup does
  both steps at once; we fold first because it keeps the root's name visible longer.
- **Colours.** The bar is the current colour at 8 %, like Nautilus. Earlier locations are 70 %
  of the text colour, as the badges (decision 0017), instead of the mockup's runtime "lightest
  gray at 4.5:1"; hover underlines the label and turns label and icon `--accent-color`, the
  standalone accent that already reaches AA, instead of computing one at runtime.
