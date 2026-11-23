# M6 – Phase 1 gap closure

Accepted by the maintainer on 2026-11-15. Milestone M6 in `widget-inventory.md`; progress in `status.md`.
Phase 2 waits for M6 as it did for M0–M5.

## Context
M0–M4 are marked done in `docs/status.md`, but three read-only sweeps (stylesheet selectors,
C-source APIs, infrastructure / definition of done) found remaining gaps between the library,
the Phase 1 plan and libadwaita. The maintainer reviewed the first draft. This version keeps only
the accepted work, grouped into domains so that each can go to a subagent.

Rules for every domain: CLAUDE.md conventions (signals, OnPush, CVA, harness, stories, logical
properties, no literal colours, `$localize`, `// adw:` traceability comments) and the §11
definition of done. Before writing code for a widget, add its inventory row and a plan comment in
`docs/status.md`. When an item turns out to conflict with Angular's own navigation, routing or
component model, the agent records why in a decision and skips it rather than forcing it.

Dropped at review:
- `COPYING`: LICENSE already covers it.
- Terra theme review: Terra's themes are dropped.
- Committing `package-lock.json`: it stays in `.gitignore`.
- `use-markup`: not worth the HTML-injection risk.
- `use-underline` and spin `climb-rate` / `update-policy`.

---

## Domain A: Repo hygiene and docs (one agent, first)
- **Drop the `COPYING` requirement.** Remove the pointers to it in `NOTICE` and `README.md:56`,
  and update CLAUDE.md §3 to say that LICENSE (LGPL-3.0) is enough.
- **Renumber decisions to close the 0016 gap:** 0017→0016, 0018→0017, 0019→0018. Update every
  reference to them in `docs/`, code comments, stories and `CLAUDE.md`.
- **Remove `reference/` paths from committed code and docs (paths only):**
  - Tools (`tools/extract-adw-tokens.mjs`, `tools/build-fonts.mjs`, `tools/build-icon-font.mjs`) and
    `containers/gtk-reference/` take the source location as an argument or environment variable,
    without a hard-coded default under `reference/`. Document this in the README.
  - Delete `docs/reference-versions.md` and the §14 commit-hash item.
  - Keep the `// adw: widgets/…` traceability comments; they cite upstream files, not the folder.
  - Grep `projects/`, `tools/`, `containers/`, `e2e/`, `.storybook/`, `docs/` for `reference/`.
- **Terra themes:** remove the orion-fusion / lowlight item from CLAUDE.md §14.
- **SPDX headers:** make the three generators write the header into their `*.generated.scss`
  output, then re-run them. Add the header to `vitest.shims.d.ts` and `.storybook/typings.d.ts`.
- **README:** add install steps and peer dependencies, the services, per-entry-point imports, the
  icon font asset and the settings component (Domain B).
- Still open for the maintainer (not agent work): icon-set provenance for `NOTICE`.

## Domain B: Theming services and a reusable settings component (one agent)
- **Colour scheme from the system, current best practice:**
  - `ThemeService` 'system' follows `prefers-color-scheme` and `prefers-contrast` live.
    Listen through CDK `BreakpointObserver` / `matchMedia` change events; stay SSR-safe.
  - Set `color-scheme: light dark` on `:root`, and pin it with `data-ac-color-scheme`, so native
    controls and scrollbars follow.
  - Support explicit prefer-light / prefer-dark the way StyleManager does: follow the system when it
    states a preference, otherwise use the app's default.
- **Persist theme and accent:** add `THEME_STORAGE` / `ACCENT_STORAGE` (the same pattern as density
  and font) and restore them in `provideAdwaitaClinical()`.
- **System accent:** a 'system' accent option uses CSS `AccentColor` where it is supported (with a
  feature check) and falls back to the configured default. Keep the AA policy (darken-fill) for
  runtime colours.
- **Settings component for apps:** a new `settings` entry point.
  - `AdwAppearanceSettings` is a preferences group with rows for colour scheme, contrast, density,
    font and accent, built from the toggle group, combo row, switch row and colour swatches.
  - It is wired to the services and works inside a preferences page, an `AdwPreferencesDialog`
    (Domain E) or a plain page.
  - Inputs choose which rows are shown. Ships with a harness, tests, stories and localised strings.
- **Storybook:** route the toolbar (`.storybook/preview.ts:79–89`) through the services instead of
  writing the attributes directly.

## Domain C: Missing style rules and utilities (one agent; avoid `card/`, `column-view/` while D/F run)
- **Bugs:**
  - Add a global `.view` utility (`_views.scss` L1–18, including `:disabled` / `:selected`) in
    `styles/_utilities.scss`. This fixes the calendar's background (`calendar/calendar.scss:9`).
  - Make split buttons in toolbars and header bars flat (`_toolbars.scss` L64–66, in
    `header-bar/_toolbar.scss`).
