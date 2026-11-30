# 0057 – Paginator

Date: 2026-11-26 · Status: proposed

## Context

Decision 0051 accepted `CpuiPaginator`; GNOME has no paginator. Design: the Phase 2a
`paginator` mockup (decision 0053); API shape after Terra's `terra-paginator`.

## Decision

- `cpui-paginator` built from flat `cpui-button`s, an `cpui-dropdown` and caption text; the page
  buttons sit in a `nav` landmark ("Pages"). The current page has `aria-current="page"` and the
  suggested-action fill (Highlight under forced colours). Page changes are announced politely
  through the CDK `LiveAnnouncer` ("Page 3 of 13").
- `page` (1-based, as Terra and the mockup) and `pageSize` are `model()`s. `length` is an input,
  not a model as the inventory row proposed: the paginator never changes it.
- Page items: the first and last page, the current page and its neighbours, `…` for gaps; a gap
  never hides a single page (that page shows instead). Exported as `pageItems()`.
- `compact` shows previous, "Page n of m" and next. It is an input, not automatic, so apps
  choose it with their own breakpoint (`BreakpointService`, `cpuiBreakpoint`).
- Changing the page size keeps the first row of the current page in view. When previous or next
  becomes disabled under focus, focus moves to the current page (or the other arrow).
