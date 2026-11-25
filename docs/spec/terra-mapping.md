# Phase 4 – Terra mapping

Every package in `terra-core-main/`, `terra-framework-main/` and
`terra-clinical-main/` and what happens to it. This was the Phase 2 plan; since
decision 0046 it is the starting draft for Phase 4 (Clinical UI), which runs
after Phases 2a, 2b and 3. Phase 4 re-reviews every row
(`phase-4-clinical-ui.md`) before anything is built.

Dispositions:

- **Adwaita** – an Adwaita widget covers it. Nothing to port. Where Terra has a
  behaviour the widget lacks and clinical apps need it, the row says either
  "fold in" (added to the Adwaita widget) or Adapt; the choice is made case by
  case (`phase-4-clinical-ui.md`).
- **Adapt** – last resort: a separate clinical widget that wraps or composes an
  Adwaita widget to add clinical behaviour. The row says why folding in is not
  the better fit.
- **Port** – a new Adwaita Clinical component, built only from Adwaita Clinical widgets,
  design values and mixins. Terra supplies the API shape, behaviour,
  accessibility and translation strings; never its styles.
- **Pattern** – an Angular service, directive or guard that keeps what the
  Terra package was for; the React structure is not copied.
- **Drop** – not needed in Angular or superseded.
- **Later** – out of scope for now.

Phase 4 component prefix is still `adw-` (one library, one prefix). Clinical
components live under the `adwaita-clinical/clinical/…` entry points.

## terra-core

| Package | Disposition | Target / notes |
|---|---|---|
| terra-action-footer | Adwaita | `AdwToolbarView` bottom bar / `AdwActionBar` |
| terra-action-header | Adwaita | `AdwHeaderBar` / `AdwToolbar` |
| terra-alert | Port | `AdwAlert`: inline notification built on banner/card styling. Keep Terra's types (alert, error, warning, unsatisfied, unverified, advisory, info, success, custom), dismiss and action. Map colours to `--error-*`, `--warning-*`, `--success-*`, `--accent-*` |
| terra-arrange | Drop | CSS flexbox |
| terra-avatar | Adwaita | `AdwAvatar` |
| terra-badge | Adwaita | `AdwBadge` (Phase 2a, decision 0051); Phase 4 checks Terra's sizes and intents against it |
| terra-base | Drop | global styles come from `adw.core` |
| terra-breakpoints | Pattern | `BreakpointService` (Phase 1); publish Terra's named sizes as optional presets |
| terra-button | Adwaita | `AdwButton`. Variant map: emphasis → `suggested`, ghost / de-emphasis → `flat`, neutral → default; add `destructive`; drop utility, action |
| terra-button-group | Adwaita | `adwLinked` buttons or `AdwToggleGroup` |
| terra-card | Adwaita | `.card` / `AdwCard` |
| terra-cell-grid | Drop | CSS grid |
| terra-content-container | Adwaita | `AdwToolbarView` |
| terra-core-docs | Drop | |
| terra-demographics-banner | Port (clinical) | `AdwDemographicsBanner` |
| terra-dialog | Adwaita | `AdwDialog` |
| terra-divider | Adwaita | `AdwSeparator` (labelled divider variant folded in) |
| terra-docs | Drop | |
| terra-dropdown-button | Adwaita | `AdwSplitButton` / `AdwMenuButton` |
| terra-dynamic-grid | Drop | CSS grid |
| terra-form-checkbox | Adwaita | `AdwCheck` |
| terra-form-field | Adwaita | `AdwFormField` (Phase 2a, decision 0051): label, required marker, help text, error text, `aria-describedby` wiring, works with any Angular form control |
| terra-form-fieldset | Adwaita | `AdwFieldset` (Phase 2a, decision 0051) |
| terra-form-input | Adwaita | `AdwEntry` |
| terra-form-radio | Adwaita | `AdwCheck` (radio) |
| terra-form-select | Adwaita | `AdwDropdown` / `AdwComboRow` (search); multi-select is `AdwMultiCombo` (Phase 2a, decision 0051) |
| terra-form-textarea | Adwaita | `AdwTextArea` |
| terra-grid | Drop | CSS grid |
| terra-heading | Adwaita | typography classes |
| terra-html-table | Port | `table[adw-table]` styles from column view, for static tables |
| terra-hyperlink | Adwaita | `AdwLink` / `AdwIconLink` (Phase 2a, decision 0051); Terra's external / document / audio / video / image icons become `AdwIconLink` options |
| terra-i18n | Pattern | `$localize` with Terra's locales; locale data registration helper |
| terra-icon | Adwaita | Adwaita icon font. Cerner icons: Later |
| terra-image | Later | |
| terra-list | Adwaita | `AdwBoxedList` / `AdwListBox`; fold in Terra's single/multi-select list semantics |
| terra-mixins | Drop | |
| terra-outline-view-table | Port | tree table on `AdwColumnView` + tree expander |
| terra-overlay | Pattern | loading/blocking overlay directive using `AdwSpinner` + CDK overlay |
| terra-paginator | Adwaita | `AdwPaginator` (Phase 2a, decision 0051) |
| terra-profile-image | Adwaita | `AdwAvatar` (image) |
| terra-progress-bar | Adwaita | `AdwProgressBar` |
| terra-responsive-element | Pattern | `BreakpointService` / `adwBreakpoint` |
| terra-scroll | Drop | |
| terra-search-field | Adwaita | `AdwSearchEntry` |
| terra-section-header | Adwaita | `AdwPreferencesGroup` title / `.heading` |
| terra-show-hide | Adwaita | `AdwExpander` |
| terra-signature | Later | |
| terra-spacer | Drop | layout uses the `--ac-spacing` multiples |
| terra-status | Port | `AdwStatusIndicator`: coloured edge on cards/rows for clinical status |
| terra-status-view | Adwaita | `AdwStatusPage` |
| terra-switch | Adwaita | `AdwSwitch` / `AdwSwitchRow` |
| terra-tag | Adwaita | `AdwChip` (Phase 2a, decision 0051: clickable / removable) |
| terra-text | Adwaita | typography classes |
| terra-toggle | Adwaita | `AdwExpander` / revealer |
| terra-toggle-button | Adwaita | `AdwToggleButton` |
| terra-toggle-section-header | Adwaita | `AdwExpanderRow` |
| terra-toolbar | Adwaita | `AdwToolbar` |
| terra-visually-hidden-text | Pattern | `.visually-hidden` utility + CDK `LiveAnnouncer` |