- **Utilities:** `.icon-dropshadow` and `.lowres-icon` (`_common.scss` L79–93) on `adw-icon`
  (`filter: drop-shadow`).
- **Cards:** `button.card:checked` and its hover / active / open-popup / osd states
  (`_buttons.scss` L345–359), plus `menubutton.card > button`.
- **Text area:** `textview.inline` (`_views.scss` L31–40) as an `inline` variant of `AdwTextArea`.
- **Lists:** section headers (`listview > header`, `.rich-list > header`; `_lists.scss` L40–45, L113–116).
- **Scroll area:** a public hook for undershoot / overshoot (`_scrolling.scss` L129–166), e.g. an
  `adwScrolledWindow` directive with undershoot classes built on the existing mixins.
- **Smaller rules:**
  - `adw-spinner` disabled opacity (`_spinner.scss` L1–11).
  - A popover reset for `.adw-toolbar`.
  - `.navigation-sidebar` on flow-box children (`_sidebars.scss` L126–209).
  - The empty sidebar's status page uses `.compact` (`_sidebars.scss` L248–250).
- **Formerly "skip" widgets.** Add each one unless it conflicts with existing navigation; record any skip.
  - `GtkStackSwitcher` (`stackswitcher`, plus the `%needs_attention` dot in `_common.scss` L95–114)
    and `GtkStackSidebar` (`stacksidebar`) as alternative switchers for `AdwViewStack`.
  - `AdwViewSwitcherTitle` (deprecated upstream; probably redundant with a view switcher in the
    header bar title, so the agent decides).
  - `button.font` (a font chooser button, perhaps limited to the bundled families).
  - `AdwTabButton` (`tabbutton`), together with the tab overview (Domain E).
  - Scale `.fine-tune`: Shift-drag precision. The agent checks whether it is feasible on
    `input[type=range]`, perhaps with a custom pointer drag.

## Domain D: API completeness of existing widgets (two agents, split by entry point)
- **D1: `dialog/`, `spin-button/`, `list/`, `status-page/`**
  - Alert dialog: change a response's `enabled` / label while the dialog is open (today
    `alert-dialog.ts:259–277` copies them once).
  - `AdwDialogRef.canClose` as a signal; dialog `followsContentSize`.
  - Spin button / spin row: custom text parse and format (GTK `input` / `output` signals), e.g. times
    or durations.
  - Status page: an image / illustration slot (`paintable`).
  - Rows: `titleSelectable`.
  - `AdwLinkRow` (Domain E) also lives in `list/`, so the same agent does it.
- **D2: `view-stack/`, `navigation/`, `tab-view/`**
  - View stack: `hhomogeneous` / `vhomogeneous`.
  - Navigation view: a `replaced` output, page `showing` / `hiding`, and forward navigation
    (Alt+Right, mouse Forward button; `get-next-page`). The agent checks the router interplay
    (decision 0016 after the renumber).
  - Tab view: a context-menu hook (`setup-menu`; a menu template on the tab), `closeOtherPages` /
    `closePagesBefore` / `closePagesAfter`, and programmatic reorder with a `pageReordered` output.
- Popover menu `inline-buttons` / `circular-buttons` sections (`_menus.scss` L10–56), from the
  M3 deferred list: style and API in `menu/`.
- Toast custom title as a template slot (no markup), from the M3 deferred list.

## Domain E: New widgets from libadwaita (one agent each, after A; add inventory rows first)
- **`AdwPreferencesDialog`:** preferences pages in a dialog, with search; the natural home for `AdwAppearanceSettings`.
- **`AdwBreakpointBin`:** breakpoints based on the container's size (ResizeObserver or container
  queries). Also apply / unapply outputs on `adwBreakpoint` (`src/lib/breakpoint.ts`).
- **App-wide keyboard shortcuts:** turn `AdwShortcutRegistry` into a key-binding and dispatch service,
  and open the shortcuts dialog with Ctrl+? (adw-application.c).
- **`AdwWrapBox`:** justify, last-line justify, natural line length, wrap-reverse.
- **`AdwMultiLayoutView` / `AdwLayout` / `AdwLayoutSlot`:** move children between layouts with
  `ViewContainerRef` moves (no re-creation). Skip with a decision if it fights Angular's view model.
