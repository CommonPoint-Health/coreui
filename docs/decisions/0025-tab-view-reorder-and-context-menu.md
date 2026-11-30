# 0025 – Tab view: app-owned reordering, closing several pages, and the context menu

Date: 2026-11-15 · Status: accepted

## Context

M6 (D2) adds libadwaita's `adw_tab_view_reorder_page` (and backward / forward / first / last) with
`::page-reordered`, `close_other_pages` / `close_pages_before` / `close_pages_after`, and the tab context menu
(`CpuiTabView:menu-model`, `::setup-menu`; adw-tab-view.c L2782, L3906, L4447–4610, adw-tab-box.c L2835–2896).
Decision 0016 makes the app own the pages: `cpui-tab-view` never changes the app's list.

## Decision

1. **Reordering is a request, like closing.** `reorderPage(page, position)` and the four helpers check
   libadwaita's rule (pinned pages stay before the others; a pinned page moves only among pinned pages, an
   unpinned one only after them) and emit `pageReordered` with `{ page, previousPosition, position, order }`.
   Positions count pinned pages first, as the tab bar shows them; `order` is every page's name in the new
   order, so the app can sort its list whatever order it keeps pinned items in. They return false when the
   move breaks the rule or changes nothing. Until the app applies the order, the tabs do not move; a second
   call before that works from the old order.
2. **Closing several pages** asks for each page in turn through `close()`, from the end as libadwaita does,
   so `closePage` / `closeRequest` fire once per page and pinned pages are skipped (as user closing skips them).
3. **Context menu: an `CpuiPopoverMenu` as `menuModel`.** The tab view takes the menu entry point's
   `cpui-popover-menu` (a type-only import: no runtime dependency, and `menu` does not depend on `tab-view`).
   A right click on a tab (`contextmenu`), Shift+F10 or the Menu key open it under the tab, without an arrow
   and start-aligned (adw-tab-box.c). `setupMenu` emits the page before the menu opens and null after it
   closed; `menuPage()` holds the page meanwhile, so items act on it. Without a menu the browser's own context
   menu is left alone. Tabs get no `aria-haspopup`: activating a tab selects it, it does not open the menu.
4. Keyboard reordering (Ctrl+Shift+Page Up / Down, Home / End) stays out of scope (decision 0016); the
   programmatic API makes it easy for apps to add. *Superseded by decision 0040: the tab bar
   now has GTK's reorder keys and drag and drop.*

## Consequences

Apps handle `pageReordered` (one line: sort by `order`), as they handle `closePage`. The "Context menu and
reordering" story shows a libadwaita-demo-style menu.
