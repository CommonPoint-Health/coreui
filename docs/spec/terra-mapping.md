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
- **Port** – a new CommonPoint Health CoreUI component, built only from CommonPoint Health CoreUI widgets,
  design values and mixins. Terra supplies the API shape, behaviour,
  accessibility and translation strings; never its styles.
- **Pattern** – an Angular service, directive or guard that keeps what the
  Terra package was for; the React structure is not copied.
- **Drop** – not needed in Angular or superseded.
- **Later** – out of scope for now.

Phase 4 component prefix is still `cpui-` (one library, one prefix). Clinical
components live under the `commonpoint-health-coreui/clinical/…` entry points.

## terra-core

| Package | Disposition | Target / notes |
|---|---|---|
| terra-action-footer | Adwaita | `CpuiToolbarView` bottom bar / `CpuiActionBar` |
| terra-action-header | Adwaita | `CpuiHeaderBar` / `CpuiToolbar` |
| terra-alert | Port | `CpuiAlert`: inline notification built on banner/card styling. Keep Terra's types (alert, error, warning, unsatisfied, unverified, advisory, info, success, custom), dismiss and action. Map colours to `--error-*`, `--warning-*`, `--success-*`, `--accent-*` |
| terra-arrange | Drop | CSS flexbox |
| terra-avatar | Adwaita | `CpuiAvatar` |
| terra-badge | Adwaita | `CpuiBadge` (Phase 2a, decision 0051); Phase 4 checks Terra's sizes and intents against it |
| terra-base | Drop | global styles come from `cpui.core` |
| terra-breakpoints | Pattern | `BreakpointService` (Phase 1); publish Terra's named sizes as optional presets |
| terra-button | Adwaita | `CpuiButton`. Variant map: emphasis → `suggested`, ghost / de-emphasis → `flat`, neutral → default; add `destructive`; drop utility, action |
| terra-button-group | Adwaita | `cpuiLinked` buttons or `CpuiToggleGroup` |
| terra-card | Adwaita | `.card` / `CpuiCard` |
| terra-cell-grid | Drop | CSS grid |
| terra-content-container | Adwaita | `CpuiToolbarView` |
| terra-core-docs | Drop | |
| terra-demographics-banner | Port (clinical) | `CpuiDemographicsBanner` |
| terra-dialog | Adwaita | `CpuiDialog` |
| terra-divider | Adwaita | `CpuiSeparator` (labelled divider variant folded in) |
| terra-docs | Drop | |
| terra-dropdown-button | Adwaita | `CpuiSplitButton` / `CpuiMenuButton` |
| terra-dynamic-grid | Drop | CSS grid |
| terra-form-checkbox | Adwaita | `CpuiCheck` |
| terra-form-field | Adwaita | `CpuiFormField` (Phase 2a, decision 0051): label, required marker, help text, error text, `aria-describedby` wiring, works with any Angular form control |
| terra-form-fieldset | Adwaita | `CpuiFieldset` (Phase 2a, decision 0051) |
| terra-form-input | Adwaita | `CpuiEntry` |
| terra-form-radio | Adwaita | `CpuiCheck` (radio) |
| terra-form-select | Adwaita | `CpuiDropdown` / `CpuiComboRow` (search); multi-select is `CpuiMultiCombo` (Phase 2a, decision 0051) |
| terra-form-textarea | Adwaita | `CpuiTextArea` |
| terra-grid | Drop | CSS grid |
| terra-heading | Adwaita | typography classes |
| terra-html-table | Port | `table[cpui-table]` styles from column view, for static tables |
| terra-hyperlink | Adwaita | `CpuiLink` / `CpuiIconLink` (Phase 2a, decision 0051); Terra's external / document / audio / video / image icons become `CpuiIconLink` options |
| terra-i18n | Pattern | `$localize` with Terra's locales; locale data registration helper |
| terra-icon | Adwaita | Adwaita icon font. Cerner icons: Later |
| terra-image | Later | |
| terra-list | Adwaita | `CpuiBoxedList` / `CpuiListBox`; fold in Terra's single/multi-select list semantics |
| terra-mixins | Drop | |
| terra-outline-view-table | Port | tree table on `CpuiColumnView` + tree expander |
| terra-overlay | Pattern | loading/blocking overlay directive using `CpuiSpinner` + CDK overlay |
| terra-paginator | Adwaita | `CpuiPaginator` (Phase 2a, decision 0051) |
| terra-profile-image | Adwaita | `CpuiAvatar` (image) |
| terra-progress-bar | Adwaita | `CpuiProgressBar` |
| terra-responsive-element | Pattern | `BreakpointService` / `cpuiBreakpoint` |
| terra-scroll | Drop | |
| terra-search-field | Adwaita | `CpuiSearchEntry` |
| terra-section-header | Adwaita | `CpuiPreferencesGroup` title / `.heading` |
| terra-show-hide | Adwaita | `CpuiExpander` |
| terra-signature | Later | |
| terra-spacer | Drop | layout uses the `--cpui-spacing` multiples |
| terra-status | Port | `CpuiStatusIndicator`: coloured edge on cards/rows for clinical status |
| terra-status-view | Adwaita | `CpuiStatusPage` |
| terra-switch | Adwaita | `CpuiSwitch` / `CpuiSwitchRow` |
| terra-tag | Adwaita | `CpuiChip` (Phase 2a, decision 0051: clickable / removable) |
| terra-text | Adwaita | typography classes |
| terra-toggle | Adwaita | `CpuiExpander` / revealer |
| terra-toggle-button | Adwaita | `CpuiToggleButton` |
| terra-toggle-section-header | Adwaita | `CpuiExpanderRow` |
| terra-toolbar | Adwaita | `CpuiToolbar` |
| terra-visually-hidden-text | Pattern | `.visually-hidden` utility + CDK `LiveAnnouncer` |

