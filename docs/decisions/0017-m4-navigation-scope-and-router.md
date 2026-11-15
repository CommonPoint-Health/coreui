# 0017 – M4 navigation: scope, router integration, app-owned pages

Date: 2026-11-15 · Status: proposed (needs maintainer review)

## Context

- The M4 navigation widgets (sidebar, view stack and switchers, tab view, navigation view, split views) hold
  pages. In GTK the widget owns its pages and items; in Angular the app's data (and the router) does.
- The inventory asks for a "router-aware option" on the view stack and "router integration" on the navigation
  view. `@angular/router` was not a dependency of the library.
- Some GTK features have no web counterpart or are out of the inventory's scope.

## Decision

1. `@angular/router` is a peer dependency of the library (it is part of Angular, CLAUDE.md §12). Only the
   `view-stack` and `navigation` entry points import it, and only touch `Router` when a page has a `link`.
2. Router integration is per page: `adw-view-stack-page` / `adw-navigation-page` take `link` (router commands or a
   URL). A view stack shows the page whose link is active and switching navigates; a navigation view's stack is
   the pages whose links are active (subset match), in page order, and push / pop navigate. The browser's Back
   button therefore pops. Uses `isActive()` (Angular 21.1+), not the deprecated `Router.isActive`.
3. Items and pages are declared in templates; the widgets read them as content children:
   - `adw-sidebar-item` / `adw-sidebar-section` are data (as GTK's AdwSidebarItem): the sidebar builds the rows.
   - Tab pages belong to the app: closing emits `closePage` (and the page's `closeRequest`); the app removes the
     page (GTK's close-page / close_page_finish). The view selects the neighbour when the selected page goes.
   - Navigation pages are the view's pool; `navigationStack` is a model of tags. Lazy content
     (`ng-template adwNavigationPageContent`) is created on push and destroyed on pop.
   - Page `name` / `tag` inputs are not `input.required`: a switcher or tab bar placed before its view reads them
     before the view's inputs are set.
4. Split view panes are marked `adwSplitSidebar` / `adwSplitContent`; the markers carry libadwaita's
   `.sidebar-pane` / `.content-pane` / `.overlay-pane` / `.end` classes and `inert` where the overlay covers.
5. Tabs: the close button is not focusable (GTK can-focus false) and not a nested control (axe
   nested-interactive); Delete / Backspace close (APG) and the tab is described with Terra's "removable" hint.
   Titles end with an ellipsis instead of GTK's fade, so the full text can be exposed and cut text is marked.
6. Not ported: sidebar context menus and drop targets, view switcher / tab drag-to-switch, the tab overview,
   thumbnails, tab grid, drag and drop, keyboard reordering and indicator icons, AdwViewSwitcherTitle
   (deprecated upstream), swipe gestures on navigation and split views, AdwIndicatorBin's mask.

## Consequences

Apps own their data and routes; the widgets never mutate them except through models and outputs. The header bar
(M4a) integrates through internal tokens (status.md, M4b › Convergence hooks).
