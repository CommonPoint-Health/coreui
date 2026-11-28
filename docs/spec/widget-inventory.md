# Phase 1 widget inventory

Every Adwaita widget Adwaita Clinical provides, where its look comes from, and
where its behaviour comes from. Work through the milestones in order; inside a
milestone, order is a suggestion.

Columns:

- **Angular** – class name and selector. Native-element widgets are attribute
  directives/components on the native element so the browser keeps its
  semantics (`<button adw-button>`). Composite widgets are elements
  (`<adw-action-row>`).
- **Entry point** – secondary entry point under `adwaita-clinical/…`.
- **Style source** – file(s) in `libadwaita-main/src/stylesheet/widgets/`.
  Port the rules for the listed selectors only; anything else in the file is
  out of scope unless listed.
- **Behaviour source** – C sources (and their `.ui` templates) in
  `libadwaita-main/src/` (`adw-*.c`) or `gtk-main/gtk/` (`gtk*.c`), plus the
  WAI-ARIA APG pattern. Where they
  disagree, the APG pattern wins for keyboard and ARIA; GTK wins for visuals
  and interaction details that the APG leaves open.

---

## M0 – Foundation (no widgets ship before this is done)

| Item | Notes | Source |
|---|---|---|
| Workspace, library, Storybook, Vitest, Playwright | See CLAUDE.md "Repository layout" | – |
| Design values | `tools/extract-adw-tokens.mjs` → `styles/tokens/*.generated.scss` (re-run against the workspace stylesheet first); hand-written `_accent`, `_typography`, `_density`, `_forced-colors` | `libadwaita-main/src/stylesheet/` `_palette`, `_colors`, `_common` |
| `ThemeService` | color scheme (system / light / dark), contrast (system / normal / more); sets `data-ac-color-scheme` / `data-ac-contrast` on `<html>` | `adw-style-manager.c` |
| `AccentService` | runtime accent from the `--accent-<name>` presets or any colour (runs the same AA policy at runtime) | `adw-style-manager.c`, `adw-accent-color.c` |
| `DensityService` | regular / compact; `data-ac-density`; localStorage by default; `DENSITY_STORAGE` injection token for server sync | Terra `terra-theme-provider` (density) |
| `FontService` | `adwaita` / `opendyslexic`; `data-ac-font`; localStorage by default; same storage token pattern as density | – (see CLAUDE.md §8a) |
| Typography classes | `.title-1…4`, `.heading`, `.body`, `.caption`, `.caption-heading`, `.monospace`, `.numeric`, `.dimmed`, `.accent`, `.document` as global utility classes | `_labels.scss` |
| Drawing mixins | `focus-ring`, `undershoot`/`overshoot` (CSS-only), `background-shadow` | `_drawing.scss`, `_common.scss` |
| Icon font + `AdwIcon` | `<adw-icon name="…">`; layered glyphs for multi-colour symbolic icons (see CLAUDE.md §8) | `icons/` (Adwaita Clinical icon set, decision 0006); upstream names via `icons/aliases.json` |
| Web fonts | Adwaita Sans / Mono and OpenDyslexic as WOFF2 + `@font-face` (see CLAUDE.md §8a) | `adwaita-fonts-main/`, `opendyslexic-0/` |
| `adwLinked` directive | `.linked` groups for buttons/entries | `_linked.scss` |
| Breakpoints | `BreakpointService` + `adwBreakpoint` structural directive; conditions in CSS px | `adw-breakpoint.c` |
| ~~Reference screenshot harness~~ | Removed in M6 (decision 0045). Was: Fedora container building `gtk-main` + `libadwaita-main` with their demos, Broadway backend, Playwright captures (see CLAUDE.md §10) | `gtk-main/demos/widget-factory/`, `libadwaita-main/demo/` |

## M1 – Controls