## terra-framework

| Package | Disposition | Target / notes |
|---|---|---|
| terra-abstract-modal | Pattern | CDK dialog under `CpuiDialogService` |
| terra-aggregator | Drop | React-specific focus/disclosure coordination |
| terra-application-header-layout, -layout, -links, -menu-layout, -name, -navigation, -utility | Port | one `CpuiAppShell`: header bar + navigation split view + sidebar, primary navigation items, utility/user menu, notification count; router-driven. Keep the useful navigation model, not the seven packages |
| terra-brand-footer | Later | |
| terra-collapsible-menu-view | Port | `CpuiOverflowToolbar`: toolbar items collapse into a menu button as width shrinks |
| terra-compact-interactive-list | Later | |
| terra-data-grid | Port | `CpuiDataGrid`: the largest Phase 4 item. Built on `CpuiColumnView`; keyboard grid navigation, pinned columns, column resize, row/column selection, compact density |
| terra-date-input | Port | `CpuiDateInput` (segmented, locale order from `Intl`) |
| terra-date-picker | Adwaita | `CpuiDateEntry` (Phase 2a, decision 0051: entry + `CpuiCalendar` in a popover, unavailable dates disabled). Phase 4 checks `@date-fns/tz` needs |
| terra-date-time-picker | Adwaita | `CpuiDateTimeEntry` (Phase 2a, decision 0051: date entry + time entry, optional `timeZone`) |
| terra-dialog-modal | Drop | deprecated upstream; `CpuiDialog` |
| terra-disclosure-manager | Pattern | `DisclosureService`: open detail content in a dialog, side panel or navigation page with one API |
| terra-embedded-content-consumer | Drop | Cerner xfc iframe embedding |
| terra-file-path | Adwaita | `CpuiBreadcrumbs` (Phase 2a, decision 0051) |
| terra-folder-tree | Adwaita | `CpuiColumnView` with `tree` and one column (decision 0051 recipe) |
| terra-form-validation | Drop | Angular forms |
| terra-framework-docs | Drop | |
| terra-hookshot | Pattern | CDK overlay positioning (used inside popover/tooltip) |
| terra-infinite-list | Drop | deprecated upstream; CDK virtual scroll where needed |
| terra-layout | Pattern | `CpuiAppShell` |
| terra-menu | Adwaita | `CpuiPopoverMenu` |
| terra-modal-manager | Pattern | `CpuiDialogService` |
| terra-navigation-layout | Pattern | Angular router |
| terra-navigation-prompt | Pattern | unsaved-changes guard (`CanDeactivate`) + `CpuiAlertDialog` prompt; also `beforeunload` |
| terra-navigation-side-menu | Adwaita | `CpuiNavigationView` / `CpuiSidebar` |
| terra-notification-dialog | Adwaita | `CpuiAlertDialog`; fold in Terra's variants (alert, error, warning, info, success, custom) as heading icon + response appearance |
| terra-pills | Port | `CpuiPillGroup` (filter pills, collapse to "+N" when narrow) |
| terra-popup | Adwaita | `CpuiPopover` |
| terra-slide-group | Adwaita | `CpuiNavigationView` |
| terra-slide-panel | Adwaita | `CpuiOverlaySplitView` |
| terra-slide-panel-manager | Pattern | `DisclosureService` (panel target) |
| terra-slider | Adwaita | `CpuiScale` |
| terra-table | Port | `CpuiTable`: semantic table on column-view styles (sorting, selectable rows, sections), lighter than the data grid |
| terra-tabs | Adwaita | `CpuiViewSwitcher` + `CpuiViewStack`, or `CpuiTabBar` |
| terra-theme-context, -properties, -provider | Pattern | `ThemeService` / `DensityService`. Terra themes: see "Terra themes" below |
| terra-time-input | Adwaita | `CpuiTimeEntry` (Phase 2a, decision 0051: 12 / 24 h from the locale, unavailable times disabled) |

## terra-clinical

| Package | Disposition | Target / notes |
|---|---|---|
| terra-clinical-data-grid | Port | merged into `CpuiDataGrid` |
| terra-clinical-detail-view | Port | `CpuiClinicalDetailView` |
| terra-clinical-header | Adwaita | `CpuiHeaderBar` / `CpuiToolbar` |
| terra-clinical-item-display | Port | `CpuiItemDisplay` |
| terra-clinical-item-view | Port | `CpuiItemView` |
| terra-clinical-label-value-view | Port | `CpuiLabelValue` |
| terra-clinical-onset-picker | Port | `CpuiOnsetPicker` (precision: age / year / month / date; on date pickers) |
| terra-clinical-result | Port | `CpuiResult` (value, unit, interpretation flag, status) |

## carbon-graphs

Phase 5 (`phase-5-charts.md`).

## Terra themes

Terra's `orion-fusion` and `clinical-lowlight` themes are dropped: not ported,
not reviewed (CLAUDE.md §14). Adwaita's light / dark / high contrast replace them.
