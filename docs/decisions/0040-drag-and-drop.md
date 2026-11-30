# 0040 – Drag and drop: CDK for moving items, HTML drag and drop for content, an alternative for every drag

Date: 2026-11-22 · Status: proposed (M6 Domain F)

## Context

M6 Domain F adds drag and drop wherever upstream supports it (`docs/spec/phase-1-gap-closure.md`):
tab bar reordering (adw-tab-box.c), column view rows and column headers (gtkcolumnview.c, `button.dnd`),
colour swatches (gtkcolorswatch.c), and drops on list and sidebar rows (gtk_list_box_drag_highlight_row,
adw_sidebar_setup_drop_target). Decision 0041 names `@angular/cdk/drag-drop` for this; decision 0016 makes
the app own every collection, so a drag can only ask for a move. GTK has one drag and drop system, typed
by GType; the web has two layers that do different jobs.

WCAG 2.2 SC 2.5.7 (Dragging Movements, AA) asks for a single-pointer way to do anything a drag does,
without dragging; SC 2.1.1 asks for a keyboard way.

The maintainer chose (2026-11-22): list and sidebar rows are drop targets only, as upstream (no row
reordering); tabs move within a bar and between tab bars on the page, not into a new window.

## Decision

- **Moving items within or between lists: `@angular/cdk/drag-drop`.** The tab bar, column view rows
  and column view headers use `cdkDropList` / `cdkDrag` (sorting, placeholder, preview, auto-scroll,
  touch and mouse through pointer events). On drop the widget calls the same request method its keyboard
  and menu paths call (`reorderPage()`, `moveRow()`, `moveColumn()`), which emits the request; the app
  applies it. CDK's preview and placeholder are styled as GTK's `dnd tab` / `button.dnd`.
- **Transferring content: native HTML drag and drop.** Colours, files and text dropped on swatches,
  sidebar items, list rows and tabs use `draggable`, `dragover` / `drop` and `DataTransfer`, because CDK
  cannot take drops from other apps or windows and GTK's GdkDrop is typed content, like a MIME type.
  One directive does the bookkeeping: `CpuiDropTarget` (`[cpuiDropTarget]`, root entry point) accepts
  listed MIME types, sets `dropEffect`, counts enter / leave across children and emits `dropped`; it can
  also activate the hovered item after a delay (GTK's 500 ms `drag-motion-activate` / `DROP_SWITCH_TIMEOUT`).
- **`[data-drop-active]` replaces `:drop(active)`** (inventory, Excluded). The generic rule from
  `_common.scss` (border and 1px inset ring in `$drop_target_color`) is in the `cpui.base` layer, so the
  widget exceptions upstream has (in `cpui.components`) override it; forced colours use a `Highlight` outline.
- **Every drag has a keyboard and a single-pointer alternative**, calling the same method:

  | Drag | Keyboard | Without dragging |
  |---|---|---|
  | Tab within its bar | on the tab: Shift+←/→ (mirrored in RTL), Shift+Page Up/Down, Shift+Home/End; anywhere in the view: Ctrl+Shift+Page Up/Down/Home/End (adw-tab-box.c, adw-tab-view.c) | `reorderBackward()` … from the tab context menu |
  | Tab to another bar | none upstream | an app menu item calling `transferPage()` |
  | Column view row | Ctrl+Shift+↑/↓/Home/End on the row (Shift alone extends the selection) | `moveRow()` from a row menu |
  | Column header | Ctrl+Shift+←/→ on the header (mirrored in RTL) | `moveColumn()` from a header menu |
  | Column width | ←/→ on the resize handle (Shift: larger steps), Home / End | double click resets; a header menu can call `width.set()` |
  | Colour onto a custom swatch | "Customize" (Enter / Space on the selected swatch, Shift+F10) and the editor | the "Customize" context menu |
  | Content onto sidebar / list rows | content-specific; the app offers paste or a button | the same |

- **Context menus share `[cpuiContextMenu]`** (menu entry point): right click (also the long press that
  touch browsers turn into `contextmenu`), Shift+F10 and the Menu key open an `CpuiPopoverMenu` under
  the host. The tab bar keeps its own wiring (decision 0025): it imports the menu type only, so
  `tab-view` has no runtime dependency on `menu`.
- **Not ported:** detaching a tab into a new window (`adw_tab_view_create_window`), drag and drop between
  tab overview thumbnails (the overview's thumbnails are static copies, decision 0037; its keyboard and
  the tab bar cover reordering), GTK's drag icon animations beyond CDK's, row reordering in lists and
  sidebars (not upstream).

## Consequences

Apps handle one more request per widget (`pageTransferred`, `rowReordered`, `columnsReordered`), as they
already handle `pageReordered`. CDK drag-drop and scrolling become dependencies of the `tab-view`,
`column-view` and `layout` entry points; both are part of `@angular/cdk`, already a peer dependency.
Decision 0025 point 4 (no keyboard reordering) is superseded by the table above.