| Widget | Angular | Entry point | Style source | Behaviour source |
|---|---|---|---|---|
| Button | `AdwButton` `button[adw-button], a[adw-button]` inputs: `variant` (`default`/`suggested`/`destructive`), `flat`, `pill`, `circular`, `raised`, `osd`, `opaque` | `button` | `_buttons.scss` (`button`, `%button`) | `gtkbutton.c`, `adw-button-content.c`; APG Button |
| Button content | `AdwButtonContent` `adw-button-content` (icon + label) | `button` | `_buttons.scss` (`buttoncontent`) | `adw-button-content.c` |
| Toggle button | `AdwToggleButton` `button[adw-toggle-button]` | `button` | `_buttons.scss` (`:checked`) | `gtktogglebutton.c`; APG Button (toggle) |
| Link | `AdwLink` `a[adw-link], button[adw-link]` | `link` | `_links.scss` | `gtklinkbutton.c` |
| Toggle group | `AdwToggleGroup`, `AdwToggle` | `toggle-group` | `_toggle-group.scss` | `adw-toggle-group.c`; APG Radio Group / Toolbar |
| Check / radio | `AdwCheck` `input[type=checkbox][adw-check]`, `input[type=radio][adw-check]`; `selection-mode` variant | `check` | `_checks.scss`; `assets/check.svg`, `bullet.svg`, `dash.svg` (inline as data URIs or masks) | `gtkcheckbutton.c`; APG Checkbox, Radio Group |
| Switch | `AdwSwitch` `button[adw-switch][role=switch]` | `switch` | `_switch.scss` | `gtkswitch.c`; APG Switch |
| Entry | `AdwEntry` `input[adw-entry]`; `AdwEntryWrapper` `adw-entry-wrapper` for icons/progress | `entry` | `_entries.scss` | `gtkentry.c`, `gtktext.c` |
| Password entry | `AdwPasswordEntry` (peek toggle, caps-lock hint) | `entry` | `_entries.scss` | `gtkpasswordentry.c` |
| Search entry | `AdwSearchEntry` (clear button, debounce `search-changed`, next / previous match, search-started) | `entry` | `_entries.scss` | `gtksearchentry.c` |
| Text area | `AdwTextArea` `textarea[adw-text-area]` (styled from entry + `textview`) | `entry` | `_entries.scss`, `_views.scss` (`textview` only) | – |
| Spin button | `AdwSpinButton` | `spin-button` | `_spin-button.scss` | `gtkspinbutton.c`; APG Spinbutton |
| Scale | `AdwScale` `input[type=range][adw-scale]` + marks, fill level, has-origin | `scale` | `_scale.scss` | `gtkscale.c`, `gtkrange.c`; APG Slider |
| Level bar | `AdwLevelBar` `adw-level-bar` (`role=meter`) | `level-bar` | `_level-bar.scss` | `gtklevelbar.c`; APG Meter |
| Progress bar | `AdwProgressBar` | `progress-bar` | `_progress-bar.scss` | `gtkprogressbar.c` |
| Spinner | `AdwSpinner` (respects `prefers-reduced-motion`) | `spinner` | `_spinner.scss` | `adw-spinner.c`, `adw-spinner-paintable.c` |
| Avatar | `AdwAvatar` (initials, colour from name hash, image) | `avatar` | `_avatar.scss` | `adw-avatar.c` |
| Tooltip | `adwTooltip` directive (CDK overlay) | `tooltip` | `_tooltip.scss` | `gtktooltip.c`; APG Tooltip |

Split button and Dropdown open a popover; they moved to M3 (decision 0012).

## M2 – Lists and containers

