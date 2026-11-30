# 0037 – Tab overview: static page copies as thumbnails

Date: 2026-11-22 · Status: proposed (M6 Domain E)

## Context

CpuiTabOverview (adw-tab-overview.c, adw-tab-grid.c, adw-tab-thumbnail.c) shows a tab view's pages as a
grid of live thumbnails: GTK paints each page's widget tree into a texture (`GtkWidgetPaintable`),
refreshed while the overview is open. The web has no way to paint an element into an image without
re-rendering it (`element()` in CSS is Firefox-only; canvas rendering of DOM needs a library and loses
fidelity). Live alternatives move or re-create the page's components, which loses state, focus and
listeners, or duplicates side effects (requests, timers) in a second instance.

## Decision

- **Thumbnails are static copies taken when the overview opens**: `cloneNode(true)` of each page
  element, without ids, `name`s, `role` and labels, `inert` and `aria-hidden`; sized to the view
  and scaled with `transform` to the thumbnail's width (a ResizeObserver keeps the scale). The live
  pages stay where they are, with their state; the copies are dropped on close.
- **Hidden pages are laid out before they are copied**: anything measured while `hidden` (a clamp's
  width, for example) is zero. The view gets `.ac-measuring` (pages stacked in one grid cell) and the
  hidden pages `visibility: hidden` for two frames, under the open overview, then are hidden again.
- Canvas content and form values typed by the user are not copied (`cloneNode` copies attributes,
  not current state). Apps that need more show it in the page's markup; a per-page thumbnail
  template can be added later if one is asked for.
- **Accessibility:** GTK exposes the grid as a list of buttons. The overview is a modal `dialog`
  named by `title` (or "Open Tabs"), the content under it `inert`. Each thumbnail is a list item with
  an empty button named by the page title (`aria-current="page"` for the selected page, "Needs
  attention" as `aria-description`); the copy lies over the button, outside it, so the visible text
  of the copy is not part of its name. One tab stop (roving): arrows by geometry (left / right mirrored
  in RTL), Home / End, Enter shows the page, Delete / Backspace closes it (not pinned ones). Escape
  closes the search, then the overview; Ctrl / ⌘+F or typing (the search bar's key capture) searches.
  Focus returns to where it was when the overview closes.
- **Search** matches the title, tooltip and a new `CpuiTabPage` input, `keyword` (CpuiTabPage:keyword),
  case-insensitively.
- **Grid**: a CSS grid with columns between 100px and 360px (adw-tab-grid.c), pinned pages in their
  own grid above. The open animation is a 250 ms fade and scale (reduced motion: none); GTK's
  thumbnail-to-page zoom transition is not ported.
- **`CpuiTabButton`** (`button[cpui-tab-button]`) extends the shared button base: tab counter icon with
  the number (`.small` from 10, the overflow icon from 100), the internal indicator bin's dot when a
  page other than the selected one needs attention, and opens `[overview]`.
- Icons the set lacks are aliases: `cpui-tab-new-symbolic` → `plus-framed-symbolic`,
  `cpui-tab-unpin-symbolic` → `view-pin-symbolic`, both identical to the upstream drawings.
- **Not ported:** drag and drop between thumbnails (Domain F), `extra-drag-*`, `show-start/end-title-buttons`
  (the overview has no window controls on the web), `CpuiTabOverview::extra-drag-drop`.

## Consequences

Thumbnails show the pages as they were when the overview opened; a page that changes while it is open
is not updated. Opening costs one DOM copy per page, fine for the tab counts the overview is meant for.
