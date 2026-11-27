# Decisions

One file per decision (CLAUDE.md §11). Ask the maintainer before revisiting one.

| # | Decision | Status |
|---|---|---|
| [0001](0001-angular-version.md) | Angular 22.2 and workspace tooling (Storybook 10, Vitest 5, Playwright) | accepted |
| [0002](0002-aa-contrast-adjustments.md) | AA fixes: semantic fills follow the accent AA policy; `--dim-opacity` computed per scheme | accepted (maintainer) |
| [0003](0003-web-fonts.md) | Web fonts as null-transform WOFF2 with byte-identical tables (OFL RFN) | accepted |
| [0004](0004-icon-font.md) | Icon font: GTK rendering rules, layered glyphs, stable PUA codepoints | sources and paint rules superseded by 0006 |
| [0005](0005-ministream-fetch.md) | GTK reference build fetches ministream at the revision libadwaita pins | superseded by 0045 |
| [0006](0006-adwaita-clinical-icon-set.md) | Adwaita Clinical icon set is the only icon source; upstream names as aliases; browser paint rules | accepted (maintainer) |
| [0007](0007-disabled-buttons-neutral.md) | Disabled buttons look like flat disabled ones (no fill, neutral text); red only for usable destructive actions | accepted (maintainer) |
| [0008](0008-native-input-value-accessors.md) | Native inputs keep Angular's built-in value accessors; `aria-invalid` from the element's `NgControl` | accepted |
| [0009](0009-translation-catalogue.md) | Translation catalogue: XLIFF 2.0 per Terra locale, kept and checked by `tools/i18n.mjs`; Terra seeds by explicit key | accepted |
| [0010](0010-m2-scope.md) | M2: combo row waits for the M3 popover; flow box is built (flexbox) | accepted (maintainer) |
| [0011](0011-column-view-header-contrast.md) | Column view header text at `--dim-opacity` (AA) instead of libadwaita's 40 % | accepted |
| [0012](0012-m3-scope-and-cdk-modules.md) | M3: CDK dialog allowed; popover menu/menu bar stay custom on FocusKeyManager; split button, dropdown and combo row move into M3 | accepted (maintainer), corrected by 0041 |
| [0013](0013-dim-opacity-for-usable-text.md) | Usable text that libadwaita dims below AA (e.g. other-month calendar days) uses `--dim-opacity` | accepted |
| [0014](0014-header-bar-context-and-bar-styles.md) | Header bars learn about their container through `ADW_HEADER_BAR_CONTEXT`; toolbar view states via `:has()`; `%toolbar` as a mixin | accepted |
| [0015](0015-paned-separator-accessibility.md) | Paned divider: percentage value, 24px pointer area, GTK's key steps | accepted |
| [0016](0016-m4-navigation-scope-and-router.md) | M4 navigation: idiomatic Angular architecture, `@angular/router` optional peer, router integration, app-owned state | accepted (maintainer) |
| [0017](0017-badge-contrast.md) | View switcher badges and dots at 70 % with background-coloured numbers (AA) | accepted (maintainer) |
| [0018](0018-dialog-close-button.md) | Dialog close button in header bars: a flat circular image button, not GTK's window control | accepted (maintainer) |
| [0019](0019-theming-services-and-appearance-settings.md) | Theming services: prefer-light / prefer-dark, saved theme and accent over app defaults, system accent via `AccentColor`, appearance settings rows | proposed |
| [0020](0020-m6-style-gaps-and-switcher-widgets.md) | M5 domain C: stack switcher and scroll hook added, scale fine-tune on Shift-press, empty sidebar status page compact through DI; stack sidebar, view switcher title and font button skipped; tab button moves to domain E | proposed |
| [0021](0021-dialog-size-and-live-state.md) | Dialog size follows GTK (measured once); `canClose` and alert responses are live | accepted |
| [0022](0022-link-row-native-link.md) | Link row: a real link with the browser's context menu, new tab by default | accepted |
| [0023](0023-list-section-headers.md) | List section headers: `adw-list-header` in `adw-list-box` | accepted |
| [0024](0024-navigation-forward-and-replace.md) | Navigation view: `nextPage` for forward navigation, `replaced` for changes that are neither push nor pop, showing / hiding timing; routed views leave the history keys and buttons to the browser | accepted |
| [0025](0025-tab-view-reorder-and-context-menu.md) | Tab view: reordering is a request the app applies (`pageReordered` with the new order); the context menu is an `AdwPopoverMenu` as `menuModel` | accepted |
| [0026](0026-view-stack-homogeneous.md) | View stack homogeneous by default: CSS grid stacking, hidden pages `visibility: hidden` and `inert` | accepted |
| [0027](0027-menu-button-rows-and-toast-custom-title.md) | Popover menu `inline-buttons` / `circular-buttons` rows (one line for Up / Down, Left / Right along the row, label as name and `title`); toast custom title as a template, its text announced | accepted |
| [0028](0028-preferences-dialog.md) | Preferences dialog: own `preferences-dialog` entry point (avoids a cycle through `view-stack`), pages moved into the view stack, rows register with their page through DI for search, subpages as templates | proposed |
| [0029](0029-container-breakpoints.md) | Container breakpoints: one condition parser with media-query and size back ends, `ADW_BREAKPOINT_HOST` (last match wins in a bin), ResizeObserver in the constructor, `apply` / `unapply` outputs | proposed |
| [0030](0030-shortcut-dispatch.md) | Shortcut dispatch: `matchAccelerator` (GTK format, consumed Shift, `code` fallback for non-Latin keys), `AdwShortcutRegistry.bind` with scopes and text-field skip, item `action`s, `provideShortcutsDialog()` for Ctrl+? | proposed |
| [0031](0031-editable-label.md) | Editable label: `entry` entry point, button role while not editing (Enter / Space / click), column-view focus outlines everywhere, focus returns only if it was inside, no custom context menu, CVA writes on commit | proposed |
| [0032](0032-motion-css-first.md) | Motion: CSS first; every AdwEasing as `easing()` (exact `cubic-bezier()` where possible, else sampled `linear()`), `spring()` public, no JavaScript animation classes; velocity springs decided with the swipe tracker | proposed |
| [0033](0033-swipe-tracker.md) | Swipe tracker: internal `swipe` entry porting adw-swipe-tracker.c; touch input decided on the first move; CSS transitions finish from the drag (velocity picks the end, not the curve); swipe-back in navigation views, edge swipes in the overlay split view; sheets moved onto it | proposed |
| [0034](0034-wrap-box-on-flexbox.md) | Wrap box on flexbox: `align` rounds to start / centre / end, unjustified last line via a filler, homogeneous lines measured, natural line length through `contain-intrinsic-inline-size` | proposed |
| [0035](0035-multi-layout-view-moves-views.md) | Multi-layout view: layouts and children as templates, children created once and moved between slots with `ViewContainerRef` detach / insert, focus restored | proposed |
| [0036](0036-carousel-scroll-snap.md) | Carousel: own `carousel` entry; native scroll snapping for touch and touchpads, the swipe tracker for mouse drags, wheel pages, APG Carousel roles; indicators from `position` in CSS | proposed |
| [0037](0037-tab-overview-snapshots.md) | Tab overview: thumbnails are static copies of the pages taken on open (hidden pages laid out first), modal dialog with a roving grid of buttons, search by title / tooltip / `keyword`; `AdwTabButton` on the button base | proposed |
| [0038](0038-fading-label-bin-adaptive-preview.md) | Fading label: `mask-image` fade over cut edges, placed by `align` in CSS, cut detected by ResizeObserver; AdwBin not ported (`ng-content` covers it); adaptive preview as an off-by-default Storybook decorator with libadwaita's device and shell presets | proposed |
| [0039](0039-breakpoints-in-templates-and-styles.md) | Breakpoints: Sass `breakpoint()` mixin with libadwaita conditions (`@media`, or `@container` on the bin, now a named inline-size container); `small` / `medium` names shared with TypeScript; viewport `adwBreakpoint`s apply last-match-wins like bins | proposed |
| [0040](0040-drag-and-drop.md) | Drag and drop: CDK drag-drop for moving items (tab bar, column view rows and headers), HTML drag and drop through `AdwDropTarget` for content, `[data-drop-active]`, a keyboard and a single-pointer alternative for every drag, shared `[adwContextMenu]` | proposed |
| [0041](0041-platform-first.md) | Platform first: HTML, CSS, Angular, all Angular CDK modules, then library code; replaces the approved-CDK-list framing of 0012 | accepted |
| [0042](0042-native-primitives-and-angular-aria.md) | Native find-in-page and autofill first; overlays and Angular ARIA reviewed but not migrated in M5 | accepted |
| [0043](0043-dropdown-listbox-and-selection.md) | Dropdown retains ActiveDescendantKeyManager; SelectionModel adopted for list-base, flow-box and column-view | accepted |
| [0044](0044-observers-motion-disabled-links.md) | ResizeObserver centralized in a helper, MutationObserver moved to ContentObserver, disabled links share a directive, toast leave motion remains explicit | accepted |
| [0045](0045-remove-gtk-reference.md) | GTK reference screenshots removed (container, screens, pairs, Playwright project); fidelity rests on the stylesheet port, upstream sources and our visual baselines | accepted (maintainer) |
| [0046](0046-roadmap-after-phase-1.md) | Roadmap after Phase 1: 2a parity and QoL, 2b icons, 3 docs, 4 clinical UI (was Phase 2), 5 charts | accepted (maintainer) |
| [0047](0047-opendyslexic-line-metrics.md) | OpenDyslexic `@font-face` line-metric overrides (ascent 100 %, descent 30 %, line gap 0): a `normal` line of 1.30 em instead of 1.82 em; glyphs and spacing unchanged | accepted (maintainer) |
| [0050](0050-gnome-translation-seeds.md) | Translations seeded from libadwaita's and GTK's gettext catalogues after Terra's: explicit seed map, mnemonics removed, printf as placeholders, same-language fallback | accepted (maintainer) |
| [0051](0051-phase-2a-parity-scope.md) | Phase 2a parity scope: breadcrumbs, paginator, chips / tag entry, autocomplete, multi-select combobox, date / range / time / date-time entries (unavailable values as a list of ranges, shown disabled), form field and validation, badge, icon link, file drop zone, column view sticky / hidden columns and virtual scrolling; stepper and tree composed, stacked progress left to charts | accepted (maintainer) |
| [0049](0049-resizable-split-view-sidebar.md) | Split views take an opt-in `resizable` input and `[(sidebarWidth)]` (sp): a separator over the sidebar edge built like the paned divider (0015), within the min / max widths, side by side only | proposed |
| [0052](0052-brand-colours-and-typeface.md) | Brand stylesheet: `$brand-colors` → `.brand-<name>-bg` and `--ac-brand-<name>-bg-color` / `-fg-light` / `-fg-dark`, each moved the least (ΔE_OK) to reach AA, darkened on a tie; also accent presets; `$brand-contextual` replaces libadwaita's success / warning / error (danger) / destructive colours; `$brand-font-family` replaces Adwaita Sans, OpenDyslexic and Adwaita Mono fixed | accepted (maintainer) |
| [0053](0053-phase-2a-mockups-and-entry-points.md) | Phase 2a mockups are the accepted design; entry points `icon-link`, `file-drop`, `chip`, `date-entry`, `time-entry`, `form-field` …; autocomplete is an `autocomplete` mode of the dropdown / combo row, `AdwMultiCombo` in `dropdown` (amends 0051) | accepted (maintainer) |
| [0054](0054-badge-and-public-indicator-bin.md) | `AdwBadge` pill with five variants in standalone colours; `AdwIndicatorBin` public in `badge`, projects content, `max`, its description linked to the first focusable child | proposed |
| [0055](0055-icon-link.md) | `a[adw-icon-link]` on the link styles: icon before or after, only the label underlined; `external` opens a new tab with `external-link-symbolic` and "(opens in a new tab)" | proposed |
| [0056](0056-breadcrumbs.md) | `nav[adw-breadcrumbs]` with `items` data; router links through the optional Router; middle locations fold into a "…" menu, then the first to its icon; 70 % text, accent on hover | proposed |
| [0057](0057-paginator.md) | `adw-paginator`: flat page buttons in a "Pages" nav, current page filled, announced; 1-based `[(page)]`, `[(pageSize)]`, `length` input; `compact` layout | proposed |
| [0058](0058-skeleton.md) | `.skeleton` utility class (current colour 10 %, pulse to `--dim-opacity`) and `adw-skeleton` for text lines one line-height tall and a 300 ms delay; region carries `aria-busy` and one announcement | proposed |
| [0059](0059-chips.md) | `chip` entry point: `AdwChip` (pill, toggle with check mark, removable with a 24 px named remove button), `AdwChipSet` (one tab stop; toolbar / radio group / group), `AdwTagEntry` (Enter / comma, duplicates refused, announced) | proposed |
| [0060](0060-multi-combo.md) | `AdwMultiCombo` in `dropdown`: `DropdownController` `multiple` mode (array value, toggling keeps the list open), `aria-multiselectable` listbox, chips folded into "+n" past two lines while unfocused | proposed |