| Widget | Angular | Entry point | Style source | Behaviour source |
|---|---|---|---|---|
| Card / frame / separator | `.card` class + `AdwCard` (activatable), `AdwFrame`, `AdwSeparator` | `card` | `_misc.scss` (`.card`, `frame`, `.frame`, `separator`) | – |
| Boxed list | `AdwBoxedList` (`list.boxed-list`, `-separate` variant), `AdwListBox` for plain lists | `list` | `_lists.scss` | `gtklistbox.c`; APG Listbox (selectable) or plain list |
| Action row | `AdwActionRow` (title, subtitle, prefix/suffix slots, activatable) | `list` | `_lists.scss` (`row`, `row.property`) | `adw-action-row.c`, `adw-preferences-row.c` |
| Button row | `AdwButtonRow` | `list` | `_lists.scss` (`row.button`) | `adw-button-row.c` |
| Entry row / password entry row | `AdwEntryRow`, `AdwPasswordEntryRow` (ControlValueAccessor) | `list` | `_lists.scss` (`row.entry`) | `adw-entry-row.c`, `adw-password-entry-row.c` |
| Switch row | `AdwSwitchRow` (CVA) | `list` | `_lists.scss` | `adw-switch-row.c` |
| Spin row | `AdwSpinRow` (CVA) | `list` | `_lists.scss` (`row.spin`) | `adw-spin-row.c` |
| Expander row | `AdwExpanderRow` | `list` | `_lists.scss` (`row.expander`) | `adw-expander-row.c`; APG Disclosure |
| Preferences page / group | `AdwPreferencesPage`, `AdwPreferencesGroup` (title, description, header suffix) | `preferences` | `_preferences.scss` | `adw-preferences-page.c`, `adw-preferences-group.c` |
| Expander | `AdwExpander` | `expander` | `_expanders.scss` | `gtkexpander.c`; APG Disclosure |
| Column view (table) | `AdwColumnView` built on CDK table: sortable headers, selection, row activation (single-click-activate), `.data-table` variant, compact density, tree expander; row and column drag and drop, resizable columns (`AdwColumnHeader`), editable cells, sticky-header undershoot (M6, decision 0040) | `column-view` | `_column-view.scss`, `_views.scss` (`%view`, `.view`) | `gtkcolumnview.c`, `gtktreeexpander.c`; APG Grid / Table |
| Status page | `AdwStatusPage` | `status-page` | `_misc.scss` (`statuspage`) | `adw-status-page.c` |
| Banner | `AdwBanner` | `banner` | `_toolbars.scss` (`banner`) | `adw-banner.c` |
| Flow box / grid view | `AdwFlowBox` (responsive wrap, activate-on-single-click); `AdwGridView` (single-click-activate; GtkGridView: virtual scrolling on CDK scrolling, ARIA grid; M6, supersedes decision 0010 for the grid view) | `layout` | `_views.scss` (`flowbox`, `gridview`) | `gtkflowbox.c`, `gtkgridview.c`; APG Grid |

Combo row opens a popover; it moved to M3 (decision 0012).

## M3 – Overlays, feedback and choosers

