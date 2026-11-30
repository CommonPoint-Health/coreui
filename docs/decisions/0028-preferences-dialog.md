# 0028 – Preferences dialog: its own entry point, pages moved in, rows found through DI

Date: 2026-11-22 · Status: proposed (M6 Domain E)

## Context

CpuiPreferencesDialog (adw-preferences-dialog.c / .ui) is an CpuiDialog holding a toast overlay, a
navigation view for subpages, and a toolbar view with an CpuiViewStack of CpuiPreferencesPage
children, view switchers in the header bar and a bottom bar, and a search over every page's rows.
The inventory proposed the `preferences` entry point. Three things do not carry over directly:

- `view-stack` already depends on `preferences` (through `sidebar`), so a dialog in `preferences`
  that uses the view stack would make the entry points import each other.
- The pages are the dialog's children, but the view stack and its pages live in the dialog's own
  template. Angular resolves a projected element's injector and content queries where it is
  written, so a page written inside `cpui-preferences-dialog` cannot be an `cpui-view-stack-page`
  of a stack inside it.
- libadwaita finds the rows to search by walking the widget tree (adw_preferences_page_get_rows).
  Rows inside a component on the page (e.g. `cpui-appearance-settings`) are in that component's
  view, which content queries do not reach.

## Decision

- **Entry point `preferences-dialog`** (`CpuiPreferencesDialog`, `CpuiPreferencesSubpage`, harness in
  `preferences-dialog/testing`). `preferences` keeps pages and groups and gains `name` and
  `iconName` on the page.
- **Pages are moved, not projected per page.** The dialog projects its pages into a hidden pool and,
  after each render, moves each page's element into the view stack page made for it (the same
  element, so its state and Angular bindings stay). CDK `DomPortal` was tried first; it requires the
  element to have a parent when it attaches, which a page inside an `@if` does not have yet.
- **Rows register with their page.** `CpuiPreferencesPage` provides an internal `CPUI_ROW_REGISTRY`
  (defined in `list`); every row injects it optionally and registers itself. Element injectors
  reach it from a component's view, so rows in `cpui-appearance-settings` are found. Search uses rows
  whose list is an `CpuiPreferencesGroup` (not rows nested in expander rows, as libadwaita), skips
  rows hidden on the page, and orders them by document position. `searchText()` gives the title,
  and the subtitle only for action rows (not expander rows), as filter_search_results does.
- **Subpages are templates.** `<ng-template cpuiPreferencesSubpage="tag" title="…">` is shown in a
  navigation page of the dialog's own navigation view when pushed (`pushSubpage(tag)`). The template
  directive provides `CPUI_HEADER_BAR_CONTEXT` forwarding to that page, so header bars written in it
  get the back and close buttons. libadwaita pushes widget instances; a template keeps the subpage
  lazy and fresh each time, like `cpuiNavigationPageContent`.
- **The breakpoint** is evaluated on the dialog's measured width (ResizeObserver) with libadwaita's
  numbers: narrow at or below max(110pt × pages, 400px). The general container breakpoint
  (`CpuiBreakpointBin`) comes later in this domain and does not change this.
- **Content is lazy** (`cpuiDialogContent`): the toast overlay exists only while the dialog is open,
  so `CpuiToastService` does not send app toasts into a closed dialog. `addToast()` returns null then.
- Not ported: `use-markup` / `use-underline` handling in search (neither exists here).