- **`AdwLinkRow`:** done by D1.
- **`GtkEditableLabel`:** a click / Enter to edit inline label with CVA. F needs it.
- **Animation API:** `AdwTimedAnimation`, `AdwSpringAnimation` and the easing set in TypeScript,
  built on the Web Animations API. Prefer CSS transitions and animations everywhere; use the API only
  where CSS can't follow the motion (swipes, drags, interrupted springs). Keep `_spring.scss` as the
  CSS path. *Changed by decision 0032: the easing set is Sass (`easing()`), and there are no
  TypeScript animation classes; swipe-driven springs are decided with the swipe tracker.*
- **`AdwCarousel`** with indicator dots / lines and a **shared swipe tracker**: generalise the
  bottom sheet's `__SheetSwipe`, then reuse it for carousel and swipe-back in the navigation and
  split views.
- **Tab overview + `AdwTabButton`:** remove `_tab-view.scss` overview / thumbnails / grid from the
  inventory's Excluded list; thumbnails need a decision on how to snapshot DOM content (or use a
  live scaled clone).
- **`AdwFadingLabel`:** a mask-image fade, offered alongside the current ellipsis (the tab title
  "Differs" note may switch back to the fade). *Done: tab titles use the fading label (decision 0038).*
- **`AdwBin`:** check that it is meaningful in Angular (`ng-content` already covers it); record a
  skip if not.
- **`AdwAdaptivePreview`:** a dev tool, probably a Storybook addon or decorator (device frames and
  sizes) rather than a library export.

## Domain F: Drag and drop and data views (one agent, after E's editable label)
- **Drag and drop wherever upstream supports it:**
  - Column view rows (`button.dnd`, `:drop(active)` → `[data-drop-active]`).
  - Tab bar reorder (removing it from Excluded).
  - Colour swatches.
  - List and sidebar rows.
  - Column header reorder.
  - Needs a decision record for `@angular/cdk/drag-drop` (CDK is allowed; this module isn't
    listed). Keyboard alternatives are required for every drag (WCAG 2.5.7).
- **Column view:**
  - Undershoot under the sticky header (with C's scroll hook).
  - Column resizing and reordering.
  - Editable cells (`_column-view.scss` L117–125, with `AdwEditableLabel`).
- **Grid view:** virtual scrolling with CDK `scrolling`.
- **Colour chooser:** the checkerboard behind translucent swatches and the "Customize" context menu,
  from the M3 deferred list.

## Domain G: GTK reference screenshots (one agent, Podman; after A changes the container's source path)
- Capture the five missing scenes: `bottom-sheet`, `navigation-view`, `split-views`,
  `view-switcher`, `tab-view`. This ticks view stack, tab view, navigation view and
  overlay split view, and completes the bottom sheet and navigation split view pairs.
- Add scene support for scrolling the demo sidebar further and waiting out (or turning off) page
  transitions. Then capture the dialog, alert dialog, toast, shortcuts dialog, calendar, paned and expander.
- Add pairs for preferences, flow box, clamp, card, menu bar and search / action bar, and for every
  new widget from C, D and E.
- Make `e2e/gtk-reference/compare.spec.ts:22` fail on missing screens instead of skipping them.

## Domain H: CI, browsers, i18n (one agent, last)
- **CI:** a GitHub Actions workflow using `npm install`, since the lockfile stays ignored. It runs
  lint, unit, stories, the library build, Storybook built with `$accent-contrast-strict: true`, and
  e2e in a container.
- **Baselines and browsers:**
  - Linux visual baselines (generated in the container) next to the darwin ones.
  - Playwright Firefox and WebKit projects, at least for a11y and a fonts / icon-font smoke test.
  - One non-default accent mode in the e2e `MODES`.
- **i18n:**
  - `npm run i18n:check` reports completeness per locale.
  - Seed every remaining string from Terra where it matches (15 locales have 111 of 115 untranslated).
  - Mark the rest for translation. The maintainer supplies the real translations.

---

## Order and parallelism
1. **A**, with C's two bugs.
2. **B**, and in parallel D1, D2, and C (excluding `card/`), each in its own worktree with no overlapping entry points.
3. **E**: preferences dialog (it needs B's settings component); then the editable label, swipe
   tracker and animation API; then carousel, tab overview, wrap box, layouts, the rest.
4. **F** (needs the editable label, the scroll hook and the tab overview decisions).
5. **G**, then **H**: these capture and baseline everything above.

## Verification (per domain)
- `npm test`, `npm run test:stories`, `npm run i18n:check`, and the library build.
- `npm run e2e` (visual / a11y / text-spacing in all eight modes), with updated baselines committed.
- `npm run gtk-reference:capture` for G, with the source path now passed in.
- Tick the matching `docs/status.md` boxes. Add inventory rows and decision records for new widgets,
  the drag-drop module, and the tab overview / DnD exclusion changes.