| Widget | Angular | Entry point | Style source | Behaviour source |
|---|---|---|---|---|
| Popover | `AdwPopover` + `adwPopoverTrigger` (CDK overlay, arrow) | `popover` | `_popovers.scss` | `gtkpopover.c`; APG Dialog (non-modal) |
| Popover menu | `AdwPopoverMenu`, `AdwMenuItem`, sections, submenus, check/radio items | `menu` | `_menus.scss` (`popover.menu`) | `gtkpopovermenu.c`, `gtkmodelbutton.c`; APG Menu |
| Menu button | `AdwMenuButton` `button[adw-menu-button]` | `menu` | `_buttons.scss` (`menubutton`) | `gtkmenubutton.c`; APG Menu Button |
| Split button | `AdwSplitButton` `adw-split-button` | `menu` (needs the menu button; `button` cannot import `menu`) | `_buttons.scss` (`splitbutton`) | `adw-split-button.c` |
| Dropdown | `AdwDropdown`, `AdwOptionSection` for header-factory sections (CDK `ActiveDescendantKeyManager` in a popover; CdkListbox trial rejected because it cannot own the external trigger/search model cleanly) | `dropdown` | `_dropdowns.scss` | `gtkdropdown.c`; APG Select-only Combobox |
| Combo row | `AdwComboRow` (CVA) | `list` | `_lists.scss` (`row.combo`) | `adw-combo-row.c` |
| Menu bar | `AdwMenuBar` (low priority) | `menu` | `_menus.scss` (`menubar`) | `gtkpopovermenubar.c`; APG Menubar |
| Dialog | `AdwDialogService.open()` + `AdwDialog` (floating; becomes bottom sheet below the breakpoint, as libadwaita does; breakpoints follow the dialog's size) | `dialog` | `_dialogs.scss` (`dialog-host > dialog…`, `floating-sheet`, `dialog.bottom-sheet`) | `adw-dialog.c`, `adw-floating-sheet.c`; APG Dialog (Modal) |
| Alert dialog | `AdwAlertDialog` (heading, body, responses with appearance) | `dialog` | `_message-dialog.scss` (`dialog.alert` only) | `adw-alert-dialog.c`; APG Alert Dialog |
| Toast | `AdwToastService`, `AdwToastOverlay` (queue, action button, timeout, `aria-live`) | `toast` | `_misc.scss` (`toast`) | `adw-toast.c`, `adw-toast-overlay.c` |
| Shortcuts dialog | `AdwShortcutsDialog` fed by a shortcut registry service | `shortcuts` | `_shortcuts-dialog.scss` | `adw-shortcuts-dialog.c`, `adw-shortcut-label.c` |
| Color chooser | `AdwColorChooser` (swatch palette + custom editor), `AdwColorButton` (`button.color`); checkerboard, "Customize" menu, colour drag and drop (M6) | `color-chooser` | `_color-chooser.scss`, `_buttons.scss` (`button.color`) | `gtkcolorchooserwidget.c`, `gtkcolorswatch.c`, `gtkcolorplane.c`, `gtkcolordialogbutton.c` |
| Calendar | `AdwCalendar` (date-fns, `Intl` names, locale week start, show-heading / show-day-names; CVA) | `calendar` | `_calendar.scss` | `gtkcalendar.c`; APG Date Picker Dialog grid |

## M4 – Layout and navigation

| Widget | Angular | Entry point | Style source | Behaviour source |
|---|---|---|---|---|
| Header bar | `AdwHeaderBar` (start/end/title slots, `AdwWindowTitle`); no window controls | `header-bar` | `_header-bar.scss` (`headerbar`, `windowtitle`) | `adw-header-bar.c`, `adw-window-title.c` |
| Toolbar view | `AdwToolbarView` (top/bottom bars, raised/flat styles, scroll undershoot) | `toolbar-view` | `_toolbars.scss` (`toolbarview`) | `adw-toolbar-view.c` |
| Toolbar / action bar / search bar | `AdwToolbar`, `AdwActionBar`, `AdwSearchBar` | `toolbar-view` | `_toolbars.scss` | `gtkactionbar.c`, `gtksearchbar.c` |
| Sidebar | `AdwSidebar`, `.navigation-sidebar` list style; drop targets and drag-motion-activate (M6); item context menu (menu-model, setup-menu) | `sidebar` | `_sidebars.scss` | `adw-sidebar.c`, `gtkstacksidebar.c` |
| View stack + switchers | `AdwViewStack`, `AdwViewSwitcher`, `AdwViewSwitcherBar`, `AdwInlineViewSwitcher`, `AdwViewSwitcherSidebar` (router-aware option) | `view-stack` | `_view-switcher.scss`, `_toggle-group.scss` (`inline-view-switcher`), `_sidebars.scss` | `adw-view-stack.c`, `adw-view-switcher*.c`, `adw-inline-view-switcher.c`; APG Tabs |
| Tab view / tab bar | `AdwTabView`, `AdwTabBar`; tab indicators; tab drag and drop within a bar and between bars, keyboard reordering (M6, decision 0040; no detaching into a new window) | `tab-view` | `_tab-view.scss` (`tabbar`, `tabbox`, `tab`, `dnd tab`) | `adw-tab-view.c`, `adw-tab-bar.c`; APG Tabs |
| Navigation view | `AdwNavigationView`, `AdwNavigationPage` (push/pop, router integration) | `navigation` | `_misc.scss` (`navigation-view`) | `adw-navigation-view.c` |
| Navigation split view | `AdwNavigationSplitView` (collapses at breakpoint) | `navigation` | `_sidebars.scss` (`.sidebar-pane`) | `adw-navigation-split-view.c` |
| Overlay split view | `AdwOverlaySplitView` (sidebar overlays content when collapsed) | `navigation` | `_misc.scss` (`overlay-split-view`), `_sidebars.scss` (`.overlay-pane`) | `adw-overlay-split-view.c` |
| Paned | `AdwPaned` (draggable divider, keyboard resizable, `role=separator` with `aria-valuenow`) | `paned` | `_paned.scss` | `gtkpaned.c`; APG Window Splitter |
| Clamp | `AdwClamp` (max width + tightening threshold); then use it in `AdwPreferencesPage` and `AdwStatusPage`, which use a plain max width until then | `layout` | – (layout only) | `adw-clamp.c`, `adw-clamp-layout.c` |
| Bottom sheet | `AdwBottomSheet` | `bottom-sheet` | `_bottom-sheet.scss` | `adw-bottom-sheet.c` |

## M6 – Phase 1 gap closure

The full plan, grouped into domains A–H, is in `phase-1-gap-closure.md`. The rows below are the new
widgets and services from it; API and style additions to existing widgets are listed there only.
Entry points marked "?" are proposals: confirm them in the widget's plan comment in `status.md`.
When an item conflicts with Angular's own navigation, routing or component model, record why in a
decision and skip it.

| Widget | Angular | Entry point | Style source | Behaviour source |
|---|---|---|---|---|
| Appearance settings | `AdwAppearanceSettings` (scheme, contrast, density, font, accent rows; wired to the services) | `settings` | – (built from M1/M2 widgets) | `adw-style-manager.c`; CLAUDE.md §8a |
| Scrolled window | `adwScrolledWindow` directive (undershoot classes; overshoot left to the browser, decision 0020) | `layout` | `_scrolling.scss` (non-overlay part, L129–166) | `gtkscrolledwindow.c` |
| Stack switcher / stack sidebar | `AdwStackSwitcher` for `AdwViewStack`; stack sidebar skipped, `AdwViewSwitcherSidebar` covers it (decision 0020) | `view-stack` | `_buttons.scss` (`stackswitcher`), `_sidebars.scss` (`stacksidebar`), `_common.scss` (`%needs_attention`) | `gtkstackswitcher.c`, `gtkstacksidebar.c` |
| View switcher title | ~~`AdwViewSwitcherTitle`~~ skipped: deprecated upstream (decision 0020) | `view-stack` | `_view-switcher.scss` (`viewswitchertitle`) | `adw-view-switcher-title.c` |
| Font button | ~~`AdwFontButton`~~ skipped: no font enumeration on the web (decision 0020) | – | `_buttons.scss` (`button.font`) | `gtkfontdialogbutton.c` |
| Link row | `AdwLinkRow` | `list` | `_lists.scss` | `adw-link-row.c` |
| Preferences dialog | `AdwPreferencesDialog` (pages, search, subpages, toasts); `AdwPreferencesSubpage` (decision 0028) | `preferences-dialog` | `_preferences.scss`, `_dialogs.scss` | `adw-preferences-dialog.c`; APG Dialog (Modal) |
| Breakpoint bin | `AdwBreakpointBin` (container-size breakpoints, also a CSS container for `adw.breakpoint($in: bin)`, decision 0039); apply / unapply outputs on `adwBreakpoint` | `layout` | – | `adw-breakpoint-bin.c`, `adw-breakpoint.c` |
| Keyboard shortcuts | `AdwShortcutRegistry` binds and dispatches keys; Ctrl+? opens the shortcuts dialog | `shortcuts` | – | `adw-application.c` |
| Wrap box | `AdwWrapBox` (justify, last-line justify, natural line length, wrap-reverse) | `layout` | – | `adw-wrap-box.c`, `adw-wrap-layout.c` |
| Multi-layout view | `AdwMultiLayoutView`, `AdwLayout`, `AdwLayoutSlot` (children moved, not re-created) | `layout` | – | `adw-multi-layout-view.c`, `adw-layout.c`, `adw-layout-slot.c` |
| Editable label | `AdwEditableLabel` (CVA) | `entry` | `_labels.scss` (`editablelabel`) | `gtkeditablelabel.c` |
| Animations | Easings and springs as CSS easing values: `easing()`, `spring()` (decision 0032; no JavaScript animation classes) | Sass (`adwaita-clinical/styles`) | `_easing.scss`, `_spring.scss` (ours) | `adw-timed-animation.c`, `adw-spring-animation.c`, `adw-easing.c` |
| Swipe tracker | shared swipe engine (internal; the sheets now use it); swipe-back in navigation and split views | `swipe` | – | `adw-swipe-tracker.c` |
| Carousel | `AdwCarousel`, `AdwCarouselIndicatorDots`, `AdwCarouselIndicatorLines` | `carousel` | – (drawn in C) | `adw-carousel.c`, `adw-carousel-indicator-*.c`; APG Carousel |
| Tab overview / tab button | `AdwTabOverview`, `AdwTabButton` (thumbnails are copies taken on open, decision 0037) | `tab-view` | `_tab-view.scss` (overview, thumbnails, tab grid), `_buttons.scss` (`tabbutton`) | `adw-tab-overview.c`, `adw-tab-grid.c`, `adw-tab-thumbnail.c`, `adw-tab-button.c` |
| Fading label | `AdwFadingLabel` (mask fade, alongside ellipsis; decision 0038) | `layout` | – | `adw-fading-label.c` |
| Bin | ~~`AdwBin`~~ not ported: `ng-content` covers it (decision 0038) | – | – | `adw-bin.c` |
| Adaptive preview | Storybook decorator `.storybook/adaptive-preview.ts` (device frames and sizes, decision 0038), not a library export | – | – | `adw-adaptive-preview.c` |

## Phase 2a – Framework parity (Domain B)

Accepted by the maintainer in decision 0051; the review is in `phase-2a-parity-and-qol.md`
(Findings). The component names are accepted (2026-11-24); entry points marked "?" are
proposals: confirm them in the widget's plan comment in `status.md`. Decision 0053 settles the entry points and folds autocomplete into the dropdown; the mockups under `AC_REFERENCE_DIR` (`2a-component-mockups/`) are the accepted design. Rows whose source column says "none" record their design in a decision
when planned.

| Widget | Angular | Entry point | Style source | Behaviour source |
|---|---|---|---|---|
| Breadcrumbs | `AdwBreadcrumbs`, `AdwBreadcrumb` (links or router links; leading steps fold into a menu button when space runs out) | `breadcrumbs` | `_buttons.scss` (flat buttons), `_menus.scss` | Nautilus path bar (pattern; not in the reference trees); APG Breadcrumb |
| Paginator | `AdwPaginator` (page, page size, length as `model()`s; page-size dropdown; "Page x of y"; `nav` landmark) | `paginator` | `_buttons.scss`, `_linked.scss` | none (decision); Terra `terra-paginator` for API shape |
| Chip | `AdwChip` (label, optional avatar or icon, removable, activatable), `AdwChipSet` (APG Grid or Listbox, selection) | `chip` | `_buttons.scss` (`.pill`), `_view-switcher.scss` (`.badge` shape) | Nautilus search filter tags (pattern); Terra `terra-tag` |
| Tag entry | `AdwTagEntry` (entry that turns input into chips; CVA of `string[]`) | `chip` | `_entries.scss` | APG Grid (chips) + entry; Terra `terra-tag` |
| Autocomplete | `autocomplete` mode of `AdwDropdown` / `AdwComboRow` (editable combobox input, filtered options, sections, loading and empty rows; decision 0053) | `dropdown` | `_popovers.scss`, `_menus.scss` | `gtkentrycompletion.c` (behaviour only; deprecated upstream); APG Combobox (list autocomplete) |
| Multi-select combobox | `AdwMultiCombo` (chips for the chosen values + autocomplete; CVA of `T[]`) | `dropdown` | from chip and autocomplete | APG Combobox + Grid; Terra `terra-form-select` (multi-select) |
| Date entry | `AdwDateEntry` (entry + popover with `AdwCalendar`; parse and format with `Intl` / date-fns; min, max, `unavailable: AdwDateRange[]`; CVA) | `date-entry` | `_entries.scss`, `_popovers.scss`, `_calendar.scss` | GNOME Calendar date selector (pattern); APG Date Picker Dialog; Terra `terra-date-picker` |
| Date range entry | `AdwDateRangeEntry` (start and end; range selection on the calendar; CVA of `{ start, end }`) | `date-entry` | as date entry | as date entry |
| Calendar range and availability | `AdwCalendar` gains range mode and `min` / `max` / `unavailable: AdwDateRange[]` (whole days, inclusive; sorted and merged once): unavailable days drawn disabled, still reachable by arrow keys, not selectable | `calendar` | `_calendar.scss` | `gtkcalendar.c`; APG Date Picker Dialog grid |
| Time entry | `AdwTimeEntry` (hour / minute / optional second fields, 12 / 24 h from the locale, optional list of times at `step`; min, max, `unavailable: AdwTimeRange[]` (end exclusive, may wrap past midnight); CVA) | `time-entry` | `_entries.scss`, `_spin-button.scss` | GNOME Clocks / Calendar time fields (pattern); APG Spinbutton; Terra `terra-time-input` |
| Date and time entry | `AdwDateTimeEntry` (HTML's `datetime-local`: date entry + time entry; wall-clock value with no zone, optional `timeZone` through `@date-fns/tz`; min, max, `unavailable: AdwDateTimeRange[]` (end exclusive); CVA) | `date-entry` | as date and time entries | HTML `datetime-local`; composed of `AdwDateEntry` and `AdwTimeEntry`; Terra `terra-date-time-picker` |
| Form field | `AdwFormField` (label, required marker, hint, error; `aria-describedby` / `aria-invalid` wiring for any control), `AdwFieldset` (legend, hint, error) | `form-field` | `_labels.scss`, `_entries.scss` (`.error`) | none (decision); Terra `terra-form-field`, `terra-form-fieldset` |
| Validation summary | `AdwValidationSummary` (lists a form's errors as links that focus the control; announces on submit) | `form-field` | `_lists.scss` | none (decision) |
| Badge | `AdwBadge` (inline status or count label), `AdwIndicatorBin` made public (dot or number on an icon) | `badge` | `_view-switcher.scss` (`indicatorbin`, `.badge`) | `adw-indicator-bin.c`; Terra `terra-badge` |
| Icon link | `AdwIconLink` `a[adw-icon-link]` (`icon`, `iconPosition`; external-link icon option) | `icon-link` | `_links.scss` | `gtklinkbutton.c`; Terra `terra-hyperlink` icons |
| File drop zone | `AdwFileDropZone` (drop area + "Browse" button over `<input type=file>`; accept, multiple, max size; CVA of `File[]`; keyboard and screen-reader path through the button) | `file-drop` | `_misc.scss` (`.card`), `_buttons.scss` | none (decision); `AdwDropTarget` (decision 0040) |
| Column view: sticky, hidden, virtual | `AdwColumnView` gains a sticky header, sticky start / end columns, column `visible` (with a column menu), and virtual scrolling for long data | `column-view` | `_column-view.scss` | `gtkcolumnview.c`, `gtkcolumnviewcolumn.c` (`visible`); CDK table `sticky`, CDK scrolling |
| Skeleton (Domain A) | `AdwSkeleton` (`lines`, `shape`, `delay`) and `.skeleton` classes; `loading` on column view and grid view | `skeleton` | none (decision) | none (decision) |
| About dialog (Domain D2) | `AdwAboutDialog` on `AdwDialog` with navigation pages; library credits as data | `dialog` | `_misc.scss` (`dialog.about`) | `adw-about-dialog.c`, `adw-about-dialog.ui` |
| Progress bar pulse (Domain D3) | `pulse()`, `pulseStep` on `AdwProgressBar` | `progress-bar` | `_progress-bar.scss` | `gtkprogressbar.c` (`gtk_progress_bar_pulse`) |
| Menu button active (Domain D4) | `active` as `model()` on `button[adw-menu-button]` | `menu` | `_buttons.scss` | `gtkmenubutton.c` (`active`) |

---

## Excluded (do not port)

| Source | Reason |
|---|---|
| `_inspector.scss` | GTK Inspector; browser devtools cover it |
| `_file-chooser.scss` | browsers use the OS file picker; a drop zone can be built from card + button |
| `_emoji-chooser.scss` | provided by the OS / browser |
| `_deprecated.scss` | superseded widgets (leaflet, flap, infobar, treeview, statusbar…) |
| `_window.scss` | window frame/decorations; the root surface comes from `.background` in `_common.scss` |
| `_message-dialog.scss` legacy selectors | only `dialog.alert` is used (see Alert dialog) |
| `_text-selection.scss` | browser draws touch handles and magnifier; `selection` colour becomes a `::selection` rule in `styles/_utilities.scss` |
| `_notebook.scss` | duplicates tab view / view switcher |
| `_misc.scss`: `window.about`, `video` | GNOME About window and video player. `dialog.about` is back in scope in Phase 2a (Domain D2) |
| ~~`_tab-view.scss`: overview, thumbnails, tab grid, drag-and-drop~~ | back in scope in M6 (tab overview, tab bar reorder) |
| `_views.scss`: `rubberband` | not needed |
| `_scrolling.scss` overlay scrollbars | use native scrollbars with `scrollbar-color`/`scrollbar-width` |
| `_header-bar.scss`/`_buttons.scss`: `windowcontrols`, `.titlebar`, CSD rules, `window.devel` | no window chrome in a browser |
| `_compat-colors.scss` | GTK3-era public colour names |
| `gtk4/` (GTK Default theme) | superseded by libadwaita's stylesheet; not in the reference bundle |
| `:backdrop` everywhere | unfocused-window state has no web equivalent; drop those rules |
| `:drop(active)` | only where a widget actually supports dropping; otherwise drop. Since M6: `[data-ac-drop-active]`, set by `AdwDropTarget` and the drag-and-drop widgets (decision 0040) |
| `use-markup`, `use-underline` (mnemonics) | HTML-injection risk; templates cover rich content (M6 review) |
