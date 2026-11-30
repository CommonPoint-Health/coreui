# 0016 – M4 navigation: idiomatic Angular architecture, router integration, and app-owned state

Date: 2026-11-15 · Status: accepted (maintainer)

## Context

- The M4 navigation widgets (`sidebar`, `view-stack` + switchers, `tab-view`, `navigation-view`, `split-views`) manage page collections and view states. In GTK, widgets own their child items and internal state; in idiomatic Angular, applications own their data models, state is synchronized via Signals (`model()`), and navigation delegates to `@angular/router` or `<router-outlet>`.
- The inventory requires a "router-aware option" on the view stack and "router integration" on the navigation view. `@angular/router` was previously absent from the library's dependencies.
- Several upstream GTK features have no clean web counterpart, conflict with web accessibility standards, or fall outside the M4 inventory scope.

## Decision

1. **Dependencies & Tree-Shaking (`@angular/router`):**
   - Add `@angular/router` as an optional peer dependency (`CLAUDE.md §12`).
   - All components must be standalone with minimal, explicit imports.
   - Restrict `@angular/router` imports strictly to the `view-stack` and `navigation` entry points. Router logic must remain completely dormant (zero router injections/subscriptions triggered) unless a page explicitly binds a `link` or uses a router outlet.

2. **Idiomatic Router Integration:**
   - **Native Directives & Outlets:** Support standard Angular routing patterns first—allow pages/tabs to compose with `routerLink` / `routerLinkActive` and `<router-outlet>` where the app manages the route tree directly.
   - **Declarative `link` Binding:** For convenience, `cpui-view-stack-page` and `cpui-navigation-page` accept an optional `link` input (`string | any[]` matching `Router.createUrlTree` commands).
   - **View Stack Synchronization:** When `link` is provided, the view stack derives the active page from router state using `isActive()` (Angular 21.1+ signal/function API—never the deprecated `Router.isActive` method). Activating a tab/page triggers `router.navigate()`.
   - **Navigation View Stack Synchronization:** The active stack is computed as the ordered subset of pages whose `link` matches the current URL (`isActive()`). Pushing or popping navigates via `Router`, ensuring native browser Back/Forward buttons automatically pop/push the stack.

3. **Signal-First State & Content Queries (`contentChildren`, `model()`):**
   - **Content Queries:** Read child items and pages exclusively via signal-based `contentChildren()` queries rather than legacy `@ContentChildren` / `QueryList` or `ngAfterContentInit` hooks. Derive switcher tabs, sidebar rows, and active views via `computed()`.
   - **Two-Way State Models:** Use Angular `model()` inputs (e.g., `activePage = model<string>()`, `navigationStack = model<string[]>([])`) so apps can bind state idiomatically (`[(activePage)]`) while retaining single-source-of-truth ownership.
   - **Sidebar Items:** `cpui-sidebar-item` and `cpui-sidebar-section` act as declarative configuration directives/components; `cpui-sidebar` queries them via `contentChildren()` and renders the row DOM.
   - **App-Owned Tab Lifecycle:** `cpui-tab-view` never mutates the app's tab array. Closing a tab emits `closePage` (and `closeRequest` on the page); the app removes the item from its data source. When the active tab is removed, the view automatically selects an adjacent neighbor.
   - **Lazy Navigation Pool:** `cpui-navigation-page` elements form the view's declarative pool. Page bodies wrapped in `ng-template[cpuiNavigationPageContent]` are instantiated lazily via `NgTemplateOutlet` / `ViewContainerRef` on push and destroyed on pop.
   - **Safe Input Timing:** Page `name` and `tag` inputs use standard `input<string>()` (never `input.required()`). Switchers or tab bars placed before the view in template order must safely handle `undefined` identifiers during initial render passes until signals settle.

4. **Split View Structural Directives:**
   - Mark split view panes with attribute directives `cpuiSplitSidebar` and `cpuiSplitContent`.
   - These directives bind host classes (`.sidebar-pane`, `.content-pane`, `.overlay-pane`, `.end`) and toggle the native HTML `inert` attribute on covered content when in overlay mode.

5. **Tab Accessibility & Truncation (APG / Axe Compliance):**
   - Tab close buttons must be excluded from the tab order (`tabindex="-1"`, matching GTK `can-focus: false`) and structured to avoid `nested-interactive` axe violations.
   - Support `Delete` and `Backspace` keys on focused removable tabs per WAI-ARIA APG patterns, exposing Terra's `"removable"` accessible description/hint.
   - Truncate overflowing tab titles with CSS `text-overflow: ellipsis` rather than GTK's gradient fade mask so screen readers and hover/tooltip mechanisms preserve access to the full string.

6. **Explicitly Out of Scope (Not Ported):**
   - Sidebar context menus and drag-and-drop targets.
   - View switcher / tab drag-to-switch, tab overview, thumbnails, tab grid, drag-and-drop, keyboard tab reordering, and indicator icons.
   - `CpuiViewSwitcherTitle` (deprecated upstream).
   - Swipe gestures on navigation and split views.
   - `CpuiIndicatorBin` masks.

## Consequences

- **Unidirectional & Reactive Data Flow:** Applications own all collections and routing trees. Components communicate state changes strictly through `model()` updates, signal outputs, and router navigation.
- **Zero-Overhead Non-Router Usage:** Apps using `cpui-view-stack` or `cpui-navigation-view` purely with local signal state (`[(activePage)]` / `[(navigationStack)]`) incur zero router coupling.
- **Header Bar Integration:** `M4a` header bars will integrate with navigation state via internal DI tokens (`status.md`, `M4b › Convergence hooks`) rather than tight component coupling.

## Implementation notes

- 2026-11-15 (maintainer): the view stack's two-way model is `activePage` (`[(activePage)]`), as in this
  decision, not libadwaita's `visible-child-name`. A deliberate exception to keeping Adwaita's names
  (CLAUDE.md §2); the docs comment cites the GTK property. `navigationStack` matches libadwaita already.
