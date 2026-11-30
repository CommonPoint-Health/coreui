# 0015 – Paned divider: percentage value, 24px pointer area, GTK's key steps

Date: 2026-11-15 · Status: accepted

## Context

GtkPaned exposes its handle as an accessible range in pixels (min 0, max the
largest position) and gives a 1px handle 6px of extra pointer area on each side
(HANDLE_EXTRA_SIZE). The APG Window Splitter pattern describes the value as
the primary pane's size, usually 0–100. WCAG 2.2 AA asks for 24 × 24px
targets (2.5.8) and a single-pointer alternative to dragging (2.5.7).

## Decision

- The divider is `role=separator`, focusable, with `aria-valuenow` the start
  pane's share in percent (0–100), `aria-valuetext` with the percentage and the
  pixels, and `aria-controls` the start pane. Its name is `label`, default
  "Resize Panes" (`cpui.paned.handle`).
- The pointer area is 24px across the divider (GTK: 13px for a 1px handle).
- Keys follow gtk_paned_move_handle: 1px per arrow, 75px with Ctrl or Page Up /
  Down, Home / End to the limits, Escape back to the position at focus, F8 from
  a child to the divider. The 1px step is GTK's; Ctrl / Page keys give
  practical steps.
- For 2.5.7 the paned offers the keyboard and the `position` model; an app that
  needs a single-pointer alternative adds a control that sets `position` (or
  collapses a pane). The paned has no built-in collapse.

## Consequences

Screen readers announce a share rather than a pixel count. A built-in collapse
toggle (APG's Enter) can be added later without changing the API.
