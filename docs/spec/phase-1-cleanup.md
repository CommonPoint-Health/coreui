# M5 – Phase 1 platform-first cleanup

Draft, 2026-11-22. Milestone M5 in `widget-inventory.md`; progress in `status.md`.
M6 (gap closure, `phase-1-gap-closure.md`) resumes after M5, and Phase 2a waits for both (decision 0046).

## Context
M0–M4 and M6 domains A–D were built with a short list of CDK modules the library *may* use
(CLAUDE.md §2, decision 0012). A review on 2026-11-22 found that this framing pushed
components toward hand-written code. Several components reimplement what HTML, CSS, Angular
or the CDK already provide, and some CDK modules on the list are not used at all. Other
components build on lower layers but don't say why they stopped where they did.

M5 changes the rule and brings the existing code in line with it, before M6 adds more widgets.

### The rule (platform first)
Use the lowest layer that does the job. When a higher layer is needed, build on the one below
instead of replacing it.

1. **HTML**: native elements and attributes (`<button>`, `<input>`, `<dialog>`, `popover`,
   `inert`, `hidden="until-found"`).
2. **CSS**: layout, state, responsiveness, motion (container queries, `:has()`, `:autofill`,
   `light-dark()`, `linear()`, `interpolate-size`).
3. **Angular**: core, forms, router, `animate.enter` / `animate.leave`.
4. **Angular CDK**: any module, by default. There is no approved list.
5. **Our own code**: only for what is left. It extends the layer below (as `popover-menu`
   drives the CDK `FocusKeyManager` rather than handling keys itself) and states its reason in
   one line where it is written. A reason that applies to more than one component goes in a
   decision record.

Rules for every domain: CLAUDE.md conventions and the §11 definition of done. A refactor is a
change of foundation, not of behaviour: keyboard, ARIA, visuals and public API stay the same
unless an item says otherwise, and existing unit tests, harnesses and visual baselines must pass
unchanged. When a lower layer turns out not to fit, the agent records why (in the code, the
audit table, and a decision if it is a pattern) and keeps the current code.

### Already settled (do not redo)
These are custom on purpose and documented. List them in the audit table with their reason.
- Popover menu and menu bar not on CdkMenu (`status.md`, M3 popover menu): sliding submenus and
  the moved menu element. They already use `FocusKeyManager`.
- `CpuiBreakpointBin` measuring with a ResizeObserver (decision 0029): container queries cannot
  evaluate libadwaita's conditions or switch templates.
- The swipe tracker on touch events (decision 0033).
- Motion in CSS, no animation classes (decision 0032).
- Progress bar and level bar with ARIA roles instead of `<progress>` / `<meter>`: the native
  elements can't take GTK's look, and the level bar draws separate blocks.
- Flow box measuring its widest child: CSS grid can't auto-fill columns sized to their content.
- Paned divider: CSS `resize` has no keyboard support (decision 0015).
- 2-D arrow-key movement in flow box, calendar and column view: the CDK key managers are 1-D.

---

## Domain A: The rule, docs and audit (one agent, first)
- **CLAUDE.md:**
  - §2: replace the "Headless help" row with the rule above.
  - §5 / §6: add the rule as a convention.
  - §6.3: let the `dark` mixin be written with `light-dark()` (Domain D) instead of requiring
    the media query plus pinned-attribute form. `high-contrast` keeps its current form.
  - §11: add to the definition of done: "built on the lowest layer that fits; exceptions
    explained".
- **Decision 0041 – Platform first:** the rule, and that it replaces the "may be used" framing
  of 0012. Later M5 decisions go in the 0041s.
- **Correct decision 0012:** it says the popover menu, menu button and menu bar sit on
  CdkMenu. They do not; add a note pointing to the reason in `status.md` and update its row in
  `decisions/README.md`.
- **Inventory:** the Dropdown row says "CDK listbox in a popover"; correct it to what the
  dropdown is built on after Domain B.
- **Audit table** in `status.md` under M5: one row per entry point and component: what it is
  built on (HTML / CSS / Angular / CDK module / own code) and, for own code, why. Fill it from
  this spec, then let each domain update the rows it changes.
- **Moved from M6 Domain F:** the drag-and-drop foundation decision (`@angular/cdk/drag-drop`,
  keyboard alternatives for WCAG 2.5.7). The drag-and-drop work itself stays in M6.
- **Review the proposed decisions 0028–0033** against the rule before they are accepted.

## Domain B: Keyboard and selection on the CDK (one agent)
- **Roving focus with `FocusKeyManager`** (wrap, Home / End, RTL through
  `withHorizontalOrientation`, skipping disabled items, typeahead where the APG pattern has it)
  in place of the hand-written arrow-key handling and `tabStop` bookkeeping in:
  - `sidebar/sidebar.ts`
  - `tab-view/tab-view.ts`
  - `toggle-group/toggle-group.ts`
  - `color-chooser/color-chooser.ts` (palette and custom rows)
  - `settings/appearance-settings.ts`
  - `menu/menu-bar.ts`
  - `list/list-base.ts` (the 1-D part; flow box keeps its 2-D override)
- **CDK listbox:** try `CdkListbox` / `CdkOption` for the dropdown (currently a hand-built
  `ActiveDescendantKeyManager`) and for `list-base`'s selectable modes (single / browse /
  multiple, CVA). Rows that contain controls may be a reason to keep `list-base` custom;
  record the outcome either way.