## terra-framework

| Package | Disposition | Target / notes |
|---|---|---|
| terra-abstract-modal | Pattern | CDK dialog under `AdwDialogService` |
| terra-aggregator | Drop | React-specific focus/disclosure coordination |
| terra-application-header-layout, -layout, -links, -menu-layout, -name, -navigation, -utility | Port | one `AdwAppShell`: header bar + navigation split view + sidebar, primary navigation items, utility/user menu, notification count; router-driven. Keep the useful navigation model, not the seven packages |
| terra-brand-footer | Later | |
| terra-collapsible-menu-view | Port | `AdwOverflowToolbar`: toolbar items collapse into a menu button as width shrinks |
| terra-compact-interactive-list | Later | |
| terra-data-grid | Port | `AdwDataGrid`: the largest Phase 4 item. Built on `AdwColumnView`; keyboard grid navigation, pinned columns, column resize, row/column selection, compact density |
| terra-date-input | Port | `AdwDateInput` (segmented, locale order from `Intl`) |
| terra-date-picker | Adwaita | `AdwDateEntry` (Phase 2a, decision 0051: entry + `AdwCalendar` in a popover, unavailable dates disabled). Phase 4 checks `@date-fns/tz` needs |
| terra-date-time-picker | Adwaita | `AdwDateTimeEntry` (Phase 2a, decision 0051: date entry + time entry, optional `timeZone`) |
| terra-dialog-modal | Drop | deprecated upstream; `AdwDialog` |
| terra-disclosure-manager | Pattern | `DisclosureService`: open detail content in a dialog, side panel or navigation page with one API |
| terra-embedded-content-consumer | Drop | Cerner xfc iframe embedding |
| terra-file-path | Adwaita | `AdwBreadcrumbs` (Phase 2a, decision 0051) |
| terra-folder-tree | Adwaita | `AdwColumnView` with `tree` and one column (decision 0051 recipe) |
| terra-form-validation | Drop | Angular forms |
| terra-framework-docs | Drop | |
| terra-hookshot | Pattern | CDK overlay positioning (used inside popover/tooltip) |
| terra-infinite-list | Drop | deprecated upstream; CDK virtual scroll where needed |
| terra-layout | Pattern | `AdwAppShell` |
| terra-menu | Adwaita | `AdwPopoverMenu` |
| terra-modal-manager | Pattern | `AdwDialogService` |
| terra-navigation-layout | Pattern | Angular router |
| terra-navigation-prompt | Pattern | unsaved-changes guard (`CanDeactivate`) + `AdwAlertDialog` prompt; also `beforeunload` |
| terra-navigation-side-menu | Adwaita | `AdwNavigationView` / `AdwSidebar` |
| terra-notification-dialog | Adwaita | `AdwAlertDialog`; fold in Terra's variants (alert, error, warning, info, success, custom) as heading icon + response appearance |
| terra-pills | Port | `AdwPillGroup` (filter pills, collapse to "+N" when narrow) |
| terra-popup | Adwaita | `AdwPopover` |
| terra-slide-group | Adwaita | `AdwNavigationView` |
| terra-slide-panel | Adwaita | `AdwOverlaySplitView` |
| terra-slide-panel-manager | Pattern | `DisclosureService` (panel target) |
| terra-slider | Adwaita | `AdwScale` |
| terra-table | Port | `AdwTable`: semantic table on column-view styles (sorting, selectable rows, sections), lighter than the data grid |
| terra-tabs | Adwaita | `AdwViewSwitcher` + `AdwViewStack`, or `AdwTabBar` |
| terra-theme-context, -properties, -provider | Pattern | `ThemeService` / `DensityService`. Terra themes: see "Terra themes" below |
| terra-time-input | Adwaita | `AdwTimeEntry` (Phase 2a, decision 0051: 12 / 24 h from the locale, unavailable times disabled) |

## terra-clinical

| Package | Disposition | Target / notes |
|---|---|---|
| terra-clinical-data-grid | Port | merged into `AdwDataGrid` |
| terra-clinical-detail-view | Port | `AdwClinicalDetailView` |
| terra-clinical-header | Adwaita | `AdwHeaderBar` / `AdwToolbar` |
| terra-clinical-item-display | Port | `AdwItemDisplay` |
| terra-clinical-item-view | Port | `AdwItemView` |
| terra-clinical-label-value-view | Port | `AdwLabelValue` |
| terra-clinical-onset-picker | Port | `AdwOnsetPicker` (precision: age / year / month / date; on date pickers) |
| terra-clinical-result | Port | `AdwResult` (value, unit, interpretation flag, status) |

## carbon-graphs

Phase 5 (`phase-5-charts.md`).

## Terra themes

Terra's `orion-fusion` and `clinical-lowlight` themes are dropped: not ported,
not reviewed (CLAUDE.md §14). Adwaita's light / dark / high contrast replace them.
