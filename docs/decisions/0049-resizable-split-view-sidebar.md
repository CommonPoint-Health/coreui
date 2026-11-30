# 0049 – Resizable split view sidebar

Date: 2026-11-23 · Status: accepted (maintainer, 2026-11-27)

## Context

libadwaita's split views (CpuiNavigationSplitView, CpuiOverlaySplitView) are not
user-resizable: the sidebar takes `sidebar-width-fraction` of the view, between
`min-sidebar-width` and `max-sidebar-width`. On the desktop web, users expect to
widen a sidebar with long labels (patient names, order names) or narrow it for
more content, and apps such as the demo want that without rebuilding their shell
on `cpui-paned`.

Nesting the split view's panes in an `CpuiPaned` was rejected: the split views'
grid layout drives the collapse transitions, swipes, the overlay sidebar and the
pane classes, and the paned's minimum-size measuring and position model do not
know the min / max sidebar widths in sp.

Platform-First (0041): HTML has no splitter element; CSS `resize` only works on
an element's own bottom-end corner, has no keyboard support and no ARIA; the CDK
has no splitter. So the handle is our own code, built like CpuiPaned's divider.

## Decision

- Both split views get `resizable` (boolean, **off by default**, so default
  behaviour stays libadwaita's) and `[(sidebarWidth)]` (sp, `null` by default:
  the fraction decides). While `resizable`, a set width replaces the fraction in
  the same `clamp(min, width, max)`, so the min / max sidebar widths still hold
  and sp keep following the text size. Apps bind `sidebarWidth` to save it.
- The handle shows only while the panes are side by side and the sidebar is
  shown; collapsed (navigation view or overlay) there is nothing to resize.
- It reuses CpuiPaned's divider pattern (0015): `role=separator`, a tab stop,
  `aria-orientation=vertical`, `aria-valuenow` the sidebar's share of the view
  in percent, `aria-valuemin` / `aria-valuemax` the shares of the min / max
  widths, `aria-valuetext` with the percentage and the pixels, `aria-controls`
  the sidebar. Name "Resize Sidebar" (`cpui.split-view.resize-sidebar`).
- Pointer area 24px across the sidebar's inner edge (WCAG 2.5.8). No line of its
  own: the sidebar pane's border is the visual divider; the focus ring is drawn
  on a 2px line at the edge, which forced colours keep. The browser's own outline around
  the 24px box is turned off. A press focuses the handle without a ring (browsers
  sometimes treat the first press after load as keyboard focus); the next key
  shows it.
- Keys follow gtk_paned_move_handle through the paned's shared helper: arrows
  1px, Ctrl+arrows and Page Up / Down 75px, moving the edge the way the arrow
  points on screen (mirrored in RTL and for a sidebar at the end). Home / End
  follow the APG Window Splitter: the sidebar's minimum / maximum width. Escape
  restores the width the handle had on focus; Enter accepts. Not ported: F8
  (GtkPaned's jump to the divider), which belongs to the paned's two children.
- While dragging, the overlay split view's column transition is dropped so the
  edge follows the pointer.
- 2.5.7 (dragging alternative): the keyboard and the `sidebarWidth` model, as
  for the paned.

## Consequences

A deliberate difference from libadwaita, opt-in. Apps that turn it on get a
sidebar width that no longer follows the window's width (only the min / max
limits and the collapse breakpoint); clearing `sidebarWidth` to `null` returns
to the fraction.