- **Selection state:** where `list-base`, flow box and column view keep their own selection,
  use the CDK `SelectionModel` (`@angular/cdk/collections`).
- **First focusable element:** replace the selector string in `navigation-page.ts:205` with the
  CDK `InteractivityChecker`. The selector strings in `list-base` and `column-view` check
  whether a click landed on something interactive; keep them, with a one-line reason.
- **IDs:** replace the module-level `nextId++` counters with one shared helper built on the
  CDK `_IdGenerator` (semi-private API; record that in the decision). Files: `dropdown/dropdown.ts`,
  `dropdown/option.ts`, `dropdown/dropdown-base.ts`, `calendar/calendar.ts`, `card/frame.ts`,
  `color-chooser/color-chooser.ts`, `color-chooser/color-button.ts`, `dialog/alert-dialog.ts`,
  `dialog/dialog.ts`, `popover/popover.ts`, `list/list-base.ts`, `menu/popover-menu.ts`,
  `menu/split-button.ts`.

## Domain C: Observers, motion and media (one agent; avoid the files Domain B owns)
- **Observers:** 15 `ResizeObserver` / `MutationObserver` instances in 13 files (tooltip, paned,
  toolbar view, breakpoint bin, flow box, clamp, preferences dialog, alert dialog, popover,
  popover menu, avatar, bottom sheet, header bar).
  - `MutationObserver` → the CDK `ContentObserver` (`@angular/cdk/observers`).
  - `ResizeObserver` → decide whether to use `SharedResizeObserver`
    (`@angular/cdk/observers/private`, semi-private) or keep the native observer behind one small
    shared helper. Record the decision; apply it everywhere.
  - For each observer, first check whether CSS can do the job instead (a container query or
    `:has()`); for example, whether the toolbar view's bar heights are needed outside CSS.
- **Reduced motion:** `toast.ts:383` and `navigation-view.ts:260` call `matchMedia` directly,
  against the rule in `status.md` (M0) that media queries go through the CDK. Drop the checks:
  wait on `element.getAnimations()` the way `dialog-container.ts` does. Under the `motion` mixin,
  reduced motion means there are no animations, so the wait ends at once. This also removes
  navigation view's 600 ms `setTimeout` fallback and its `animationend` / `transitionend`
  bookkeeping.
- **Leave animations:** evaluate Angular's `animate.leave` for toast dismissal (the `hiding`
  state, `inert` and `onAnimationEnd`). Replacement may still need its own handling; record
  where `animate.leave` stops fitting.
- **Disabled links:** the capture-phase click blocker is copied in `button/button.ts`,
  `link/link.ts` and `card/card.ts`; make it one internal directive.

## Domain D: HTML and CSS (one agent)
- **Expander and expander row:** collapsed content can't be found with the browser's
  find-in-page. Use `hidden="until-found"` (and `beforematch` to expand) or `<details>` /
  `<summary>` with `::details-content`, keeping the current look and animation. Check browser
  support first; if it falls short, record that and keep the current markup.
- **Entry row and autofill:** `entry-row`'s empty state reads only the text signal, so the title
  can cover a value the browser autofilled before the user touched the page. Verify, then treat
  `:autofill` as non-empty in CSS; use the CDK `AutofillMonitor` only if CSS can't.
- **Dark scheme with `light-dark()`:** pinning the scheme sets `color-scheme` on `:root`, and
  colours use `light-dark()`, so each dark rule is written once instead of twice. The tokens come
  from `tools/extract-adw-tokens.mjs`: change the generator, never the generated file. The
  `dark` mixin's four uses in components move to `light-dark()` or keep the mixin, case by case.
- **Overlays (decision only, no rewrite in M5):** compare the `popover` attribute with CSS
  anchor positioning against the CDK overlay (popover, tooltip, popover menu), and native
  `<dialog>` with `showModal()` against CDK Dialog (dialog, alert dialog). For each, record what
  the platform covers, what the CDK would still add, browser support, and what moving would
  cost. If moving is worth it, schedule it as its own item.

## Domain E: Angular (one agent, after A)
- **`@angular/aria`:** evaluate Angular's headless package (tabs, toolbar, listbox, grid, tree)
  against Domain B's results. Adding it is a new runtime dependency, so it needs a decision
  (CLAUDE.md §12) whatever the outcome.
- **Other CDK modules for Phase 2:** note in the audit table where `scrolling` (column view,
  grid view), `stepper`, `tree` and `drag-drop` will be the foundation, so M6 and Phase 2 start
  from them.

---

## Order and parallelism
1. **A** first: the rule, the corrected docs and the audit table.
2. **B**, **C** and **D** in parallel, each in its own worktree. B owns the files it lists; C and
   D avoid them until B is merged.
3. **E** once B's CDK listbox and key manager results are in.
4. Then M6 resumes with its open domains (E–H). Its remaining widgets (wrap box, carousel, tab
   overview, fading label …) are built under the rule from the start.

## Verification (per domain)
- `npm test`, `npm run test:stories`, `npm run i18n:check`, and the library build.
- `npm run e2e` (visual / a11y / text-spacing in all eight modes) with **no** baseline changes,
  except where an item changes behaviour on purpose (find-in-page, autofill); commit those
  baselines with a note.
- Keyboard checks per APG pattern for every component Domain B touches, including RTL.
- Tick the matching `docs/status.md` boxes, update the audit table rows, and add a decision record
  for every lower layer that was tried and rejected.
