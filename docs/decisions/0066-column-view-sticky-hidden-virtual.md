# 0066 – Column view: sticky columns, hidden columns, virtual scrolling, loading

Date: 2026-11-27 · Status: proposed

## Context

Phase 2a Domain B accepted sticky header and columns, hidden columns and virtual scrolling for
the column view (decision 0051); Domain A asked whether the column view and grid view should take
a `loading` state directly (decision 0058). Design: the Phase 2a `column-view` mockup (decision
0053). GTK has `GtkColumnViewColumn:visible` and renders only the rows in view; it has no sticky
columns, and libadwaita's `_column-view.scss` has no rules for them.

## Decision

- **Sticky header and columns are the CDK's.** `CpuiColumnView` is a CDK table, so
  `*cdkHeaderRowDef="cols; sticky: true"` and `cdkColumnDef sticky` / `stickyEnd` already pin
  them. Only styles are new: pinned body cells paint the view background under the row's state
  colour (`--cpui-column-view-row-color`, set with each state's background), and the pinned group's
  edge cell gets a 1 px `--border-color` line (`CanvasText` under forced colours). CDK names the
  edge cell by its physical side, already flipped in RTL, so `:dir()` maps it to the logical edge.
- **Hidden columns: `[(hiddenColumns)]`** (ids) on the column view, applied by the app with
  `view.visibleColumns(cols)` in `cdkHeaderRowDef` / `cdkRowDef` (the CDK takes column lists from
  the row definitions; the method returns the same array while nothing changes). The first column
  always stays, as in the mockup. `isColumnVisible()` / `setColumnVisible()` serve other UIs.
- **`cpui-column-view-columns`**: a "Columns" menu button (`cpui-menu-button` + check items) for a
  column view (`[for]`, `[columns]` with `id`, `title`, optional `hideable: false`); the first
  column's item is checked and disabled. Choosing an item closes the menu, as GTK's menus do
  (the mockup's demo keeps it open; the toolkit's menus don't).
- **Virtual scrolling: CDK 22's own table support.** A CdkTable inside a
  `cdk-virtual-scroll-viewport` renders only the rows in view. `cpuiColumnViewScroll` on the
  viewport provides a `FixedSizeVirtualScrollStrategy` whose row height is the first rendered
  row's, measured again when the rows resize (density, font), or `rowHeight`. Own code because
  CDK's `itemSize` is a fixed number. With virtual scrolling the column view sets `aria-rowcount`
  and each row's `aria-rowindex` (as the grid view does), Up / Down / Home / End / Page keys move
  by data index and scroll the target in, and range selection and Ctrl+A use the data (`cpuiRow`
  must be the data item). The selection anchor is a value, not a row, since rows are reused.
  Not with `reorderableRows` or `when` row definitions (CDK refuses them).
- **`loading`** on the column view: `loadingRows` (5) placeholder rows of `cpui-skeleton` lines,
  one per shown column, stand under the real headers in place of the data rows and the "no data"
  row; the table is `aria-busy`. On the grid view: `loadingRows` (3) rows of `.skeleton.card` tiles
  in its columns, as tall as the items (or square to `minColumnWidth` before any are measured), the
  grid `aria-busy`. Both leave the single "Loading…" announcement to the app (decision 0058).

## Consequences

- Phase 3 documents a column view in a scroll container with sticky columns and the Columns menu.
- Tables with rows of different heights keep the browser's normal scrolling; virtual scrolling
  expects one-line rows.
