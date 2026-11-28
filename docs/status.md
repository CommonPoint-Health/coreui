# Status

One line per inventory row. Tick the definition-of-done boxes from CLAUDE.md §11.
Planning notes for the widget in progress go under its line.

## Phase 1

### M0 – Foundation
- [x] Design value extraction script (`tools/extract-adw-tokens.mjs`)
- [x] Re-run extraction against the upstream `libadwaita-main/src/stylesheet` and commit the diff
- [x] Accent configuration with WCAG check (`styles/_accent.scss`)
- [x] Typography, density, forced-colors design values (`styles/_typography.scss`, `_density.scss`, `_forced-colors.scss`)
- [x] Workspace, library, Storybook, Vitest, Playwright (decision 0001)
  - `npm test` (unit), `npm run test:stories` (stories in Chromium), `npm run test:tools` (build scripts),
    `npm run e2e` (visual / a11y / text-spacing against `npm run build-storybook`).
  - Visual baselines are per platform (`e2e/visual/__screenshots__/<platform>/`); darwin committed.
- [x] `_mixins.scss`, `_utilities.scss`, `adwLinked` (`styles/_linked.scss`)
  - Typography/colour foundation stories; axe clean in all modes.
  - AA fixes for success fill and `.dimmed` (decision 0002, `styles/_contrast.scss`).
  - `adwLinked` story: Controls/Button › Linked (M1); harness + unit tests done.
  - Undershoot is CSS-only (background-attachment local/scroll), no JS.
- [x] ThemeService, AccentService, DensityService, FontService, BreakpointService
  - `provideAdwaitaClinical()` restores saved density/font in an app initializer (async storage supported).
  - AccentService ports the Sass AA maths (OKLab + CSS Color 4 gamut mapping); unit tests prove parity with the Sass presets.
  - Breakpoints: libadwaita condition syntax → media queries (sp → em, so they follow text size); `*adwBreakpoint` with `else`.
  - Media queries go through CDK `BreakpointObserver` (SSR-safe: no match on the server).
  - The user-facing settings UI (scheme, density, font) needs M1 widgets (switch, toggle group); built then.
- [x] Icon font build + AdwIcon (`icon` entry point, harness, stories)
  - 683 icons / 806 glyphs, GTK rendering rules, layered multi-colour + dimmed parts (decision 0004).
  - Verified against the source SVGs on a contact sheet; forced-colors, dark, RTL checked in Chromium.
- [x] Icon source switched to the Adwaita Clinical icon set (`icons/`, decision 0006)
  - 1,189 icons / 1,371 glyphs (3 drawn for 32 px), 29 upstream-name aliases (`icons/aliases.json`).
  - Browser paint rules (authored stroke widths kept); stroke precision and conic fixes.
  - Every glyph compared with its SVG in Chromium (64 px pixel diff + overlays of the outliers).
  - Open: licence/provenance of the Adwaita-style part for NOTICE (maintainer).
- [x] Web font build: Adwaita Sans/Mono, OpenDyslexic (`tools/build-fonts.mjs` → `fonts/`, `_fonts.generated.scss`)
  - Null-transform WOFF2, byte-identical tables verified (decision 0003). Loads in Chromium; Firefox/Safari not yet tested.
- [x] GTK reference screenshot container (`containers/gtk-reference/`, `npm run gtk-reference:build|capture`).
  Removed in M6 (2026-11-23, decision 0045); the notes below are history.
  - GTK 4.25.1 and libadwaita main built from the upstream trees on Fedora rawhide (GLib 2.90.1); ministream fetched at the pinned tag (decision 0005).
  - Widget factory gets libadwaita's stylesheet through an LD_PRELOAD shim calling `adw_init()`.
  - Captures run `--privileged` (glycin's bwrap sandbox needs namespaces).
  - First screens committed: widget factory and adwaita demo × light, dark, hc, hc-dark, accent-teal.
    Per-widget scenes are added with each widget from M1 on.

M0 is complete.

### M1 – Controls
- [x] Button, Button content, Toggle button (`button` entry point)
  - Styles ported in libadwaita's rule order (equal-specificity rules depend on it); no literal colours
    (OSD/opaque shades are Sass values in `_mixins.scss`). Density sizes, logical properties.
  - All 8 modes checked by eye; forced-colors: real border, Highlight when pressed, GrayText when disabled.
  - Differs from libadwaita: flat + suggested uses accent-coloured text (libadwaita leaves accent-fg
    on no fill, 1:1 contrast).
  - Disabled buttons look like flat disabled ones, in every variant (decision 0007).
  - Fixed in `_mixins.scss`: `dark` / `light` / `high-contrast` / `compact` put the `:root` condition only on
    the first selector of a list (`&.a, &.b`); the rest leaked into every mode (seen on `.card.osd` and the
    suggested button's high-contrast outline and focus ring).
  - Visual suite blind spot: Playwright's default per-pixel `threshold` (0.2) passed a stale dark baseline
    whose fills had changed. Button baselines were regenerated from scratch; `threshold` is now 0.05
    and `maxDiffPixels` 0 (`playwright.config.ts`); every baseline passes at that tolerance.
  - Harnesses (`button/testing`), unit tests incl. CVA; stories Variants, Content, States, Toggle, Linked
    (closes the `adwLinked` story from M0); baselines committed; compared with the widget factory's togglebuttons.
  - Storybook's Vite now resolves `adwaita-clinical/<entry>` imports (`.storybook/main.ts`).
  - `npm run test:stories` no longer fails on the first run after a new import: the config pre-bundles
    every package the sources import (`vitest.storybook.config.mts`), so Vite re-bundles up front.
  <!-- Plan (2026-11-14)
  Sources: widgets/_buttons.scss (button, %button, buttoncontent), gtkbutton.c,
  gtktogglebutton.c, adw-button-content.c; APG Button (incl. toggle).
  - AdwButton = component on button[adw-button] / a[adw-button]; native
    semantics kept. Inputs map to libadwaita classes: variant → .suggested-action
    / .destructive-action, flat, pill, circular, raised, osd, opaque.
  - GTK's .text-button / .image-button / .image-text-button come from the child
    type; here from content queries (AdwButtonContent → image-text, a lone
    AdwIcon → image, otherwise text).
  - :checked → [aria-pressed='true']; :disabled → :disabled, [aria-disabled='true'].
    a[adw-button] cannot be natively disabled: aria-disabled + tabindex -1 + click blocked.
  - .keyboard-activating dropped: browsers already apply :active on Space/Enter.
  - Sizes from density: min-block-size --ac-control-min-height, inline padding
    from --ac-control-padding-inline (text-button +7px as GTK's 17 vs 10).
  - AdwToggleButton shares the base; `active` model + CVA, aria-pressed.
  - AdwButtonContent: icon + label, `canShrink` ellipsizes (title keeps full text).
  - Deferred: button.card (with AdwCard, M2), button.color (M3), stackswitcher /
    font / tabbutton (not ported or later widgets). Menu and split button wait
    for the popover (see below). -->
- [x] Link (`link` entry point)
  - `a[adw-link]` inline (`link` node); `standalone` / `button[adw-link]` = GtkLinkButton's `button.link`
    box. `visited` input for buttons (GTK tracks it; `<a>` also follows `:visited`). Disabled `<a>`:
    aria-disabled, tabindex -1, activation blocked.
  - All modes checked by eye; forced colors: LinkText / VisitedText / GrayText. Compared with the widget
    factory's link button.
  - text-spacing check fixed: it compared bounding boxes, so a wrapped inline link "overlapped" its
    neighbours; it now compares line fragments at the line height.
- [x] Switch (`switch` entry point)
  - `button[adw-switch]` with `role="switch"`, `aria-checked`; `[(active)]` + CVA. GTK's fixed 46 × 26
    geometry in both densities (meets 24 px). Slider animates 100 ms ease-out-cubic (gtkswitch.c), only
    without reduced motion; mirrored in RTL.
  - GTK's status shapes (`switch-on/off-symbolic`, off by default in GTK behind gtk-show-status-shapes)
    show in high contrast and forced colors, so colour never carries the state alone.
  - Invalid form controls (touched or dirty) set `aria-invalid` (role switch supports it).
  - Not ported: dragging the slider (gtkswitch.c pan gesture); clicks, Space and Enter toggle.
  - Delayed state (`state`, `stateSet`) added in the M6 API gap review (2026-11-24), below.
  - High contrast: checked keeps the accent fill on hover/active (the :root specificity of the
    high-contrast trough rules would otherwise win). Forced colors drawn with system colours.
  - All modes checked by eye; compared with the widget factory's switches.
- [x] Check / radio (`check` entry point)
  - `input[type=checkbox|radio][adw-check]`, `appearance: none`; the mark is `::before` masked with
    libadwaita's check / bullet / dash assets (inlined), filled with currentColor. GtkCheckButton's 3px
    padding is the input's margin (target spacing). `indeterminate` (check boxes only: `:indeterminate`
    also matches radios in an unchecked group), `selectionMode`.
  - Forms through Angular's built-in checkbox / radio accessors; `aria-invalid` from the element's
    NgControl (decision 0008).
  - All modes checked by eye; forced colors drawn with system colours. Compared with the widget factory.
  - Found while doing this: a page-relative pixel allowance hid a wrong baseline (see the Button notes);
    the visual suite now allows 0 differing pixels.
- [x] Toggle group (`toggle-group` entry point)
  - `adw-toggle-group` (radiogroup) + `button[adw-toggle]` (radio, `name`). Value = active toggle's name:
    `[(active)]` + CVA, `aria-invalid`. Roving tab stop; arrows move and activate (APG / native radios;
    libadwaita's arrows only move focus), mirrored in RTL, skip disabled toggles, wrap.
  - Separators are `::before` on each toggle after the first, hidden next to a hovered, checked or
    focus-visible toggle (adw-toggle-group.c should_hide_separators) by sibling selectors.
  - Variants: vertical, homogeneous, flat, round, osd, disabled (group or toggle). Content classes as GTK.
  - Forced colors: system colours with `!important` (flat's fills out-specify the block otherwise).
  - All modes checked by eye; compared with the libadwaita demo's Toggle Groups page (new scene).
  - GTK reference container: the upstream `adwaita-icon-theme-master/` was removed (decision 0006), so the
    capture failed. GTK now uses `icons/` as its icon theme (with aliases); demo front pages re-captured.
    Per-widget scenes added (`adwaita-demo-buttons`, `adwaita-demo-toggles`).
- [x] Entry, Password entry, Search entry, Text area (`entry` entry point)
  - `input[adw-entry]`, `textarea[adw-text-area]`: native elements, Angular's built-in accessors (decision
    0008). Invalid + touched/dirty → `aria-invalid` and libadwaita's red `.error` (maintainer, 2026-11-14:
    validation errors may be red). `flat`. Sizes from density.
  - `adw-entry` wrapper draws the box around a projected input (GTK's `text` node): `adwEntryStart` /
    `adwEntryEnd` slots, `button[adwEntryIcon]` (24px target, GTK's 70 % icon opacity), `progress` bar
    (role progressbar). A click on the box focuses the text.
  - `adw-password-entry`: peek toggle (`aria-pressed`, switches the input type, stable label "Show Text"),
    Caps Lock indicator while focused (getModifierState), announced via LiveAnnouncer (GTK: role alert).
  - `adw-search-entry`: search icon, clear button while there is text (not a tab stop; Escape clears),
    `searchChanged` debounced by `searchDelay` (150 ms) and immediate when cleared, `stopSearch` on Escape.
    Native search decorations hidden.
  - Text area: the entry box + textview caret, vertical resize; text between the tags is kept.
  - `.linked` now joins entry wrappers too. All modes checked by eye, plus focus rings (normal, error,
    wrapper). Compared with the widget factory's entries.
  - First `$localize` strings: `adw.entry.progress`, `adw.password-entry.show`, `adw.password-entry.caps-lock`,
    `adw.search-entry.clear` ("Clear", Terra.searchField.clear).
- Translation catalogue (decision 0009): XLIFF 2.0 in `projects/adwaita-clinical/i18n/`, `messages.xlf`
  plus one `messages.<locale>.xlf` per Terra locale (19), shipped with the package. `npm run i18n`
  updates it from the `$localize` strings; `npm run i18n:check` (also in `npm run test:tools`) fails on
  missing or orphaned IDs. Terra seeds via `tools/i18n-terra-seeds.json`: `adw.search-entry.clear` is
  translated in 15 locales (not `ar`, `fi-FI`, which Terra lacks); `en`/`en-US` are the source. Everything
  else is `initial` (needs translation). Storybook's locale toolbar loads the locale's translations
  (reloads the preview iframe on change).
  - After the merge into `m1-button`: `adw.spin-button.*`, `adw.spinner.label` and `adw.avatar.label` added
    (state `initial`). `adw.spinner.label` ("Loading") is not seeded from Terra's "Loading..."
    (`Terra.Overlay.loading`): not the same string, and screen readers may read the dots.
- [x] Spin button (`spin-button` entry point)
  - `adw-spin-button`: entry box with its own text field (role spinbutton, aria-valuenow/min/max/valuetext)
    and decrease / increase buttons (GTK's value-*-symbolic). Value `number | null`: `[(value)]` + CVA,
    `aria-invalid` + red `.error`. Not a native number input (its own arrows, English-only decimals).
  - GTK keys: ↑/↓ step, Page Up/Down page (default 10 steps), Ctrl+Home/End and Ctrl+Page Up/Down to the
    limits; plain Home/End stay text editing. Typed text applies on Enter / blur: clamp, `snapToTicks`,
    non-numbers revert, empty → null. `digits` and `LOCALE_ID` formatting / parsing (Intl).
  - Buttons: disabled at the limits unless `wrap` (wraps only from the limit itself, emits `wrapped`, as
    gtk_spin_button_real_spin); hold to repeat (500 ms, then 50 ms); not tab stops; keep focus in the text.
    32px wide (GTK's 22px + image-button padding).
  - `vertical` variant. `.linked` joins it. All modes checked by eye; compared with the widget factory.
  - New strings: `adw.spin-button.decrease`, `adw.spin-button.increase` (in the catalogue; no Terra match).
  - Not ported: GTK's middle-click page step and right-click jump to a limit (the web has a context menu there).
- [x] Scale (`scale` entry point)
  - `input[type=range][adw-scale]`: native slider (role, keys, Angular's range accessor, decision 0008);
    `min` / `max` / `step` / `vertical` inputs set the attributes; `[(value)]`; `aria-invalid`.
  - Trough = track pseudo-element, slider = thumb (24 × 18, logical sizes so vertical swaps them), highlight
    = gradient up to `--ac-scale-fill`, kept in step with the value (input events, form control events,
    after render). WebKit and Firefox pseudo-elements. Vertical: native `writing-mode` range, minimum at the
    bottom. RTL mirrors. Focus ring on the slider.
  - `adw-scale` wrapper: GTK marks (before / after, aligned with the slider's travel; vertical marks share
    the slider's writing mode, labels upright) and the value label (`drawValue`, `valuePosition` top / bottom /
    start / end, `digits`, LOCALE_ID). Both `aria-hidden`: the input carries the value.
  - All modes checked by eye, plus focus and keys; compared with the widget factory's scales.
  - Not ported: `.fine-tune` (GTK's Shift-drag precision mode; browsers have no such drag mode), `.color`
    scales (M3 colour chooser), the `fill` node (buffer level).
- [x] Level bar (`level-bar` entry point)
  - `adw-level-bar`, role meter. `value` / `min` / `max`, `mode` continuous | discrete (one block per unit),
    `inverted`, `vertical` (from the top, as GTK), `offsets` (GTK's low / high / full defaults; the fill takes
    the first offset at or above the value, gtk_level_bar_update_level_style_classes). Colours as libadwaita:
    low = warning, high = accent, full = success. Forced colors: Highlight fill, outlined empty blocks.
- [x] Progress bar (`progress-bar` entry point)
  - `adw-progress-bar`, role progressbar. `fraction`, `indeterminate` (activity mode: a fifth-width block
    bouncing; still under reduced motion; aria-busy, no value), `showText` (LOCALE_ID percentage) / `text`
    (also aria-valuetext), `inverted`, `vertical`, `osd`. GTK's `pulse()` stepping is not ported: the
    indeterminate animation runs by itself (Phase 2a, Domain D3).
  - Both: all modes checked by eye; compared with the widget factory.
- [x] Spinner (`spinner` entry point)
  - `adw-spinner`: SVG ring (15 %) + arc, stroke = size / 8, in currentColor; 16–64px (`size` /
    `--ac-spinner-size`). The arc follows adw-spinner-paintable.c exactly: a 1.2s linear rotation plus the
    arc ends from get_arc_start / get_arc_end over the 2.65π cycle (1.59s), sampled into 80 keyframes by
    Sass. Reduced motion: libadwaita's resting frame (libadwaita itself keeps spinning; the inventory asks
    for reduced motion to be respected). Busy `progressbar` named "Loading" (`label`), or `decorative`.
- [x] Avatar (`avatar` entry point)
  - `adw-avatar`: image (`src`, falls back on error) → initials (`showInitials`, GTK default off) → icon
    (`iconName`, adw-avatar-default-symbolic). Colour = g_str_hash(text) % 14 + 1, checked against GLib's
    own g_str_hash in the reference container; initials and "Avatar of %s" as adw-avatar.c; `.contrasted`
    under 25px; initials fitted with update_font_size's formula, re-fitted on resize (fonts, user text
    spacing). Palette in `styles/_avatar-colors.scss`. No text: decorative, gray (libadwaita: random colour).
  - Both: all modes checked by eye, spinner animation frames checked with motion on; compared with the
    libadwaita demo's Spinner and Avatar pages (new scenes, reached by scrolling the demo sidebar).
- Avatar fix (2026-11-15): initials in OpenDyslexic came out wider than small avatars and were clipped (GTK's
  update_font_size scales by the line height, and OpenDyslexic's is tall); the size is now also capped so the
  initials stay 1px inside the circle (Adwaita Sans never reaches the cap), and the measurement keeps a normal
  line height under user text-spacing styles. The text-spacing check failed only when the fit ran before
  OpenDyslexic loaded; it now also waits a few frames after the overrides for re-fitting components.
- [x] Tooltip (`tooltip` entry point)
  - `[adwTooltip]` directive on CDK Overlay: below the element, centred, 4px gap (gtktooltip.c anchor
    padding), flipped above / pushed into the viewport; `adwTooltipPosition` below | above | start | end.
    Text wraps at 50ch (gtktooltipwindow.ui). Timing from gtktooltip.c: 500ms hover, 60ms browse mode within
    500ms of the last tooltip. APG / WCAG 1.4.13: shows on keyboard focus, stays while hovered, Escape
    dismisses (without closing a dialog around it). Text as the element's description via CDK AriaDescriber
    (skipped when it equals the aria-label); the box is aria-hidden. No touch tooltips; disabled native
    controls get no pointer events (documented: wrap them).
  - `adw.core` now emits CDK's overlay structural styles (base layer).
  - The tooltip re-positions when its box changes size (ResizeObserver): it opened before the web font
    loaded and stayed centred on the fallback font's width, 3px off. The first baselines had that error.
  - All modes checked by eye; compared with the libadwaita demo's "Main Menu" tooltip (new hover scene).
- Split button, Dropdown: open a popover; moved to M3 (decision 0012).

M1 is complete. Split button and Dropdown moved to M3 (decision 0012).

### M2 – Lists and containers
Scope (decision 0010): Combo row waits for the M3 popover, with Dropdown; Flow box / grid view is built
(flexbox). First group in this pass: Card / frame / separator, Boxed list, Action row.
- [x] Card / frame / separator (`card` entry point)
  - `button[adw-card]` / `a[adw-card]`: GTK's `button.card` (hover / active overlays from `$view_hover_color` /
    `$view_active_color`, focus ring −1px, disabled at `--disabled-opacity`; disabled links blocked as AdwButton).
    The static `.card` stays the global utility; `.frame` added as a utility (border only).
  - `adw-frame`: GtkFrame's label inside the top edge (`label`, `labelAlign`), role group named by the label,
    content clipped to the radius. `hr[adw-separator]`: native separator, `orientation` (aria-orientation when
    vertical), `spacer` (role none).
  - Forced colors: card and frame borders, Highlight on hover, GrayText when disabled.
  - All modes checked by eye on the baselines. No GTK scene of its own: the widget factory has no card; the
    card look matches the boxed lists on the demo's Boxed Lists page.
  <!-- Plan (2026-11-14)
  Sources: widgets/_misc.scss (.card L201–242, frame/.frame L4–19, separator L21–36),
  widgets/_buttons.scss button.card (L328–350, deferred from M1), gtkframe.c (role group),
  gtkseparator.c (role separator).
  - Static `.card` stays the global utility (styles/_utilities.scss). AdwCard = button[adw-card] /
    a[adw-card]: `.card.activatable` hover/active overlays, button.card reset, osd input.
    Disabled <a> as AdwButton (aria-disabled, tabindex -1, click blocked).
  - AdwFrame `adw-frame`: border + card radius, optional `label` → role group + aria-labelledby.
    `.frame` (border only) becomes a utility class.
  - AdwSeparator `hr[adw-separator]`: native separator; orientation (aria-orientation), spacer
    (role none, 12px). -->
- [x] Boxed list, list box (`list` entry point)
  - `adw-list-box` (plain: `separators`, `richList`) and `adw-boxed-list` (`separate`) share one base. Selection
    mode none: role list / listitem; Up / Down / Home / End move between the rows' activators and activatable
    widgets (radios, text fields and other arrow-using controls keep their keys). single / browse / multiple:
    APG listbox, options with roving tabindex; selection follows focus in single / browse (GTK), multiple has
    GTK's click (replace), Ctrl+click (toggle), Shift+click (range from the last toggled row), and APG's Space
    (toggle), Shift+arrows, Ctrl+A. `[(value)]` + CVA, `aria-invalid`. Dev-mode warning when an option holds
    a control.
  - Activatable rows: a stretched `button` (or `a` with `href`) under the row's content; the content passes
    clicks through except on controls. Focus ring on the row via `:has()`. `adw-list-box-row` for any content.
  - Forced colors: borders around the card and between rows, Highlight / HighlightText on selected rows
    (`!important`, the boxed-list fills are more specific), GrayText when disabled.
  <!-- Plan (2026-11-14)
  Sources: widgets/_lists.scss (list, row L5–101, .rich-list L103–120, %boxed_list_row L363–385,
  list.boxed-list L540–575, list.boxed-list-separate L576–), gtklistbox.c (roles list / list item,
  move_cursor bindings L740–760, selection modes); APG Listbox.
  - AdwListBox `adw-list-box` (plain list, separators, rich-list) and AdwBoxedList `adw-boxed-list`
    (separate) share one base. selectionMode none → role list / listitem; Up/Down/Home/End move
    between row activators only when one has focus. single/browse/multiple → APG listbox / option,
    roving tabindex, [(selected)] + CVA, aria-invalid.
  - Activatable rows: a stretched activator button over the row, under prefix/suffix controls
    (keeps listitem semantics, no nested interactive content); focus ring on the row via :has().
  - AdwListBoxRow `adw-list-box-row` for arbitrary content. -->
- [x] Action row (`list` entry point)
  - `adw-action-row`: title, subtitle, `iconName`, `titleLines` / `subtitleLines` (line clamp, ellipsis, full
    text in `title`), `subtitleSelectable`, `property`, `monospace`; `adwRowPrefix` / `adwRowSuffix` /
    `adwRowBody` (`.has-body`). `adwActivatableWidget` marks the control a row click activates; it is labelled
    by the title and described by the subtitle (GTK's relations) unless it has its own label.
  - Options are named by their content (title + subtitle): naming them by the title alone fails axe's
    label-content-name-mismatch.
  - Dimming is drawn in the row styles, not with `.dimmed` (a later layer): selected rows are not dimmed
    (4.4:1 on the accent tint; decision 0002, point 4). `.monospace` on the row is libadwaita's hook; the
    content restores the document font so only the property value is monospace.
  - Both: all modes checked by eye on the baselines, keyboard checked in Storybook (incl. RTL); compared
    with the libadwaita demo's Boxed Lists page (new `lists` scene).
  <!-- Plan (2026-11-14)
  Sources: adw-action-row.ui / .c, adw-preferences-row.c, widgets/_lists.scss row (L123–190),
  row.property (L446–476).
  - adw-action-row: title, subtitle, iconName, titleLines / subtitleLines, property, monospace;
    slots [adwRowPrefix] / [adwRowSuffix] / [adwRowBody] (.has-body). Flexbox + gap for GTK's
    border-spacing; logical margins.
  - activatableWidget: a control in the row; row clicks activate it, it gets aria-labelledby /
    aria-describedby from title / subtitle (GTK's relations). Otherwise `activatable` uses the
    list row's activator and emits `activated`. -->
- Combo row: moved to M3 (decision 0012).
- [x] Button row, Entry / password entry row, Switch row, Spin row, Expander row (`list` entry point)
  - Row base hooks: always-activatable rows (button row), rows whose own control is the keyboard stop (entry,
    spin: a click elsewhere on the row focuses it), and a widget from the row's own view (switch row). The
    selection `value` input moved to the rows that can be options (`adw-list-box-row`, `adw-action-row`), so
    value rows can use GTK's names: entry rows `[(text)]`, spin rows `[(value)]`, switch rows `[(active)]`.
  - `adw-button-row`: listitem + activator button named by the title; centred icons / heading title (ellipsized,
    full text in `title`); `variant` suggested (accent fill, outer ring) / destructive (red text).
  - `adw-switch-row`: its AdwSwitch is the activatable widget (named / described by title / subtitle). CVA.
  - `adw-entry-row` / `adw-password-entry-row`: own `<input>` labelled by the title `<label>`; empty state as
    update_empty (title large and centred, field invisible but focusable), title font-size animated 150ms
    (ADW_EASE, motion only). Edit icon, apply button (`showApplyButton`, Enter applies, `apply` /
    `entryActivated`), `.focused` ring, `editable` (read-only), `monospace`, invalid → aria-invalid + `.error`.
    Password: peek toggle (aria-pressed) and Caps Lock indicator (announced), reusing AdwPasswordEntry's strings.
    New string `adw.entry-row.apply` ("Apply"; not in Terra, state initial).
  - `adw-spin-row`: AdwSpinButton in the suffix, labelled by the title and described by the subtitle (a unit
    such as "mg"); row.spin look (no box, 30px round buttons). CVA. AdwSwitch and AdwSpinButton gained an
    `invalid` input (for wrapping rows); AdwSpinButton passes `aria-describedby` to its text field.
  - `adw-expander-row`: header with a disclosure button (aria-expanded / aria-controls), arrow turned 0.5 turn
    when collapsed (mirrored in RTL), accent when expanded; nested rows in a `role=list` revealed with GtkRevealer's
    250ms ease-out-cubic (grid rows 0fr → 1fr; hidden content is `visibility: hidden`). The expander row is
    the nested rows' list (arrow keys move between them). `showEnableSwitch` / `[(enableExpansion)]`.
  - Row labels take their direction from their text (`unicode-bidi: plaintext`, as Pango) and stay aligned to
    the row's start: "72 bpm" no longer reads "bpm 72" in RTL. The first group's RTL baselines were updated.
  - text-spacing check: content hidden with `visibility: hidden` (a collapsed expander row) is skipped like
    `display: none`.
  - All modes checked by eye on the baselines; keyboard and focus rings checked in Storybook. Compared with
    the demo's Boxed Lists page scrolled down (new scenes `lists-rows-1` / `-2`: entry, password, spin, switch,
    toggleable expander rows). The demo's button rows are below where Broadway scrolls, so they have no
    reference screen. capture.mjs: a scene may only scroll, and `wheel` takes a repeat count (Broadway
    scrolls one fixed step per wheel event).
  <!-- Plan (2026-11-14)
  Sources: widgets/_lists.scss row.entry (L194–251), row.spin (L260–293), row.entry/row.spin (L295–317),
  row.expander (L387–444), row.button (L478–538), boxed-list expander rules (L540–575, L640–654);
  adw-button-row.ui/.c, adw-entry-row.ui/.c, adw-password-entry-row.c, adw-switch-row.c, adw-spin-row.c,
  adw-expander-row.ui/.c; APG Button, Switch, Spinbutton, Disclosure.
  - Row base gains hooks: rows that are always activatable (button row: stretched activator) and rows whose
    own control is the focus stop (entry / spin: a click elsewhere on the row focuses it, GTK pressed_cb).
    The activatable widget can also come from the row's own view (switch row).
  - adw-button-row: centred start icon / title (heading, ellipsized with title attr) / end icon, 40px min
    height; `variant` suggested | destructive. Activator button labelled by the title (GTK role button).
  - adw-switch-row: action row with its own AdwSwitch as the activatable widget; `[(active)]` + CVA.
  - adw-entry-row: owns its <input> (CVA, `[(value)]`), title is the <label>: large and dimmed while empty
    and unfocused, small above the text otherwise (GTK's empty animation, 150ms, motion only). Inputs type,
    autocomplete, inputmode, maxLength, editable, monospace, showApplyButton; outputs apply, entryActivated.
    Edit icon while not editing; apply button (suggested, circular) after a change while editing; Enter
    applies or emits entryActivated. `.focused` draws the row's focus ring. Invalid → aria-invalid + .error.
  - adw-password-entry-row: entry row with the peek toggle (flat suffix) and the Caps Lock indicator
    (announced), reusing the password entry's strings.
  - adw-spin-row: action row with its own AdwSpinButton (row.spin look: no box, circular 30px buttons),
    labelled by the title; inputs forwarded; `[(value)]` + CVA.
  - adw-expander-row: header (title, subtitle, icon, prefix / suffix, arrow adw-expander-arrow-symbolic) with
    a disclosure button (aria-expanded / aria-controls); `[(expanded)]`, `showEnableSwitch` +
    `[(enableExpansion)]`; nested rows in list.nested (role list), revealed with a 250ms ease-out-cubic
    height transition (GtkRevealer), `.empty` without rows. It is the nested rows' list.
  - AdwSwitch / AdwSpinButton get an `invalid` input so a row can pass its form state on. -->
- [x] Preferences page / group (`preferences` entry point)
  - The group is its rows' list (the expander row's pattern): role group named / described by title /
    description, inner `role=list` boxed list hidden without rows, arrow keys between its rows. The list
    internals are exported from `adwaita-clinical/list` as __ symbols for other entry points (not public API).
  - Group titles wrap instead of ellipsizing (GTK ellipsizes; wrapping keeps the full text visible).
  - The page clamps to AdwClamp's default 600px with a plain max width; tightening comes with AdwClamp (M4).
  - Checked by eye; visual baselines with the e2e run at the end of M2.
  <!-- Plan (2026-11-14)
  Sources: widgets/_preferences.scss, adw-preferences-page.ui/.c, adw-preferences-group.ui/.c.
  - adw-preferences-group: role group named by the title (.heading) and described by the description
    (.body .dimmed); `[adwHeaderSuffix]` (.single-line header at 34px when there is no description);
    rows go straight in, into a boxed list (role list) the group provides as their list; `separateRows`
    (.boxed-list-separate). The list is hidden while there are no rows.
  - adw-preferences-page: the page scrolls (overflow-y), content clamped to 600px (AdwClamp's default; the full
    clamp with tightening is M4), 24px 12px margins, 24px between groups; `description` (+ `descriptionCentered`)
    at the top, `[adwBanner]` slot above the scroll area; `title` names the page (aria-label). -->
- [x] Expander (`expander` entry point)
  - `adw-expander`: title `<button>` (aria-expanded / aria-controls, 6px radius focus ring) with the pan-end /
    pan-down arrow (AdwIcon picks pan-end's RTL glyph) at 70 % until hovered or pressed; content `hidden` while
    collapsed (GtkExpander has no animation). `label` or `[adwExpanderLabel]`, `[(expanded)]`, `disabled`.
  <!-- Plan: widgets/_expanders.scss, gtkexpander.c; APG Disclosure. adw-expander: a button (aria-expanded,
  aria-controls) with the pan-end / pan-down arrow (pan-end-symbolic-rtl in RTL; 70 % opacity, 100 % on hover)
  and the label (`label` input or `[adwExpanderLabel]`); content hidden when collapsed (GtkExpander does not
  animate). Focus ring on the title (6px radius). `[(expanded)]`. -->
- [x] Status page (`status-page` entry point)
  - `adw-status-page`: scrolls, centred vertically when there is room, clamped to 400px; 128 / 96 / 64px icon at
    --dim-opacity; title `.title-1` (`.title-2` when compact or spinner) with role heading (`headingLevel`,
    default 2) naming the page group; `spinner` shows a decorative 64px AdwSpinner and sets aria-busy.
  <!-- Plan: widgets/_misc.scss statuspage, adw-status-page.ui/.c. Scrolls; 36px 12px margins / 36px gaps
  (compact: 24px); content clamped to 400px; icon 128px (compact 96px) at --dim-opacity, `spinner` style shows a
  64px AdwSpinner; title .title-1 (compact / spinner .title-2) as role heading (`headingLevel`, default 2);
  description centred .body; child content below. Role group named by the title. -->
- [x] Banner (`banner` entry point)
  - `adw-banner`: `--banner-color` (libadwaita's #7d7d83 as the Sass default `$banner-color` in _mixins.scss)
    at 30 % over the window; centred `.heading` title, 3 lines max with ellipsis (full text in `title`);
    button (default / suggested) beside the title or wrapped below it by flex-wrap. GTK centres the title on
    the whole width with the button at the end; here it is centred in the space left of the button.
    Revealer as the expander row's (250ms ease-out-cubic); while hidden the content is inert and aria-hidden.
  <!-- Plan: widgets/_toolbars.scss banner, adw-banner.ui/.c. `--banner-color` (libadwaita's #7d7d83, a Sass default)
  at 30 % over the window colour; title .heading centred, up to 3 lines with ellipsis (full text in `title`);
  optional button (`buttonLabel`, `buttonStyle` default | suggested, `buttonClicked`) beside the title or
  wrapped below it (flex-wrap, GTK's 6 / 9px spacing, 84px minimum); revealed with GtkRevealer's slide-down
  (250ms ease-out-cubic), hidden content inert. Role group named by the title. -->
- [x] Flow box / grid view (`layout` entry point)
  - `adw-flow-box` on the list base: flex-wrap lines; per-line limits as min / max child widths
    ((100% − gaps) / n); `homogeneous` = CSS grid with auto-fill equal columns as wide as the widest child's
    natural width (measured with the content briefly at max-content, on child changes and host resize).
    GtkGridView's look is the homogeneous flow box; its virtualization is not ported (decision 0010).
    Since M6 Domain F `adw-grid-view` is the virtualized grid view, on CDK virtual scrolling.
  - Navigation keys are now a hook on the list base (`adjacent`): the flow box adds Left / Right (mirrored in
    RTL) and Up / Down to the nearest child in the line above / below by layout. Up / Down are checked by the
    Keyboard story's play function in Chromium (unit tests have no layout); that story is `no-visual`.
  - Default selection mode none (GTK: single): mostly used for layout on the web.
  <!-- Plan: widgets/_views.scss flowbox / gridview, gtkflowbox.c; decision 0010. adw-flow-box: flex-wrap, children
  at their natural width; `homogeneous` (GtkFlowBox:homogeneous, also GtkGridView's look) switches to CSS grid
  with equal columns sized from the widest child, between `minChildrenPerLine` and `maxChildrenPerLine` (GTK
  0 / 7); `columnSpacing` / `rowSpacing`. adw-flow-box-child: padding 3px, 6px radius, focus ring, hover /
  selected as libadwaita. Built on the list base (exported to library entry points as __ symbols): selection
  modes, listbox roles, and 2-D keys (Left / Right in reading order, Up / Down to the nearest child in the
  line above / below). Default selection mode none (GTK: single), since the web uses it mostly for layout.
  GtkGridView's virtualization is not ported. -->
- [x] Column view (`column-view` entry point)
  - `table[adw-column-view]` extends CdkTable (CdkTable / CDK_TABLE provided; the CDK's column, cell, row and
    sticky machinery unchanged). Read-only: role table, cells `cell`. With `selectionMode`, `activatableRows`
    or `tree` it sets role treegrid in ngOnInit, before the CDK creates cells (they read the role once), so
    the mode is fixed at start. `tr[adwRow]` registers with the table: roving tabindex (focused row, else the
    first selected value's row, else the first row; no DOM queries per row), aria-selected, aria-level /
    aria-expanded for trees, click / Ctrl / Shift selection (clicks on controls in cells are theirs),
    double click and Enter activate (`rowActivated`).
  - Keys as GtkListView plus APG treegrid: Up / Down / Home / End, Page Up / Down by the scroll container's
    visible rows, Space (Ctrl / multiple toggle), Shift extends, Ctrl+A; Right / Left expand, collapse, go to
    the first child / the parent (mirrored in RTL). Selection follows focus in single.
  - `th[adwSortHeader]`: header button, pan-up / pan-down indicator, aria-sort; same column flips, a new
    one starts ascending (GtkColumnViewSorter); the table's `[(sortColumn)]` / `[(sortDirection)]` /
    `sortChange`, the app sorts. `adw-tree-expander`: 16px indents per level, pan-end / pan-down arrow
    (click toggles without selecting); cells are not in the row's injector, so it finds its row via the DOM.
  - Header text at --dim-opacity, not 40 % (decision 0011). `.data-table` and compact density: 2px cell
    padding; row height from --ac-table-row-min-height. Forced colors: Highlight rows, header rule, the
    spacing borders painted Canvas (forced colors would draw them).
  - Not ported in M2: the undershoot under the sticky header, editable labels, drag and drop, column
    resizing / reordering. All done in M6 Domain F (decision 0040).
  <!-- Plan: widgets/_column-view.scss, _views.scss (.view), gtkcolumnview.c (role tree grid), gtktreeexpander.c;
  APG Table / Treegrid. table[adw-column-view] extends CdkTable (columns, rows, sticky header from the CDK).
  No selection and no activation: a native table. Otherwise role treegrid with focusable rows (GTK focuses
  rows): Up / Down / Home / End / Page Up / Down, Space selects (Ctrl toggles, Shift extends in multiple),
  Enter activates (`rowActivated`, also double click), Right / Left expand / collapse tree rows.
  `selectionMode` none | single | multiple, `[(selection)]`. th[adwSortHeader]: a header button with the
  sort indicator (pan-up / pan-down), aria-sort; the table holds `[(sortColumn)]` / `[(sortDirection)]` and
  emits `sortChange` (the app sorts its data). adw-tree-expander: indent by level, expander arrow,
  row aria-level / aria-expanded. Variants: `.data-table` (2px cell padding), column / row separators.
  Header text: libadwaita's 40 % currentColor fails AA, so it uses --dim-opacity (AA by construction,
  decision 0011); hover / active full colour. Row height from --ac-table-row-min-height; compact density uses
  the data-table padding. Undershoot below the sticky header. -->

- GTK reference for this group: the demo's Welcome page (a status page), a new `banner` scene (demo › Banner),
  and the widget factory's column view (page 1, top right), paired in `e2e/gtk-reference/pairs.ts`. The
  preferences page, expander and flow box have no GTK scene: the demo's pages that use them sit below where
  Broadway scrolls, and the widget factory's expander is on page 2 (no scene for it yet).

M2 is complete. Combo row moved to M3 (decisions 0010, 0012).

Deferred from M2 (not ported yet; each needs its own plan before it is built). All open ones are scheduled in M6, domain F:
- [x] Column view: the undershoot (scroll shadow) under a sticky header (M6 Domain F: a scroll-driven animation). The table is not its own scroll
  container, so it needs a scroll wrapper (or the M4 toolbar view's undershoot) to attach to.
- [x] Column view: editable cells (M6 Domain F; GTK's `editablelabel` in cells, `_column-view.scss` L117–125).
- [x] Column view: drag and drop (M6 Domain F; `button.dnd`, `:drop(active)`; only with a widget that accepts drops).
- [x] Column view: resizing and reordering columns (M6 Domain F) (GtkColumnViewColumn:resizable, header drag).
- [x] Grid view: virtual scrolling (M6 Domain F, `adw-grid-view`), rendering only the visible items (GtkGridView is a list-model view;
  the homogeneous flow box gives its look but renders every child; decision 0010).
- [x] Preferences page and status page: the full AdwClamp behaviour (tightening threshold, `.small` /
  `.medium` / `.large` classes). Both use AdwClamp since M4 (600 / 400 and 400 / 400, as their .ui files).

### M3 – Overlays, feedback and choosers
Scope (decision 0012): CDK menu and dialog may be used; Split button, Dropdown and Combo row moved here.
First group in this pass: Popover → Popover menu + Menu button → Split button → Dropdown → Combo row.
- [x] Popover (`popover` entry point)
  - `adw-popover` + `[adwPopoverTrigger]` (aria-haspopup / -expanded / -controls, `.has-open-popup`), or
    `show(anchor, focus)`. CDK Overlay: preferred side then the opposite one (GTK flips, never changes axis),
    pushed into the viewport. The box keeps the tail's 12px on the side facing the anchor, so flipping keeps
    its size. Arrow: SVG 24 × 12, tip at the anchor's centre, base clamped off the 15px corners
    (gtk_popover_get_gap_coords); no shadow, as GTK (in light mode it is barely visible, as in GTK).
  - autohide (default): focus to the first tabbable (`first` / `last` / `none`), outside click, Escape and
    focus leaving close it; focus returns to the anchor when it was inside. `[(open)]`, `closed`, lazy
    `ng-template[adwPopoverContent]`. `role` input for the menu / dropdown reuse.
  - `.osd` excluded from the global `.osd` utility (it would paint the whole box). Popover shadows are Sass
    values in `_mixins.scss`. Forced colors: CanvasText border and arrow edge.
  - Checked in Storybook: positions, flip, push, RTL, high contrast, OSD, keyboard (open, focus in, Escape back).
    Baselines and GTK comparison with the e2e run at the end of the group.
  <!-- Plan (2026-11-14)
  Sources: widgets/_popovers.scss, gtkpopover.c (TAIL_HEIGHT 12, TAIL_GAP_WIDTH 24, autohide, has_arrow,
  default GTK_POS_BOTTOM); APG Dialog (non-modal).
  - adw-popover holds its content in a template; [adwPopoverTrigger] on a button sets aria-haspopup=dialog,
    aria-expanded, aria-controls and toggles it. CDK Overlay, flexible connected position, centred below by
    default; `position` below | above | start | end, flipped / pushed into the viewport (the tooltip's way).
  - Arrow 24 × 12 pointing at the trigger's centre, kept inside the rounded corners, follows flips
    (positionChanges); `hasArrow`.
  - `autohide` (default): outside click and Escape close it, focus moves into it and back to the trigger on
    close. Without autohide it stays open and focus stays where it is. [(open)], role dialog named by
    aria-label / aria-labelledby.
  - contents: 8px padding, $popover_radius, popover colours and shadows, high-contrast border, .osd.
    Forced colors: real border. No animation (GTK has none).
  - Shared overlay helpers (positions, arrow placement) exported as __ symbols for menu and dropdown. -->
- [x] Popover menu, Menu button (`menu` entry point)
  - `adw-popover-menu` (role menu) shown in an AdwPopover (`.menu` look): the popover moves the menu element into
    its box while open (`__setElement`). Items `button[adw-menu-item]` (`a` for links), `-check` / `-radio`
    (menuitemcheckbox / menuitemradio, `[(checked)]`), `accel` (dimmed, aria-hidden; `keyshortcuts` for
    aria-keyshortcuts), `disabled` (aria-disabled, still focusable per APG; a static `disabled` attribute is
    removed), `(activated)`. Activating closes the menu (GTK) and focus returns to the button. Radios are
    exclusive within their `adw-menu-section` (role group, separator, bold title) or the menu.
  - Not on CdkMenu (decision 0012 allows it): CdkMenu only sees items written directly inside the menu element,
    while GTK's sliding submenus add their own back item and the popover moves the menu element. Keys come from
    the CDK FocusKeyManager instead: Up / Down (wrap), Home / End, typeahead, Right / Left into and out of
    submenus (mirrored in RTL), Escape and Tab close.
  - Submenus slide (GTK_POPOVER_MENU_SLIDING): `[submenu]` names another `adw-popover-menu` with a `label`; it
    replaces the pane, with a back item (go-previous, centred label) and a separator; GtkStack's slide as a
    200ms animation of the incoming pane only (motion only). Nested (cascading) submenus wait for the menu bar.
  - Panes with check or radio items indent the other labels (GTK's indicator size group). Labels follow their
    text's direction and stay at the item's start. New density property `--ac-menu-item-min-height` (32 / 28px).
    Check marks shared with AdwCheck (`styles/_check-marks.scss`).
  - `button[adw-menu-button]` extends the button base (__AdwButtonBase): `menu` or `popover`, `iconName`,
    `label`, `direction` (arrow icon and side, update_arrow's rules), `alwaysShowArrow`, `primary` (F10,
    aria-keyshortcuts). Looks pressed while open (`[data-ac-open]` joins `[aria-pressed]` in the button styles).
    A click, Enter, Space or Down focus the first item (GTK selects it on open), Up the last (APG).
  - Not ported: `inline-buttons` / `circular-buttons` sections (GMenu display hints), mnemonics.
  - Checked in Storybook: light, dark, high contrast, RTL, keyboard (open, move, submenu in / out, choose,
    Escape back to the button), focus rings.
- [x] Split button (`menu` entry point; the inventory said `button`, but it needs the menu button and the menu entry
  point already imports `button`, so it lives in `menu`)
  - `adw-split-button`, role group: main `button[adw-button]` (`label` / `iconName` / projected content, `clicked`;
    named by the label or the host's `aria-label`) + separator + `button[adw-menu-button]` (`menu` / `popover`,
    `direction`), named and tooltipped by `dropdownTooltip` (default "More Options", `adw.split-button.more-options`,
    seeded from Terra.dropdownButton.moreOptions). `flat`, `variant` (suggested: the box is accent-filled and the
    halves are transparent opaque buttons; destructive: destructive halves), `opaque`, `disabled`, `canShrink`.
  - GTK's state propagation (update_state): :active is native on the host; checked = `:has([data-ac-open])`.
    Linked radii and the opaque divider line use logical sides (RTL line on the other edge). Labels follow their
    text's direction, so an English label ellipsizes at its end in RTL.
  - Checked in Storybook: all variants and disabled, light, dark, RTL, can-shrink.
- [x] Dropdown (`dropdown` entry point)
  - `adw-dropdown` + `adw-option` children (`value`, `label`, `disabled`): a `button.combo` with role combobox
    (APG Select-only Combobox) that keeps focus and points at the active option with `aria-activedescendant`
    (CDK ActiveDescendantKeyManager): Down / Up / Home / End open on the selected / first / last option; open,
    arrows (no wrap), Home / End, Page Up / Down (10), typeahead, Enter / Space / Tab / Alt+Up choose, Escape
    closes. `[(value)]` + CVA, `compareWith`, `aria-invalid` (touched / dirty), `buttonId` for `<label for>`.
  - Popup as GtkDropDown's: popover.menu without arrow, lined up with the button's start (new `PopoverAlign`
    start) 6px below, at least as wide as the button; rows 9px × 12px with the check mark
    (object-select-symbolic) on the selected one; scrolls past 400px with undershoots. `enableSearch`: an
    AdwSearchEntry (`role=combobox`, takes focus) filters by `searchMatchMode` (prefix by default, as GTK;
    substring, exact); cleared when the popup closes (popover_closed). Escape in the search closes the popup.
  - The selection, popup, keys and forms logic is `__AdwDropdownBase`, shared with the combo row.
  - New strings `adw.dropdown.none` ("(None)", GTK's empty label) and `adw.dropdown.search` ("Search…"); not in Terra.
  - Invalid: red text and a 1px red ring (GTK has no invalid dropdown; entries use red).
  - Checked in Storybook: open, search, states, dark, keyboard (open, typeahead, choose, focus stays on the button).
- [x] Combo row (`list` entry point)
  - `adw-combo-row` + `adw-option` children: an action row whose stretched activator is the combobox (named by the
    title, described by the subtitle, the selected option's text as its content for the value). The list is a
    popover with GTK's arrow pointing at the row's pan-down arrow (centred), at least 120px wide, search with
    `enableSearch`. Selected option at the end of the row (20ch, ellipsized) or as the subtitle (`useSubtitle`).
    `[(value)]` + CVA, `aria-invalid`, `.has-open-popup` while open. With fewer than two options the arrow is
    hidden and the list does not open (model_changed).
  - Keys: closed, Up / Down / Home / End move between rows (GTK; APG would open), Enter / Space / Alt+Down open;
    open, as the dropdown. The dropdown logic is now a controller object (`__DropdownController`) that the
    dropdown and the combo row both hold.
  - Checked in Storybook: rows (value at the end, subtitle, icon, single option, disabled), open with search, dark.
- First group, all modes: visual baselines committed (13 new stories × 8 modes), axe clean, text spacing passes
  (labels that ellipsize clip only sideways, `overflow-x: clip`, and carry the full text in `title`; the
  text-spacing check now skips `.visually-hidden` text). GTK reference: new scenes `widget-factory-dropdown`,
  `widget-factory-gear-menu`, `adwaita-demo-buttons-menu` (a split button's menu) and `adwaita-demo-main-menu`
  (capture.mjs scenes may press a key first, e.g. Escape to close the previous popup), paired in pairs.ts;
  compared by eye. GTK selects a menu's first item on open by click: menu buttons now focus it too.

Second pass (rest of M3): Dialog → Alert dialog → Toast → Shortcuts dialog → Menu bar → Color chooser → Calendar.
- [x] Dialog (`dialog` entry point)
  - `AdwDialogService.open(Component | TemplateRef, options)` → `AdwDialogRef` (`close(result)`, `tryClose()`,
    `closed`, `closeAttempt`, `canClose`), on CDK Dialog with an Adwaita container (role dialog / alertdialog,
    aria-modal, focus trap, first tabbable or `focus` selector, focus restored, the page behind aria-hidden). Escape
    and a click on the dimming go through the ref: they close, or emit `closeAttempt` when `canClose` is false.
    `<adw-dialog [(open)]>` declares one in a template (lazy `ng-template adwDialogContent`); `adwDialogClose`
    (with a result) and `adwDialogDefault` (Enter in a text field clicks it) work from projected content too
    (projected content keeps its declaring injector, so they also look for the `adw-dialog`).
  - Floating sheet: centred, padding lerped from the window size as adw_floating_sheet_size_allocate (30 → 120px
    across, 20 → 120px down), `contentWidth` / `contentHeight`, $dialog_radius, libadwaita's shadows and 1px inner
    outline, dimming = shade × 2. Bottom sheet (auto at max-width 450px or max-height 360px, adw-dialog.c): at least
    360px wide, 30px side margins, full width when narrow, top corners rounded, outline on top and sides, top
    padding lerped. `.narrow` / `.short` on the host; `sheetClass` `view` / `osd`.
  - Motion: libadwaita's springs (floating: damping 0.62, stiffness 500, scale 0.8 → 1 + fade; sheet: 0.8 / 400,
    slide up) sampled by `styles/_spring.scss` into CSS linear() easings; reduced motion: fade (damping 1, use_fade).
    Closing plays the reverse before the CDK detaches.
  - No title bar or close button of its own: AdwDialog shows them through a header bar (M4); content brings its own.
  - Checked in Storybook: floating, bottom sheet, view, light / dark, keyboard (focus in, Escape, focus back).
  <!-- Plan (2026-11-15)
  Sources: widgets/_dialogs.scss (floating-sheet, dialog.bottom-sheet, dialog-host > dialog.*), _bottom-sheet.scss
  (sheet, outline, dimming), adw-dialog.c, adw-floating-sheet.c, adw-bottom-sheet.c; APG Dialog (Modal).
  - AdwDialogService.open(component | template, config) → AdwDialogRef (close(result), closed, closeAttempt) on CDK
    Dialog with our container (role dialog, aria-modal, focus trap, focus restore, stacking). Config: title (names
    the dialog), contentWidth / contentHeight, canClose (Escape / dimming click emit closeAttempt instead), presentation
    auto | floating | bottom-sheet, focus target, data. `adw-dialog` element: the same from a template, `[(open)]`.
  - Floating: centred, max size = viewport less margins, $dialog_radius, libadwaita's three shadows and inner outline
    ($window_outline_color), dimming = shade × 2. Bottom sheet when auto and the viewport is narrow (max-width 450px)
    or short (max-height 360px), as adw-dialog.c: top corners rounded, 30px side margins unless narrow (full width
    then), no drag handle (dialogs hide it). `.narrow` / `.short` classes for content.
  - Open / close as springs (floating: scale 0.8 → 1 + fade, damping 0.62, stiffness 500; bottom sheet: slide up,
    damping 0.8, stiffness 400) sampled into CSS linear() by Sass; reduced motion: fade only (use_fade). Close
    animates before the CDK detaches.
  - Default widget: Enter in a text field activates `[adwDialogDefault]` (gtk default widget). -->
- [x] Alert dialog (`dialog` entry point)
  - `AdwAlertDialogService.choose(options)` → the chosen response id (`open()` gives the ref); `<adw-alert-dialog
    [(open)] (response)>` with an optional `ng-template adwAlertExtraChild`. Heading (`.title-2`, `.title-4` when
    short) names it, body describes it; role alertdialog; the default response has focus; Escape / dimming give the
    close response (default "close"). Responses `{id, label, appearance, enabled}` as AdwButtons.
  - Layout as adw-alert-dialog.c: width between 300px and 372sp (600sp with `preferWideLayout`), responses share the
    width equally (allocate_responses) or stack, first at the bottom, when n × the widest + spacing + 48px padding
    does not fit; wide layout grows the dialog to keep them side by side when that fits. Measured after render with
    layout sizes (the opening animation scales the sheet). Message area scrolls; responses stay.
  - $alert_radius 18px, dialog colours, no outline in high contrast; `.short` sizes. The bottom sheet too.
  <!-- Plan: _message-dialog.scss (dialog.alert), adw-alert-dialog.c; APG Alert Dialog. AdwAlertDialogService.choose()
  / `adw-alert-dialog`: heading (.title-2, names it), body (describes it), extra child, responses {id, label,
  appearance default | suggested | destructive, enabled}, defaultResponse (focused, Enter), closeResponse (Escape;
  canClose false without one). role alertdialog. Responses side by side, stacked vertically when they do not fit
  (adw-alert-dialog.c measures; here a container query on the response area), `.short` sizes at 360px max height.
  $alert_radius 18px, dialog colours. Result: the response id. -->
- [x] Toast (`toast` entry point)
  - `AdwToastService.add({title, buttonLabel, timeout, priority})` → `AdwToast` (`dismiss()`, `dismissed`,
    `buttonClicked`); `adw-toast-overlay` (role group) shows them at the bottom of its content, the latest one created
    is used; without one, the service makes a page-wide overlay. Queue as adw-toast-overlay.c: one at a time, normal
    toasts queue at the back, high priority ones show at once and put the shown one back at the front; re-adding the
    shown toast restarts its timeout, a queued one is bumped.
  - Timeout 5s (0 = until dismissed), paused while hovered, focused or pressed (inhibit_hide) and while the page is
    hidden. Escape in the overlay dismisses. Announced with LiveAnnouncer (polite) using libadwaita's four strings;
    close button "Dismiss" (`adw.toast.*`, no Terra match).
  - Look: _misc.scss toast (pill, #505053, OSD-style standalone colours, shadow, high-contrast border); title `.heading`
    on one line, ellipsized with the full text in `title`; toasts with a button at least 450px (NATURAL_WIDTH).
    Motion: slide up by its height 300ms (500ms replacing), hide = scale 0.95 + fade 300ms, ADW_EASE; none with
    reduced motion.
  - `adw.core` now also emits the CDK's `.cdk-visually-hidden` (the LiveAnnouncer region showed as text otherwise).
  - Not ported: custom title widgets and markup in titles; GTK's action names (use `buttonClicked`).
  <!-- Plan: _misc.scss toast, adw-toast.c, adw-toast-overlay.c. AdwToastService.add({title, buttonLabel, action,
  timeout (5s, 0 = until dismissed), priority normal | high, customTitle}) → AdwToast (dismiss(), dismissed,
  buttonClicked). `adw-toast-overlay` hosts them (bottom centre); app-wide host if none. Queue: one at a time, high
  priority goes first; a toast with the same title replaces. Pause timeout while hovered or focused (libadwaita) and
  when the window loses focus. Announced through LiveAnnouncer (polite; high → assertive). Close button "Dismiss".
  Show / hide transitions as GtkRevealer slide-up + crossfade, motion only. -->
- [x] Shortcuts dialog (`shortcuts` entry point)
  - `adw-shortcut-label [accelerator]`: GTK accelerator syntax as adw-shortcut-label.c rebuild: space-separated
    alternatives ("/"), `...` ranges ("⋯"), `+` sequences (→, ← in RTL), `&` keys together; modifiers first
    (display_shortcut order), `<Primary>` = Ctrl or ⌘ on Apple systems; key names localised (`adw.key.*`). Keycaps
    aria-hidden, the shortcut as visually hidden text ("Ctrl+N"). `disabledText` when empty. Bind the string: a static
    `<…>` attribute value breaks Angular's runtime template compiler (seen in Storybook).
  - `AdwShortcutRegistry.register(section)` (returns the unregister function) and `AdwShortcutsDialogService.open()`:
    an AdwDialog (600 × 640) with title and search entry where the header bar goes (M4), section buttons
    (`.navigation-box`, toggling one shows it with the untitled sections after it, select_section), preferences groups
    of `.shortcut-row` action rows (36px, caption subtitle), search over titles and subtitles, "No Results Found" status
    page. Opening it with Ctrl+? is the app's binding.
  <!-- Plan: _shortcuts-dialog.scss, adw-shortcuts-dialog.c / -section / -item, adw-shortcut-label.c. A
  ShortcutRegistry (provideShortcuts / register({section, title, accelerator, subtitle})) feeds
  AdwShortcutsDialogService.open(): an AdwDialog with a search entry, sections as boxed lists of rows with
  AdwShortcutLabel (keycaps, `+` and `,` separators, platform names: Ctrl / ⌘ by OS). Search filters titles. Ctrl+?
  opens it when provideShortcuts({ openWith: 'Control+question' }). -->
- [x] Menu bar (`menu` entry point)
  - `adw-menu-bar` (role menubar) with `button[adw-menu-bar-item][menu]` (menuitem, aria-haspopup / -expanded):
    one tab stop (the last focused item), Left / Right wrap (mirrored in RTL), Home / End; Down / Enter / Space open
    on the first item, Up on the last; click toggles; hovering another item while a menu is open switches menus
    (item_enter_cb). In an open menu Left / Right move to the neighbouring menu (APG Menubar).
  - Menus open as gtkpopovermenubar.c: below, no arrow, start-aligned, GTK_POPOVER_MENU_NESTED. The popover menu
    gained the nested mode: a submenu opens in its own popover to the end side of its item (no back item), on hover
    or Right; Left / Escape close one level; activating an item closes the chain. Nested boxes count as their
    ancestors' own (outside clicks, focus) through the popover's new `__owners`.
  - Look: _menus.scss menubar (bottom rule, 4px 8px items with the selected fill on hover / focus / open, high-contrast
    border); forced colors Highlight.
  <!-- Plan: _menus.scss menubar, gtkpopovermenubar.c; APG Menubar. adw-menu-bar with `button[adw-menu-bar-item]
  [menu]`, role menubar, roving focus, Left / Right between items (mirrored in RTL), Down / Enter / Space open,
  hover switches while one is open, submenus NESTED (cascading popovers to the side, no back item). -->
- [x] Color chooser, color button (`color-chooser` entry point)
  - `adw-color-chooser [(value)]` (hex; `#rrggbbaa` when translucent): GTK's default palette (9 hue columns × 5 shades,
    add_default_palette, with its 45 colour names as "Color: …", `adw.color.*`) as a radio group with 2-D arrows (APG:
    arrows choose; mirrored in RTL), the check mark on the chosen swatch (white, or dark on light swatches with an
    outline, gtkcolorswatch.c), "Custom" + "+" (Add Color) and up to 9 custom colours (`[(customColors)]`, GTK keeps
    them in GSettings) named "Custom color n: Red …%, Green …%, Blue …%".
  - "+" adds the current colour as a custom one and opens the editor (GtkColorEditor): saturation / value plane (role
    slider with a value text; pointer drag, arrows 1 %, Shift 10 %), hue and alpha sliders (native ranges over gradient
    troughs, mirrored in RTL), sample + hex entry ("Color Name"); the edited custom swatch follows. Escape leaves the editor.
  - `button[adw-color-button]` (button.color): the swatch (role img, named by the colour; the button's own label
    is described by it) sized like the text "Black"; opens "Pick a Color" in an AdwDialog with Cancel
    (back to the palette from the editor, gtkcolorchooserdialog.c) and Select (default). CVA on both.
  - Swatch colours are data (gtkcolorchooserwidget.c), not styles; the mark colours are Sass values in `_mixins.scss`.
  - Not ported in M3: the checkerboard behind translucent swatches, the swatch context menu ("Customize"), drag and
    drop. All done in M6 Domain F.
  <!-- Plan: _color-chooser.scss, _buttons.scss button.color, gtkcolorchooserwidget.c (default palette), gtkcolorswatch.c,
  gtkcolorplane.c, gtkcolordialogbutton.c. adw-color-chooser: GTK's palette swatches (radiogroup, arrows), custom
  colours, "+" opens the editor: plane (saturation / value, 2-D slider with keys), hue scale, alpha scale (optional),
  hex entry. CVA (string, CSS colour). button[adw-color-button] shows the swatch and opens the chooser in an
  AdwDialog (GtkColorDialog). -->
- [x] Calendar (`calendar` entry point)
  - `adw-calendar [(value)]` (Date, local day; CVA): header as gtkcalendar.c (‹ month › ‹ year ›, flat square buttons
    "Previous Month" … as labels and tooltips; the month / year announced through a polite visually hidden heading),
    a `table role=grid` of six weeks with Intl weekday names (short shown, long as `abbr` / hidden text) from the
    locale's first weekday (Intl.Locale week info; Monday when unknown; `weekStart` overrides), `showWeekNumbers`
    (ISO, by each row's Thursday), dimmed other-month days that can still be chosen (and show their month).
  - APG date picker grid keys: one tab stop; arrows by day / week (mirrored in RTL), Home / End of week, Page Up /
    Down by month, Shift by year; Enter / Space / click choose. `min` / `max` disable days and stop the tab stop;
    `markedDays` (dates or a predicate) as GTK's marked days (accent 30 %); today underlined (aria-current=date).
  - `today` input: the facility's / patient's today when its zone differs from the browser's (CLAUDE.md §9); stories
    pass fixed dates so screenshots do not change with the real date.
  - Other-month days at `--dim-opacity` instead of libadwaita's 30 % (below AA for choosable days; decision 0013).
  - Cells are at least 24px (target size). Forced colors: Highlight selection, dashed outline for marked days,
    underline for today.
  <!-- Plan: _calendar.scss, gtkcalendar.c; APG Date Picker Dialog grid. adw-calendar: header with month / year
  spinners (prev / next buttons), grid role grid of days (week numbers optional), Intl weekday / month names,
  locale week start (Intl.Locale weekInfo, fallback by region), other-month days dimmed. Keys: arrows (RTL
  mirrored), Home / End (week), Page Up / Down (month), Shift+Page (year). Value Date | null via date-fns, `min` /
  `max`, `markedDays`. CVA. -->

- Second pass, all modes: visual baselines committed for the new stories, axe clean (the shortcut label's own
  separator class no longer collides with the `.dimmed` utility, which dimmed it twice), text spacing passes. GTK
  reference: new scene `widget-factory-color-dialog` (GtkColorDialog from the colour button), paired with the colour
  chooser. Not captured: widget factory page 2 (the calendar) is caught mid page transition in Broadway, and the
  demo's Toasts and Dialogs pages are below where the sidebar scene can click reliably; the dialog, alert dialog,
  toast and calendar were compared with libadwaita's styles and the demo by eye instead.

M3 is complete.

Deferred from M3 (not done yet; each needs its own plan before it is built; open ones except dialog breakpoints and calendar day details (closed 2026-11-24, see below) are scheduled in M6, domains D, F, G). Items marked *after M4* depend on M4
widgets and are done once those land.
- [x] Dialog: a header bar with the title and a close button. Done after M4: dialogs (`open()` and `adw-dialog`)
  provide `ADW_HEADER_BAR_CONTEXT`, so an `adw-header-bar` in the content shows the dialog's `title` and a close
  button (decision 0018: a flat circular image button, not GTK's window control; "Close", `adw.dialog.close`; calls
  `tryClose()`, so it emits `closeAttempt` when the dialog cannot close). `.view` dialogs set `--ac-toolbar-view-bg`.
  As in GTK's focus chain, the close button is the first focusable, so it gets focus unless `focus` says otherwise.
- [x] Shortcuts dialog: a toolbar view whose header bar has the search entry (in a 400px AdwClamp) as its title widget
  and the close button; contents in a 600px AdwClamp. The dialog is named by its title (no visible heading, as GTK).
- [x] Color dialog (colour button): a header bar with "Pick a Color" and the close button (closing = Cancel); Cancel /
  Select stay below the chooser, as in GTK.
- [x] Dialog: AdwDialog's own breakpoints for its content (adw_dialog_add_breakpoint) on top of `.narrow` / `.short`.
  Done 2026-11-23 (M6 gap review). As adw-dialog.c's child breakpoint bin: `adwBreakpoint` in the content (service
  or `adw-dialog`) follows the sheet's size, measured by the container's ResizeObserver; only the last matching one
  applies (`currentBreakpoint` on `AdwDialogRef` and `adw-dialog`), none while closed; `data-ac-breakpoint` on the
  sheet; focus is kept across a change. The matching moved from `adw-breakpoint-bin` into a shared internal
  `__SizeBreakpointHost` (root entry), which both use. No minimum size, as upstream: such dialogs set
  `contentWidth` / `contentHeight`. Stories "Breakpoints" and "Breakpoints, narrow dialog" (play tests measure a
  real sheet in Chromium); baselines in all eight modes; a11y and text spacing pass. Unit 475, stories 227.
- [x] Bottom sheet dialogs: swipe down to close. adw-dialog.c hides the drag handle (show-drag-handle FALSE), so
  as in AdwBottomSheet without a handle or bottom bar the swipe is touch only (allow-mouse-drag), anywhere on the
  sheet, and off while the dialog cannot close (prepare_cb). The sheet follows the finger and the dimming fades with
  it; it closes past half its height or on a 0.5 px/ms flick (AdwBottomSheet's thresholds, now shared from
  `adwaita-clinical/bottom-sheet` as __SheetSwipe), else springs back. A swipe only starts on a first move that is
  downward, mostly vertical, and where nothing under the finger is scrolled away from its top, so content still
  scrolls. Closing slides on from where the swipe left the sheet. Checked in Chromium by the dialog's "Bottom sheet,
  swipe to close" play test. Not ported: the upward overshoot.
- [x] ~~GTK reference screens for the dialog, alert dialog, toast, shortcuts dialog and calendar~~: dropped with the
  GTK reference (decision 0045); they were compared with libadwaita's styles and the demo sources instead.
- [x] Toast: custom title widgets and markup in titles (AdwToast:custom-title, :use-markup); GTK action names.
  Custom title done in M6 (a template, decision 0027); markup and action names stay out (templates and
  `buttonClicked` cover them).
- [x] Popover menu: `inline-buttons` / `circular-buttons` sections (GMenu display hints), mnemonics. Sections done in
  M6 (decision 0027); mnemonics stay out (no mnemonics on the web, per the M6 scope).
- [x] Color chooser (M6 Domain F): the checkerboard behind translucent swatches, the swatch context menu ("Customize"), drag and drop
  of colours.
- [x] ~~Calendar: GtkCalendar's day details / extra rows~~: nothing to port. Day details (detail func,
  `show-details`, detail rows) were GTK 3 only; GTK 4's gtkcalendar.c has none. Closed by the maintainer on
  2026-11-24. The real gap for Terra's date picker (`excludeDates` / `includeDates` / `filterDate`: disabling single
  days; `AdwCalendar` has only `min` / `max` and `markedDays`) and a dialog-style date picker (AdwDialog +
  AdwCalendar) go to the Phase 4 review (`phase-4-clinical-ui.md`, carried-over questions).

### M4 – Layout and navigation
- Clamp: once AdwClamp exists, use it in AdwPreferencesPage and AdwStatusPage (deferred from M2, above).
- Header bar / toolbar view: once they exist, give AdwDialog, the shortcuts dialog and the colour dialog their header
  bars (deferred from M3, above).
- Bottom sheet: once AdwBottomSheet exists, reuse it for bottom-sheet dialogs (drag handle, swipe to close; deferred
  from M3, above).

M4a (layout) and M4b (navigation) were built in parallel and merged; the integration between them:
- [x] Header bars in navigation pages: AdwNavigationPage provides `ADW_HEADER_BAR_CONTEXT`, so a header bar on a page
  shows the page title and, while the page can go back (pushed page; content of a collapsed navigation split view),
  AdwBackButton's button: go-previous, `.back`, accessible label "Back" (`adw.navigation.back`, seeded from
  Terra.actionHeader.back), tooltip the title of the page Back leads to (`backTitle()` on both hosts). Title buttons
  pass through from the container around the page. Not ported: the back button's history menu (right click).
- [x] Split view panes: `.sidebar-pane`, the middle pane and `.overlay-pane` set `--ac-toolbar-view-bg` to their
  colour, so the undershoot of toolbar views in them matches the pane.
- [x] Toolbar view hosts the tab bar (%tabbar-inline / -shrunk) and the view switcher bar (inline action bar,
  %viewswitcherbar-shrunk). A view switcher as the header bar's title widget needs only `adwHeaderBarTitle`.
- [x] Stories use real header bars and toolbar views (navigation, view stack, new "Tab view in a toolbar view");
  baselines updated, axe and text spacing pass.
- [x] Dialog header bars (dialog, shortcuts dialog, colour dialog): see the M3 deferred items above; close button per
  decision 0018 (maintainer: flat circular button).
- [x] Bottom-sheet dialogs: swipe down to close, sharing AdwBottomSheet's swipe logic (M3 deferred item above).
- [x] AdwBottomSheet accepts touch swipes down anywhere on the open sheet (maintainer, 2026-11-15), as GTK's swipe
  tracker (get_swipe_area); none while it cannot close (prepare_cb); scrolled content keeps scrolling. The handle
  keeps its pointer drag (mouse too). Chromium play test "Touch swipe". Not ported: mouse drags on the rest of the
  sheet, swiping the bottom bar up to open, the upward overshoot.
- [x] Decision 0016 revised by the maintainer and accepted: `@angular/router` is now an optional peer
  (`peerDependenciesMeta`); tests added for pages composing with `routerLink` / `<router-outlet>` and for working
  without any router provider when no page has a `link`. Decision 0017 accepted as written.
- [x] Text-spacing e2e waits for finite animations before measuring: the bottom sheet's Keyboard story (M4a) was
  measured mid crossfade after its play function closed the sheet and failed in OpenDyslexic.
- [x] ~~GTK reference captures for the new M4 scenes~~: dropped with the GTK reference (decision 0045).

#### M4a – Layout
Header bar, toolbar view and bars, paned, clamp, bottom sheet. Built alongside M4b (navigation), which owns the
sidebar, view stack, tab view and navigation entry points; the hooks between the two are listed at the end.

- [x] Clamp (`layout` entry point)
  - `adw-clamp`: `maximumSize` (600), `tighteningThreshold` (400), `unit` px | pt | sp (default sp: 1sp = the root
    font size / 16, pt × 4/3, as adw-length-unit.c), `orientation`. A ResizeObserver runs child_size_from_clamp
    (all of it up to the threshold, then ease-out-cubic up to the maximum at threshold + 3 × (max − threshold))
    and sets the children's size; each element child gets `.small` / `.medium` / `.large` (`sizeClass` reads it).
    Before measuring (SSR, first frame) the children are capped at the maximum in the same unit.
  - Not ported: the child's own minimum size raising the threshold (GTK measures it; CSS min-content still keeps a
    child from shrinking below its content). The clamp draws nothing, so it has no scheme, contrast or
    forced-colors rules.
  - AdwPreferencesPage and AdwStatusPage now use it (M2 deferred item ticked); the preferences box's 12px inline
    margin became padding, since GTK's margin lies inside the size the clamp gives the box.
  <!-- Plan (2026-11-15)
  Sources: adw-clamp.c, adw-clamp-layout.c (measure / allocate, child_size_from_clamp), adw-length-unit.c;
  adw-preferences-page.ui, adw-status-page.ui (maximum-size 400). No stylesheet rules (the stylesheet only
  styles `clamp > box` of its users).
  - adw-clamp (element; no native element fits): inputs maximumSize, tighteningThreshold, unit, orientation.
    Children projected directly, each sized to the clamped size and centred (margin-inline auto). Size from
    a ResizeObserver on the host (afterNextRender, SSR-safe); fallback max-inline-size in the unit.
  - Size classes on each element child (GTK adds them to the child widget), re-applied when children change.
  - Then AdwPreferencesPage and AdwStatusPage switch from their plain max widths to adw-clamp. -->
- [x] Header bar, window title (`header-bar` entry point)
  - `adw-header-bar` (role group, named by the title shown): `adwHeaderBarStart` / `adwHeaderBarEnd` content, the
    title from `title` or the container (`ADW_HEADER_BAR_CONTEXT`), replaced by an `adw-window-title` or an
    `adwHeaderBarTitle` element; `showTitle`, `headingLevel` (none by default, as GTK's label). Loose centring
    is flex (both sides grow from 0, never below their natural width; the title shrinks first); strict measures
    both sides and gives each the wider one's width (GTK's size group).
  - `adw-window-title`: `title`, `subtitle` (smaller, dimmed), each one line with ellipsis and the full text as a
    tooltip, hidden while empty; `headingLevel`.
  - libadwaita's %toolbar (image / image-text / arrow buttons and dropdowns flat unless raised, suggested,
    destructive, opaque or linked; switches 4px block margin) is a mixin (`header-bar/_toolbar.scss`) shared with
    the toolbar-view bars. AdwButton's flat look moved into `button/_button-states.scss` so the toolbars can apply
    it (button.scss compiles to the same CSS). Split buttons in bars still need `flat` set (no %flat_split_button).
  - Density: min height `--ac-headerbar-min-height`, block padding `--ac-spacing` (+1px below). Differences: no
    1px side borders or -1px margins (GTK's window-edge trick would overflow a page); no window controls; the
    title is not taken from the window (`title` or the container instead).
  <!-- Plan (2026-11-15)
  Sources: widgets/_header-bar.scss (headerbar L1–39, windowtitle L209–233; windowcontrols, .titlebar,
  .default-decoration, window.devel excluded), _toolbars.scss %toolbar (L1–97), adw-header-bar.c (title
  resolution, centering policy = size group, MIN_TITLE_CHARS 5, show-back-button / title buttons),
  adw-window-title.c / .ui. No APG pattern (GTK: role group).
  - adw-header-bar: start / center / end boxes; slots by attribute; contentChild(AdwWindowTitle /
    AdwHeaderBarTitle) decides whether the default title shows. Context token for the container's title,
    back button, start / end title buttons and hiding the title, with showBackButton / showStart- /
    showEndTitleButtons inputs: the hooks for navigation views, split views, dialogs and bottom sheets.
  - adw-window-title: two single-line labels. -->
- [x] Toolbar view; toolbar, action bar, search bar (`toolbar-view` entry point)
  - `adw-toolbar-view` (role group): grid of top bars (`adwTopBar`), content (scrolls; its child fills it, so
    pages that scroll themselves shrink to fit) and bottom bars (`adwBottomBar`). `topBarStyle` /
    `bottomBarStyle` flat | raised | raised-border, `revealTopBars` / `revealBottomBars` (GtkRevealer slide
    down / up, 250ms ease-out-cubic; hidden bars inert and aria-hidden), `extendContentToTopEdge` / `…BottomEdge`
    (the content's grid area runs under the bars), `topBarHeight` / `bottomBarHeight` signals.
  - Bars inside are inline (header, search, action and menu bars lose their fill and rule) and, when more than one
    is stacked, shrunk (libadwaita's `.collapse-spacing`; `:has(> * + *)` here). The undershoot shows on the
    content area, and on `.scrolled-window`s inside it (preferences page, status page), when the bars are flat,
    present and the content does not extend under them (update_undershoots; `:has()` instead of the
    `.undershoot-*` classes). It is the CSS-only `undershoot` mixin, drawn over `--ac-toolbar-view-bg` (default
    the window colour): containers with another page colour set it.
  - `adw-toolbar` (`.toolbar`): 6px padding and gap, flat image buttons, `osd` (12px, 15px radius; colours from
    the `.osd` utility), `label` names it (role group). Not an APG toolbar: every control is a tab stop, as in GTK.
  - `adw-action-bar` (GtkActionBar): start / centre / end, `revealed` (slide up), headerbar colours, top rule.
  - `adw-search-bar` (GtkSearchBar, role search): `[(searchModeEnabled)]`, `showCloseButton` (window-close,
    "Close Search", new string `adw.search-bar.close`, not in Terra), `keyCaptureWidget`. Opening focuses the first
    text field (not on first render); Escape closes; closing clears the field (input event, so forms follow) and
    returns focus to where it was. Key capture: a printable key without Ctrl / Alt / Meta outside a text field
    opens it and is typed into the field (GTK forwards the key event).
  - Forced colors: revealed bars get a CanvasText rule against the content; raised shadows and the undershoot do
    not show there.
  <!-- Plan (2026-11-15)
  Sources: widgets/_toolbars.scss (%toolbar L1–97, .toolbar L99–115, searchbar L117–193, actionbar L195–246,
  toolbarview L272–363), _header-bar.scss (%headerbar-flat / -inline / -shrunk L112–165), _menus.scss
  (%menubar-inline), adw-toolbar-view.c (update_undershoots, update_collapse_style, revealers, role group),
  gtkactionbar.c, gtksearchbar.c (role search, close button, key capture, Escape, entry focus / clearing).
  - adw-toolbar-view: top revealer / content / bottom revealer in a grid; bars by attribute. Undershoot with the
    `undershoot` mixin on the content area (CSS-only: background-attachment local / scroll).
  - adw-toolbar, adw-action-bar, adw-search-bar as separate components in the same entry point; tab bar and
    view switcher bar inline / shrunk rules come with M4b. -->
- [x] Paned (`paned` entry point)
  - `adw-paned`: `adwPanedStart` / `adwPanedEnd` children and a divider; `[(position)]` (px; null until set, then
    from the children's minimum sizes), `orientation`, `wideHandle`, `resizeStartChild` / `resizeEndChild`,
    `shrinkStartChild` / `shrinkEndChild`, `minPosition` / `maxPosition` signals. gtk_paned_compute_position is
    ported as is (`panedComputePosition`): a ResizeObserver re-runs it, keeping the offset or the ratio by which
    children resize; minimum sizes are the panes' min-content. A child at size 0 is hidden.
  - APG Window Splitter: the divider is `role=separator`, a tab stop, `aria-valuenow` = the start pane's share
    (0–100, with px in `aria-valuetext`), `aria-controls` the start pane, named by `label` or "Resize Panes" (new
    string `adw.paned.handle`). Keys as gtk_paned_move_handle: arrows 1px, Ctrl+arrows and Page Up / Down 75px
    (mirrored in RTL), Home / End to the limits, Escape back to where it was when focused; F8 in a child jumps to
    the divider and Enter / Space / Escape return (cycle-handle-focus, accept / cancel-position). Drag with a
    pointer (captured).
  - Pointer area 24px across (GTK: the handle plus 6px each side), for WCAG 2.5.8. WCAG 2.5.7 (dragging
    alternative): the keyboard and the `position` model are the alternatives; apps that need a single-pointer
    one add a control that sets `position`.
  - Forced colors: the line is a CanvasText border (box-shadows are not drawn).
  <!-- Plan (2026-11-15)
  Sources: widgets/_paned.scss (L1–36), gtkpaned.c (compute_position, move_handle STEP 1 / PAGE 75,
  HANDLE_EXTRA_SIZE 6, F6 / F8 / Escape / Enter / Space bindings, accessible range: value min 0, max, now);
  APG Window Splitter.
  - adw-paned: flex row / column; start pane flex-basis = position px; separator 1px (5px wide) with the inset
    box-shadow line; end pane flex 1. Position model in px; aria-valuenow as a percentage (APG), px in the
    value text. Drag with pointer capture; RTL measures from the right. Not ported: F6 (cycle child focus),
    Tab bindings between children (browser tab order). -->
- [x] Bottom sheet (`bottom-sheet` entry point)
  - `adw-bottom-sheet`: content, a sheet (`adwBottomSheetSheet`) and an optional bottom bar (`adwBottomSheetBar`).
    `[(open)]`, `fullWidth`, `align` (0 start … 1 end, mirrored in RTL), `showDragHandle`, `modal`, `canOpen`,
    `canClose` + `closeAttempt`, `revealBottomBar`, `label`; `sheetHeight` / `bottomBarHeight` signals.
  - Layout as adw_bottom_sheet_size_allocate: the sheet at its natural height up to the bottom sheet's height minus
    the top padding (30px, growing past a 720px height); closed with a bar it sits translated so only the bar's
    height shows, and the stack crossfades (100ms) between the sheet and the bar. Spring 0.8 / 400 (as the dialogs;
    no movement with reduced motion).
  - Modal: the content is dimmed and inert; the open sheet is `role=dialog` `aria-modal`, named by `label` or
    "Bottom Sheet" (new string `adw.bottom-sheet.label`). Escape and the dimming close it (or fire `closeAttempt`).
    Focus moves to the first tabbable element in the sheet (adw_widget_grab_focus_child_or_self) and back on close
    (to the bottom bar when it was opened from there).
  - The bottom bar is a stretched button under the bar's content (named by it, `aria-expanded=false`,
    `aria-controls` the sheet); controls in the bar stay usable, as list rows do. No button when `canOpen` is false.
  - Drag handle: decorative, with an 84 × 36px pointer area; dragging it down follows the pointer and closes past
    half the sheet's height or on a quick flick. Header bars in the sheet hide their default title while it shows
    (through ADW_HEADER_BAR_CONTEXT, decision 0014), and toolbar views in it keep 36px top bars.
  - Differences: GTK swipes the whole sheet (and the bar up to open); here only the handle drags, downwards, without
    the overshoot. GTK's flush-left / flush-right are logical `.flush-start` / `.flush-end`. The outline is a
    border (logical sides) instead of inset shadows. Shadow values for the bar state were added to `_mixins.scss`
    (`$bottom-bar-sheet-shadow`, `$bottom-bar-sheet-outline-color-hc`; additive).
  <!-- Plan (2026-11-15)
  Sources: widgets/_bottom-sheet.scss (L1–162), adw-bottom-sheet.c (size_allocate, TOP_PADDING_*, springs,
  modal dimming, Escape / close-attempt, bottom bar button, drag handle, can-open / can-close, align / full-width,
  flush classes), adw-header-bar.c (find_sheet: no default title with a drag handle). APG Dialog (Modal) for the
  open modal sheet.
  - adw-bottom-sheet: content (absolute fill), dimming, sheet (absolute at the bottom, translate by state); the
    sheet holds the sheet page and the bottom bar page in one place, crossfading. Heights measured with a
    ResizeObserver for the closed translation and the public height signals.
  - AdwBottomSheetSheet directive provides the header bar context (hide the default title with the drag handle).
  - Standalone only: dialogs presented as bottom sheets keep their own implementation until the M3 follow-up. -->

- Verification for the group: unit tests through the harnesses; story play functions check the clamp's sizes, the
  search bar (Escape, key capture), the paned keys and F8, and the bottom sheet's focus handling in Chromium.
  Visual baselines committed for every new story (all eight modes, checked by eye on a sample: light, dark, high
  contrast, forced colors, compact, RTL, OpenDyslexic) and refreshed for the preferences page (the clamp now
  tightens it: 588px instead of 600px at the 800px viewport); status page baselines unchanged. axe and text
  spacing pass for the new stories and the preferences / status pages.
- Toolbar view content that scrolls becomes a tab stop (axe scrollable-region-focusable; GTK's scrolled windows
  take focus too). Revealed bars use `visibility: inherit` so bars inside a hidden container stay hidden.
- Text-spacing check (`e2e/text-spacing`): text fragments are now cut to the boxes of ancestors that clip them, so
  rows scrolled under a toolbar view's bars no longer count as overlapping the bars (shared test, additive).
- GTK reference: the header bar and toolbar view stories are paired with the demo's first screen (flat header
  bars in toolbar views) and the widget factory's header bar; compared by eye. Pending captures (not run here, to
  avoid clashing with M4b's run): the new `bottom-sheet` demo scene (appended to SCENES, coordinates from the first
  screen), the demo's Clamp page (no scene yet; the clamp draws nothing of its own) and the widget factory's paned
  frames (page 2, captured mid-transition, as the M3 calendar).

##### Convergence hooks (M4a ↔ M4b, M3 follow-ups)
For the navigation half (M4b):
- Navigation page / navigation view: provide `ADW_HEADER_BAR_CONTEXT` with `title` (the page's title) and
  `backButton` (a template with the back button, its label and the pop action); header bars inside then show both.
  `showBackButton` on a header bar opts out (decision 0014).
- Navigation / overlay split views: hide title buttons away from the window edges by providing
  `startTitleButtons` / `endTitleButtons` only on the outer panes (or apps set `showStartTitleButtons` /
  `showEndTitleButtons`). Split-view panes put an `adw-toolbar-view` with an `adw-header-bar` in each pane; the
  `.sidebar-pane` / `.overlay-pane` colours can set `--ac-toolbar-view-bg` so the undershoot matches the pane.
- View switcher as the header bar's title: mark it `adwHeaderBarTitle` (or extend the projection selector in
  `header-bar.ts` if the switcher should be recognised without the attribute); `centeringPolicy="strict"` for wide
  switchers.
- Tab bar and view switcher bar as toolbar-view bars: add their `%tabbar-inline` / `%tabbar-shrunk` /
  `%viewswitcherbar-shrunk` rules next to the header / search / action bar rules in `toolbar-view.scss`
  (`> .top-bar, > .bottom-bar` and the `:has(> * + *)` shrunk block).
- Sidebar: the `.navigation-sidebar` list style is M4b's; AdwPaned and the split views are independent.
For the M3 follow-ups (after both halves merge):
- Dialog / shortcuts dialog / colour dialog header bars: the dialog provides `ADW_HEADER_BAR_CONTEXT` with `title`
  (the dialog's title) and `endTitleButtons` (its close button); its content becomes an `adw-toolbar-view` with an
  `adw-header-bar adwTopBar`. Use `--ac-toolbar-view-bg: var(--dialog-bg-color)` for the undershoot. The
  shortcuts dialog's search entry goes in as `adwHeaderBarTitle` and its 600px column in `adw-clamp`.
- Bottom-sheet dialogs: AdwBottomSheet's drag handle and swipe-to-close (handle pointer area, CLOSE_DISTANCE /
  CLOSE_VELOCITY) can be reused or shared; the dialog keeps its own host until then.
- Column view undershoot (M2 deferred): a column view inside an `adw-toolbar-view` content area scrolls there and
  gets the top undershoot under flat bars; the sticky header's own undershoot is still open.

#### M4b – Navigation
Scope, router integration and what is not ported: decision 0016. GTK reference: the demo's first screen (its
sidebar in a navigation split view) is paired with the sidebar and split view stories; scenes for the demo's
Navigation View, Split Views, View Switcher and Tab View pages are appended to `capture.mjs` but **not captured
yet** (the container was not run in this pass), so those widgets keep that box open.
- [x] Sidebar (`sidebar` entry point)
  - `adw-sidebar` builds its rows from `adw-sidebar-section` / `adw-sidebar-item` data (title, subtitle, iconName,
    tooltip, enabled, visible, title / subtitle lines; `ng-template adwSidebarItemPrefix` / `Suffix`). Sidebar mode:
    a `.navigation-sidebar` listbox named by `label`, sections as groups named by their heading (untitled ones after
    the first get a separator), one tab stop, arrows / Home / End move and select (GtkListBox single), Enter / Space /
    click activate (`activated`). Page mode: AdwPreferencesGroups of activatable AdwActionRows with a go-next arrow.
    `[(selected)]` (-1 = none), `filter`, placeholder (`.empty`), prefix / suffix slots (kept within the width).
  - `.sidebar-pane` / `.content-pane` / `.overlay-pane` and the three-pane secondary colours are in this stylesheet
    (the split views load it). `.navigation-sidebar` also styles `adw-list-box class="navigation-sidebar"` rows,
    but only once this stylesheet is on the page (it is not in the list entry point, which M4b did not edit).
  - Differs: the subtitle of the selected row is not dimmed (4.3:1 on the selection fill; as list rows, decision
    0002); section headings ellipsize with the full text in `title`.
  - All modes checked on the baselines; axe and text spacing clean; compared with the libadwaita demo's sidebar
    (first screen): same row height, radius, heading and selection look.
  <!-- Plan (2026-11-15)
  Sources: widgets/_sidebars.scss (.navigation-sidebar L113–205, sidebar L211–251, .sidebar-pane L1–40),
  adw-sidebar.c (create_row L1393, create_header L1517, create_boxed_row L1708, mode switch L2186–2266),
  adw-sidebar-item.c, adw-sidebar-section.c, gtkstacksidebar.c; APG Listbox.
  - Items are data, as in GTK: `adw-sidebar-section` (title) holding `adw-sidebar-item` (title, subtitle,
    iconName, tooltip, enabled, visible; suffix as an `ng-template adwSidebarItemSuffix`). AdwSidebar builds
    the rows from them.
  - mode 'sidebar': `.navigation-sidebar` listbox (single selection, roving tabindex, GTK_LIST_TAB_ITEM: one tab
    stop). Sections are role group named by their heading; untitled sections after the first get a separator.
    Arrows / Home / End move and select (GtkListBox single mode), Enter / Space / click activate (`activated`).
  - mode 'page': AdwPreferencesPage of AdwPreferencesGroups with activatable AdwActionRows and a go-next arrow
    (create_boxed_row); activating selects and emits `activated`.
  - `[(selected)]` index (-1 = none, GTK_INVALID_LIST_POSITION), `filter` predicate, placeholder slot shown when no
    item is visible (`.empty`), prefix / suffix slots. Not ported: context menus, drop targets.
  - `.sidebar-pane` (sidebar colours, inner border at the end edge) as a utility hook for split views. -->
- [x] View stack + switchers (`view-stack` entry point). Ticked 2026-11-23: the GTK reference comparison it waited
  for was dropped (decision 0045).
  - `adw-view-stack [(activePage)]` with `adw-view-stack-page` tab panels (hidden pages keep state; lazy
    `ng-template adwViewStackPageContent`), `enableTransitions` (200ms crossfade, motion only). Router-aware through
    page `link`s (decision 0016).
  - `adw-view-switcher` (tablist, `policy` wide / narrow, homogeneous flat toggles), `adw-view-switcher-bar` (action
    bar look, `reveal`, needs two pages), `adw-inline-view-switcher` (toggle group look over tabs; labels / icons /
    both, flat, round, homogeneous), `adw-view-switcher-sidebar` (an AdwSidebar; sections from `startsSection` /
    `sectionTitle`). APG Tabs, automatic activation, mirrored in RTL.
  - Badges (AdwIndicatorBin): number (999+ above 999, centred when wider than twice the icon), dot, needs-attention;
    described with libadwaita's strings (`adw.view-switcher.*`, no Terra match). AA fill: decision 0017. The
    indicator's mask is not ported. Icons-only toggles are named "title badge" so the visible badge is in the name.
  - Labels clip with an ellipsis and carry the title; badges get room so they never cover a label (text spacing).
  <!-- Plan (2026-11-15)
  Sources: widgets/_view-switcher.scss (viewswitcher L1–33, viewswitcherbar L39–48, indicatorbin L83–123),
  _toggle-group.scss inline-view-switcher (L227–258), _sidebars.scss view-switcher-sidebar (L257–283),
  adw-view-stack.c, adw-view-switcher.c / -button.c / -bar.c, adw-inline-view-switcher.c,
  adw-view-switcher-sidebar.c, adw-indicator-bin.c; APG Tabs (automatic activation).
  - AdwViewStack `adw-view-stack [(activePage)]` with `adw-view-stack-page` (name, title, iconName,
    badgeNumber, needsAttention, visible) as tab panels; hidden pages stay alive (GTK keeps children), or lazy
    with `*adwViewStackPageContent`.
  - Switchers take `[stack]`: AdwViewSwitcher (tablist of flat toggles; `policy` wide / narrow), AdwViewSwitcherBar
    (bottom bar with a narrow switcher, `reveal`), AdwInlineViewSwitcher (toggle-group look; display-mode labels /
    icons / both), AdwViewSwitcherSidebar (AdwSidebar items from the pages, badge indicator).
  - Badges as AdwIndicatorBin: number (999+), needs-attention dot; described with libadwaita's strings.
  - Router-aware: pages with `link` (router commands); the stack follows the active route and switching navigates
    (decision 0016). -->
- [x] Tab view / tab bar (`tab-view` entry point). Ticked 2026-11-23: the GTK reference comparison it waited for was
  dropped (decision 0045).
  - `adw-tab-view [(selected)]` with `adw-tab-page` tab panels (name, title, tooltip, iconName, loading → spinner,
    needsAttention → accent line, pinned → first, icon only, not closable). The app removes closed pages
    (`closePage` / `closeRequest`); the neighbour is selected (decision 0016). Shortcuts: Ctrl+Page Up / Down,
    Ctrl+Tab / Shift+Tab, Ctrl+Home / End, Alt+1…9 / 0 (browsers keep some of them).
  - `adw-tab-bar [view]`: tablist, manual activation (arrows move focus, Enter / Space select), Delete / Backspace
    and middle click close; close button shown on selected / hovered tabs, not focusable; "removable" hint seeded
    from Terra (`Terra.tabs.hint.removable`). `autohide`, `expandTabs`, `inverted`, `inline`, start / end actions.
  - Differs: titles ended with an ellipsis instead of the fade until M6 Domain E; they now use AdwFadingLabel (decision 0038).
  <!-- Plan (2026-11-15)
  Sources: widgets/_tab-view.scss (tabbar L1–108, tab L155–181), adw-tab-view.c (pages, shortcuts L2195–2250),
  adw-tab-bar.c / .ui, adw-tab-box.c (keys L3740–3756), adw-tab.c / adw-tab.ui; APG Tabs.
  - AdwTabView `adw-tab-view [(selectedPage)]` with `adw-tab-page` (title, iconName, loading, needsAttention,
    pinned, tooltip, closable); `closePage` / `close-page` veto as an output with confirm.
  - AdwTabBar `adw-tab-bar [view]`: tablist, tab = title + close button (not focusable, as GTK can-focus false;
    Delete closes, APG), autohide, inline style, start / end action slots. Pinned tabs first, icon only.
  - Keys: Left / Right / Home / End in the tab bar (APG, mirrored in RTL); Ctrl+Page Up / Down, Ctrl+Tab,
    Alt+1…9 in the view (adw-tab-view.c). No overview, thumbnails, tab grid, drag and drop. -->
- [x] Navigation view (`navigation` entry point). Ticked 2026-11-23: the GTK reference comparison it waited for was
  dropped (decision 0045).
  - `adw-navigation-view [(navigationStack)]` (tags), `push` / `pop` / `popToTag` / `replace`, `pushed` / `popped`,
    `popOnEscape`, `animateTransitions`. Pages: `title`, `tag`, `canPop`, `link`, `shown` / `hidden`; lazy content
    created on push, destroyed on pop. Escape, Alt+Left (Alt+Right in RTL), BrowserBack pop.
  - Slide with libadwaita's spring (damping 1, stiffness 1000) as a linear() easing; the page underneath dims, the
    sliding page casts the 56px shadow (pseudo-elements; direction via custom properties, since a pseudo-element
    cannot take `:dir()`); none with reduced motion. Focus moves to the new page's first control and back on pop.
  - Router: pages with links follow the active route (decision 0016); tested with RouterTestingHarness.
  <!-- Plan (2026-11-15)
  Sources: widgets/_misc.scss navigation-view (L244–247), _drawing.scss transition-shadows (L125–147),
  adw-navigation-view.c (push / pop / replace / pop_to_tag, shortcuts L2120–2130).
  - `adw-navigation-view` holding `adw-navigation-page` (tag, title, canPop). Pages are templates instantiated
    on push (`*adwNavigationPage` or `<ng-template adwNavigationPage>`); the first page is the root.
  - push(tag) / pop() / popToTag / replace(tags); `pushed` / `popped` outputs; Escape (popOnEscape), Alt+Left /
    Alt+Right (mirrored), browser Back keys. Slide transition with dimming and shadow (reduced motion: none).
  - Router integration: `adwNavigationRouter` makes the stack follow the router (each page tag a route child).
  - Focus moves to the new page; title announced. -->
- [x] Navigation split view (`navigation` entry point)
  - `adw-navigation-split-view` with `adw-navigation-page adwSplitSidebar` / `adwSplitContent`: side by side with
    `--ac-sidebar-width: clamp(min, fraction, max)` (sp → rem), `sidebarPosition`; collapsed (`collapsed` or
    `collapseAt` through BreakpointService) it is a two-page navigation view driven by `[(showContent)]`, with the
    same slide; the content page's back button / Escape / Alt+Left hide it. Compared with the demo's first screen.
  <!-- Plan (2026-11-15)
  Sources: _sidebars.scss .sidebar-pane / .content-pane (L1–88), adw-navigation-split-view.c.
  - `adw-navigation-split-view [collapsed] [(showContent)]`: sidebar + content AdwNavigationPages side by side
    (width fraction 0.25, 180–280sp); collapsed: an AdwNavigationView with the content pushed. `collapsed` from
    the app or `collapseAt` (a breakpoint condition through BreakpointService). -->
- [x] Overlay split view (`navigation` entry point). Ticked 2026-11-23: the GTK reference comparison it waited for
  was dropped (decision 0045).
  - `adw-overlay-split-view` with any `adwSplitSidebar` / `adwSplitContent`: `[(showSidebar)]` (side by side the
    column closes with the spring 1 / 0.5 / 500), `pinSidebar`, `sidebarPosition`, `collapsed` / `collapseAt`.
    Collapsed: the sidebar (`.overlay-pane`) slides over the content, which is dimmed (shield) and `inert`; a click on
    it or Escape hides the sidebar; focus moves in and returns. Collapsing hides / expanding shows unless pinned.
  <!-- Plan (2026-11-15)
  Sources: _misc.scss overlay-split-view, _sidebars.scss .overlay-pane (L90–93), adw-overlay-split-view.c.
  - `adw-overlay-split-view [collapsed] [(showSidebar)] [pinSidebar] [sidebarPosition]`: side by side when wide;
    collapsed: the sidebar slides over the content with a dimming shield; click on the shield or Escape hides it
    and returns focus. Inert content while it overlays (modal-like). -->

- Shared: unit tests through the harnesses (`*/testing`), stories for every variant, visual baselines (darwin)
  committed for all eight modes, axe and text spacing clean (all run on a separate Storybook port). Strings run
  through `npm run i18n` (`adw.view-switcher.*`, `adw.tab.close`, `adw.tab.removable-hint`).

Convergence hooks (for the M4a header bar / toolbar view). Internal tokens, exported with a `__` prefix:
- `__ADW_NAVIGATION_PAGE` (`adwaita-clinical/navigation`): the AdwNavigationPage the header bar is in. Read
  `title()` for the title, `canGoBack()` to show a back button (pushed page that can pop, or the content of a
  collapsed navigation split view with content shown) and call `goBack()` from it. The stories' plain headers
  do exactly this.
- `__ADW_SPLIT_VIEW_PANE`: the split view pane the header bar is in (`pane` sidebar / content, `collapsed()`,
  `sidebarPosition()`, `sidebarShown()`), GTK's input for hiding title buttons on inner edges (no window buttons on
  the web) and for a sidebar toggle in an overlay split view's content.
- `adw-view-switcher` (`policy="wide"`) is a self-contained tablist that can sit in the header bar's title slot;
  `adw-view-switcher-bar` is a self-contained bottom bar (today with its own action-bar look; the toolbar view can
  host it as a bottom bar). `__AdwIndicatorBin` / `__badgeDescription` are exported for reuse.
- Escape / Alt+Left handling lives on the views (keydown on the host), so a header bar needs no shortcuts.

### M5 - Code Cleanup/Prefer Platform Hierarchy
#### Domain A – Rules and docs
- [x] CLAUDE.md §2, §5/§6, §6.3, §11 changes; “Platform first” decision; 0012 corrected; inventory Dropdown row fixed
- [x] Audit table filled in for every component

#### M5 platform-foundation audit

`Foundation` means the primary implementation layer. “Own code” entries are retained only because
the named lower layer does not cover an actual GTK/APG/Angular requirement.

| Entry point / components | Foundation | Own code kept, and why |
|---|---|---|
| `button`, `link`, `check`, `switch`, `entry`, `spin-button`, `scale` | HTML + Angular forms/CVA | Disabled anchors share the internal `__AdwDisabledLink` directive (0044): `<a>` has no `disabled` attribute |
| `toggle-group` | Angular + CDK `FocusKeyManager` | None; 1-D movement is on the CDK |
| `level-bar`, `progress-bar` | HTML/CSS + ARIA roles | Native `<progress>` / `<meter>` can't take GTK's look; the level bar draws separate blocks |
| `avatar` | Angular + `__observeResize` | Initials scaled to fit the circle; CSS has no fit-to-width text (0044) |
| `tooltip` | CDK Overlay + `AriaDescriber` + `__observeResize` | Reposition on resize: the overlay positions in script; anchor positioning deferred (0042) |
| `card`, `layout/expander`, `list/expander-row` | HTML/CSS/Angular | Collapsed content is `hidden="until-found"` and opens on `beforematch` (0042) |
| `layout/clamp`, `layout/flow-box`, `layout/wrap-box` | CSS + `__observeResize` + CDK `ContentObserver` (clamp) | Clamp's eased tightening curve and flow box's widest-child columns can't be done in CSS (0044) |
| `list` / rows | Angular + CDK `FocusKeyManager` + CDK `SelectionModel` | CdkListbox not used: rows contain controls, and the click-target `INTERACTIVE` selector stays to leave those controls alone (0043) |
| `list/entry-row` | HTML + CSS `:autofill` | None; `AutofillMonitor` not needed (0042) |
| `column-view` | CDK table + `SelectionModel` | 2-D / reading-order key movement: the CDK key managers are 1-D (0043) |
| `popover`, `bottom-sheet` | CDK Overlay / a11y (`InteractivityChecker`) + `__observeResize` | Native `popover` + anchor positioning reviewed, not adopted in M5 (0042); sheet heights are public signals |
| `menu` / popover menu, menu bar, split button | Angular + CDK `FocusKeyManager` | Not on CdkMenu: sliding submenus and the moved menu element (decision 0012 note, M3) |
| `dropdown`, `combo row` | Angular + CDK `ActiveDescendantKeyManager` in a popover | CdkListbox trial rejected: the external combobox trigger, search entry and Page Up/Down must move together (0043) |
| `dialog`, `alert-dialog` | CDK Dialog | Native `<dialog>` reviewed, not adopted in M5 (0042); the alert's response layout measures button widths (0044) |
| `toast` | Angular + ARIA live region | Own queue; motion waits on `getAnimations()`; `animate.leave` evaluated and not used (0044) |
| `calendar` | Own date logic (date-fns, `Intl`) | 2-D grid movement: no CDK key-manager fit |
| `color-chooser`, `settings` | Angular + CDK `FocusKeyManager` | None; 1-D movement is on the CDK |
| `header-bar`, `toolbar-view` | CSS + `__observeResize` | Strict centring needs both sides' natural widths; toolbar bar heights are public signals and overflow sets `tabindex` (0044) |
| `sidebar`, `tab-view`, `view-stack` | Angular + CDK `FocusKeyManager` | None; 1-D movement is on the CDK |
| `navigation` | Angular + CDK `InteractivityChecker` + Web Animations | Motion waits on the page's `getAnimations()`; one routed-swipe timer, reason in code (0044) |
| `paned` | Angular/CSS | Own separator behaviour and keyboard steps: CSS `resize` has no keyboard support (0015) |
| `breakpoint`, `status-page`, `preferences`, `preferences-dialog` | CSS/Angular + `__observeResize` | Breakpoint conditions and template switching (0029) |
| `shortcuts`, editable label, `carousel`, `tab-overview`, `swipe` | Angular/CDK + own code | Reviewed under the rule in 0041: shortcut dispatch (0030), editable label (0031), swipe tracker (0033) |
| IDs (every entry point) | CDK `_IdGenerator` via `__uniqueId` | None; one shared helper replaces the module-level counters |

**Foundations reserved for M6 and later phases (M5 Domain E; the former Phase 2 is now Phase 4).** New widgets start from these CDK modules:

| CDK module | Used for |
|---|---|
| `@angular/cdk/scrolling` | `adw-grid-view` (`layout`, M6 Domain F: `CdkVirtualScrollViewport`, fixed-size strategy over rows); column view for long data sets (Phase 2a parity candidate) |
| `@angular/cdk/stepper` | not yet needed: no inventory or Terra-mapping row is a stepper today. Any multi-step flow added later starts here |
| `@angular/cdk/tree` | tree data for Phase 4 `terra-outline-view-table` (column view + tree expander) and the later `terra-folder-tree`; column view keeps its own 2-D movement (0043) |
| `@angular/cdk/drag-drop` | M6 Domain F (decision 0040): tab bar (directives, connected bars), column view rows and headers (`createDragRef` / `createDropListRef`: rows and headers are app templates). Content drops (colours, files, text) use HTML drag and drop through `AdwDropTarget`, since CDK cannot take drops from other apps. Every drag has a keyboard alternative (WCAG 2.5.7) |

#### Domain B – Keyboard and selection on the CDK
- [x] Use FocusKeyManager in the sidebar, tab view, toggle group, colour chooser, appearance settings, menu bar and list-base. Flow box, calendar and column view stay custom because they need 2-D movement; write that reason down.
- [x] Try the CDK listbox for the dropdown and list-base, and record the outcome (decision 0043)
- [x] Use SelectionModel for selection in list-base, flow box and column view
- [x] navigation-page.ts:205: replace the focusable-element selector with InteractivityChecker (`isFocusable` + `isTabbable` over the subtree)
- [x] One shared ID helper instead of the 13 nextId++ counters (root `_IdGenerator` helper)

#### Domain C – Observers, motion, media
- [x] The 15 ResizeObserver / MutationObserver instances (13 files) → one ResizeObserver helper, MutationObserver uses → ContentObserver (decision 0044)
- [x] toast.ts:383 and navigation-view.ts:260: drop the matchMedia checks and wait on getAnimations() instead; this also removes navigation view’s 600 ms timer and the page's animationend / transitionend listeners (0044)
- [x] Each observer checked against container queries / `:has()`; reasons per component in 0044
- [x] Toast dismissal → animate.leave evaluated and retained explicit state; no behavior split (decision 0044)
- [x] The disabled-link click blocker in button.ts, link.ts and card.ts → one shared directive

#### Domain D – HTML and CSS
- [x] Expander and expander row: `hidden="until-found"` or `<details>`, so collapsed content can be found with Ctrl+F
- [x] Entry row: treat autofilled fields as non-empty (:autofill)
- [x] Dark-scheme rules → `light-dark()` (generated by `extract-adw-tokens.mjs`; no component `@include dark` usages remain)
- [x] Evaluate popover plus anchor positioning against the CDK overlay, and `<dialog>` against CDK Dialog. Decision only, no rewrite.

#### Domain E – Angular
- [x] Evaluate @angular/aria (it would be a new dependency, so §12 requires a decision): not added (0042)
- [x] Audit table: foundations for scrolling, stepper, tree and drag-drop recorded for M6 and Phase 2

### M6 – Phase 1 gap closure
Renumbered from M5 on 2026-11-22. Domains A–D were finished before M5 existed; E–H resume after M5.

Plan and details: `docs/spec/phase-1-gap-closure.md` (accepted 2026-11-15). Each new widget gets its inventory
row (already added under M6) and a plan comment here before it is built. Order: A (with C's two bugs) → B, C, D1, D2
in parallel → E → F (G and H dropped 2026-11-23).

Domain A – Repo hygiene and docs
- [x] Drop the `COPYING` requirement (NOTICE, README, CLAUDE.md §3)
- [x] Renumber decisions 0017→0016, 0018→0017, 0019→0018 and every reference to them
- [x] Remove hard-coded `reference/` paths: tools and container take the source location as an argument / env var;
  delete `docs/reference-versions.md`; keep the `// adw:` comments
- [x] Remove the Terra theme review and commit-hash items from CLAUDE.md §14
- [x] SPDX headers written by the three generators; `vitest.shims.d.ts`, `.storybook/typings.d.ts`
  (generated SCSS re-run; the icon font binary was kept as committed, since its build embeds timestamps)
- [x] README: install, peer dependencies, services, entry-point imports, icon font asset, upstream sources
  (`AC_REFERENCE_DIR`). The settings component is documented when Domain B builds it.
- [x] Maintainer: icon-set provenance for NOTICE (2026-11-24): derived from the GNOME Adwaita icons and Terra's
  icons, restyled, duplicates removed; CC BY-SA 3.0. NOTICE and decision 0006 updated.
  The library's package.json says `LGPL-3.0-or-later AND CC-BY-SA-3.0`; `npm run build` now copies LICENSE and NOTICE
  into `dist/adwaita-clinical` (ng-packagr can't read assets outside the library), so the packed library carries them.

Domain B – Theming services and settings component
- [x] ThemeService follows `prefers-color-scheme` / `prefers-contrast` live; `color-scheme` on `:root`; prefer-light /
  prefer-dark
  - Live through CDK `BreakpointObserver` (matchMedia change events; nothing matches on the server). New
    `systemColorScheme` (`light` / `dark` / `none`) and `systemHighContrast` signals; `dark` is `get_is_dark()`.
    `prefer-dark` pins `dark` only when the OS states neither (decision 0019).
  - `color-scheme` was already on `:root` from the generated tokens (`light`, `dark` under the same media query /
    pin as the palette), which follows a pin where `light dark` would not; kept (decision 0019).
- [x] `THEME_STORAGE` / `ACCENT_STORAGE`, restored in `provideAdwaitaClinical()`
  - Keys `color-scheme`, `contrast`, `accent` (`default` = build accent); invalid values ignored. The config's
    scheme, contrast and initial accent are app defaults, applied unsaved; a saved user choice wins.
    `theme.storage` / `accent.storage` options.
- [x] System accent through CSS `AccentColor` (feature check, AA policy kept)
  - `setAccent('system')`: `CSS.supports('color', 'AccentColor')`, computed value read from a probe (browser only),
    through `accentColors()` with the configured policy, re-read on window focus; falls back to the build default.
    `AccentService.selected()`, `defaultPreset`, `presetLabels`, `systemAccentSupported`.
- [x] `AdwAppearanceSettings` (`settings` entry point)
  - Preferences group: colour scheme toggle group (System / Light / Dark) in a row suffix, "High Contrast" switch
    row, accent swatches (radio group in the row body, wraps), density and font combo rows. Inputs `rows` (which,
    in order), `accents`, `systemAccent`, `title` (default "Appearance", seeded from Terra), `description`,
    `separateRows`. Swatch styles from `_color-chooser.scss` colorswatch + `.circular`; high contrast edge;
    forced-colors keeps the colour with a CanvasText outline and a Highlight ring on the checked / focused one.
  - Keyboard: toggle group and combo rows as before; swatches APG Radio Group (arrows mirrored in RTL, Home /
    End, roving tab stop; arrows don't also move between rows). Harness `AdwAppearanceSettingsHarness`
    (`settings/testing`), 9 unit tests, stories In preferences page / Chosen rows / Separate rows / Accent keyboard
    (play, `no-visual`). 22 new strings (`adw.appearance.*`). Visual baselines committed; axe and text spacing pass
    (the text-spacing overlap check now skips `.visually-hidden` text, which a combo row's subtitle could "overlap").
  - No GTK reference pair: libadwaita has no such widget (GNOME Settings' appearance panel is not in `reference/`).
  <!-- Plan (2026-11-15)
  Sources: adw-style-manager.c (color schemes, get_is_dark, accent), adw-accent-color.c; _color-chooser.scss
  (colorswatch), _buttons.scss (.circular); APG Radio Group for the swatches.
  - Built only from existing widgets: preferences group, action row (+ toggle group suffix, swatch body), switch
    row, combo rows with options. Wired straight to the services; no CVA (it is not a form control).
  - Rows chosen and ordered by an input; accents filtered to known presets; System only where supported. -->
- [x] Storybook toolbar goes through the services
  - Every story's application gets an environment initializer that applies the toolbar through ThemeService,
    AccentService, DensityService and FontService (and an effect for later changes), with in-memory storage.
    Direction and locale stay direct. Toolbar gains `prefer-light` / `prefer-dark` and the `system` accent.

Domain C – Style rules and utilities
<!-- Plan (2026-11-17), decision 0020
Sources: _views.scss (.view, textview.inline), _toolbars.scss (splitbutton L64–66), _common.scss (.lowres-icon,
.icon-dropshadow, %needs_attention), _spinner.scss, _popovers.scss (> toolbar), _sidebars.scss (flowboxchild,
empty statuspage), _buttons.scss (button.card:checked, menubutton.card, stackswitcher), _scrolling.scss
(undershoot), _scale.scss (.fine-tune), gtkrange.c (zoom), gtkstackswitcher.c; APG Tabs for the stack switcher.
- CSS-only where libadwaita is CSS-only; the flat split button and card states become shared mixins.
- Stack switcher on AdwViewSwitcherBase with AdwButton tabs; scroll hook as a directive + global utility classes.
- Skips recorded in 0020: stack sidebar, view switcher title, font button; tab button moves to Domain E. -->
- [x] Bug: global `.view` utility (calendar background)
  - `.view` in the utilities layer (`_views.scss` L1–18: `:disabled` / `[aria-disabled]`, `[aria-selected]`, Highlight
    in forced colours). The calendar's view fill now comes from it (light / dark / high contrast baselines refreshed).
- [x] Bug: split buttons flat in toolbars and header bars
  - `%flat_split_button` is a mixin (`menu/_split-button-flat.scss`) shared by `.flat` and `%toolbar`; raised,
    suggested, destructive and opaque split buttons keep their look (the arrow-button flattening skips their halves).
    Story "Split Buttons" in the header bar.
- [x] `.icon-dropshadow`, `.lowres-icon`
  - On `adw-icon` as chains of `drop-shadow()` (GTK's `-gtk-icon-shadow` values); none in forced colours. Story "Shadows".
- [x] `button.card:checked` and states; `menubutton.card`
  - `AdwCard [(active)]` makes a toggle card (`aria-pressed`, click flips it; harness `isActive()` / `isToggle()`);
    `.card` on `adw-menu-button` is a card that opens a menu (selected look while open). States shared through
    `card/_card-states.scss`; Highlight fill when pressed in forced colours. Story "Toggle Cards".
- [x] `AdwTextArea` `inline` variant
  - `inline` input (`.inline`): no fill, inherited colour, focus ring kept (`_views.scss` L31–40); harness `isInline()`.
- [x] List section headers: `adw-list-header` in `adw-list-box`, done in D1 (decision 0023)
- [x] `adwScrolledWindow` scroll-area hook
  - `[adwScrolledWindow] undershoot="top bottom start end"` sets `.adw-scrolled-window.undershoot-*`; the global
    utility draws the shades with the CSS-only `undershoot` mixin (every combination of edges, start / end mirrored
    in RTL, the 1px line in high contrast), fill `--ac-undershoot-bg`. Overshoot left to native overscroll.
    Harness `AdwScrolledWindowHarness.getUndershoot()`, unit tests, story "Scrolled window / Undershoot".
- [x] Spinner disabled opacity; popover `.adw-toolbar` reset; `.navigation-sidebar` flow-box children; empty
  sidebar status page `.compact`
  - Spinner dims inside a disabled control / fieldset or with `aria-disabled` (`_spinner.scss` L1–11). Popover
    contents reset a direct `.toolbar` (L29–34). `adw-flow-box class="navigation-sidebar"`: 3px frame, children
    with 8px padding, 3px margin, menu radius and the sidebar states (story "Navigation Sidebar"). An empty
    sidebar (not page mode) makes its placeholder status page compact through DI (unit test).
- [x] Stack switcher / stack sidebar; view switcher title; font button; tab button (with E's tab overview);
  scale `.fine-tune` (each added or skipped with a decision)
  - `adw-stack-switcher [stack]`: linked `button[adw-button]` tabs, icon (title as name and tooltip) or title
    (min 100px), the needs-attention dot (`%needs_attention`, animated unless reduced motion; CanvasText /
    HighlightText in forced colours); APG Tabs keys from the shared switcher base; harnesses are the view
    switcher ones. Story "Stack Switcher". Inventory row updated.
  - Scale fine-tune: Shift-press starts a pointer-captured drag at a quarter speed, `.fine-tune` grows the trough
    by 3px a side, native `input` / `change` events (unit test).
  - Skipped (decision 0020): stack sidebar (AdwViewSwitcherSidebar covers it), view switcher title (deprecated),
    font button (no font enumeration on the web). Tab button: Domain E.
  - GTK reference pairs for these are left to Domain G.
- Domain C check (2026-11-17): unit 359, story tests 180, i18n, and visual / a11y / text-spacing in all modes pass for
  the changed stories; baselines refreshed for calendar (view fill), text area, spinner, and the new stories. Known
  flake, not from this work: `toast--custom-title` in OpenDyslexic differs about half the time (the bold face in the
  custom title seems to load after `document.fonts.ready`).

Domain D – API completeness
- [x] D1: alert dialog response `enabled` / label while open; `AdwDialogRef.canClose` signal; `followsContentSize`
  (decision 0021)
- [x] D1: spin button / spin row custom parse and format (GtkSpinButton input / output)
- [x] D1: status page image slot; rows `titleSelectable`; `AdwLinkRow` (decision 0022)
- [x] D2: view stack `hhomogeneous` / `vhomogeneous` (decision 0026)
- [x] D2: navigation view `replaced`, page `showing` / `hiding`, forward navigation (decision 0024)
- [x] D2: tab view context menu, close others / before / after, reorder + `pageReordered` (decision 0025)
- D1 / D2 integration (2026-11-17): visual baselines for the nine new stories in all eight modes committed; axe and
  text spacing pass. GTK reference pairs for the new states are left to Domain G. Two existing screens
  (`combo-row-open` forced-colors, `checks-and-radios` OpenDyslexic) differ by a few pixels only under full
  parallel load and pass when re-run: flaky, not re-baselined.
- [x] Popover menu `inline-buttons` / `circular-buttons` sections (M3 deferred item)
  - `adw-menu-section displayHint="inline-buttons" | "circular-buttons"`; items take `iconName` (verb-icon) and show
    only the icon, the label visually hidden as the accessible name and as the `title` tooltip (gtkmodelbutton.c
    update_tooltip). Inline rows: label at the start (names the group, indented past the indicators), flat 32px
    (28px compact) buttons at the end; circular rows: homogeneous, 38px ringed buttons, first / last at the ends.
    Checked row items get the flat button's checked fill (a 3px ring in forced colours). `_menus.scss` L10–56;
    `.osd` check / radio (L103–110) needs nothing (indicators have no fill). Harness: `getDisplayHint()`,
    `isIconOnly()`, `getIconName()`, `getTooltip()`; inline labels in `getSectionTitles()`.
  - Keys (decision 0027): a row is one line for Up / Down / Home / End (entered on its first button), Left / Right
    move along it (mirrored in RTL) and at its ends fall back to submenu back / menu bar moves. Story
    "Button Sections" (baselines in all modes); axe clean. Not ported: `horizontal-buttons`, keyboard-focus tooltips.
- [x] Toast custom title as a template slot (M3 deferred item; no markup)
  - `ToastOptions.customTitle`: an `ng-template` (context `$implicit`: the toast) shown instead of the title, which
    it clears (adw_toast_set_custom_title); no `.heading`, one line. The announcement reads the rendered template's
    text after it is drawn (libadwaita says only "A toast appeared"), same `adw.toast.appeared-*` strings. Harness
    `hasCustomTitle()`; story "Custom Title" (baselines in all modes). Decision 0027.

Domain E – New widgets
<!-- Plan (2026-11-22), decision 0028
Sources: adw-preferences-dialog.c / .ui (search filter, result subtitle, view switcher breakpoint, Ctrl+F,
key capture, push_subpage, add_toast), _preferences.scss; APG Dialog (Modal) and Tabs.
- Own entry point `preferences-dialog` (view-stack → sidebar → preferences would make a cycle).
- Wraps adw-dialog with lazy content: toast overlay > navigation view > root page > toolbar view (header bar
  with search toggle and wide switcher / search entry; pages toolbar view with view stack + switcher bar).
- Pages moved into view stack pages; rows register with their page via ADW_ROW_REGISTRY for search.
- Subpages are ng-templates pushed onto the internal navigation view. -->
- [x] `AdwPreferencesDialog`
  - `preferences-dialog` entry point (decision 0028): `adw-preferences-dialog [(open)] title searchEnabled
    [(visiblePageName)] contentWidth contentHeight canClose presentation`, `closed` / `closeAttempt`,
    `pushSubpage()` / `popSubpage()` / `addToast()`; `ng-template[adwPreferencesSubpage]`. Pages gain `name` and
    `iconName`. Wide view switcher in the header bar, bottom switcher bar at or below max(110pt × pages, 400px)
    (measured on the dialog). Search (button, Ctrl/⌘+F, type to search): case-insensitive on row titles and
    action-row subtitles, rows in components' views included; results name "Page → Group"; activating one shows
    the page and focuses the row (focus-visible); Enter goes to the first result; Escape closes the search only.
    "No Results Found" status page. 7 new strings (`adw.preferences-dialog.*`). Harness
    `AdwPreferencesDialogHarness`, 13 unit tests; stories Pages / Narrow / Single Page / Search / No Results /
    Subpage, plus Result Focuses Row (play, `no-visual`).
- [x] `AdwBreakpointBin`; apply / unapply outputs on `adwBreakpoint`
  - `<adw-breakpoint-bin>` in `layout` (decision 0029): `adwBreakpoint` directives inside it check their
    conditions against the bin's size (ResizeObserver); the last matching one applies (`currentBreakpoint`,
    `data-ac-breakpoint`); focus kept across a switch; nothing applies before measuring or on the server.
    Conditions parsed once (`parseBreakpointCondition`) and either turned into media queries (unchanged) or
    evaluated (`evaluateBreakpointCondition`: inclusive, pt at 96 dpi, sp with the root font size, ratios
    crosswise). `apply` / `unapply` outputs and an `applies` signal on `adwBreakpoint`. Harness
    `AdwBreakpointBinHarness`, 5 unit tests plus condition evaluation tests; stories Widths (play) and
    Resizable (`no-visual`). No strings.
- [x] Keyboard shortcut binding and dispatch; Ctrl+? opens the shortcuts dialog
  - Decision 0030. `matchAccelerator` (GTK accelerator format, `<Primary>` per platform, alternatives,
    Shift consumed by the character, physical key for non-Latin layouts; sequences / ranges display-only).
    `AdwShortcutRegistry.bind(accel, handler, {scope, allowInEditable})`: one document keydown listener,
    inner scopes then latest binding first, text fields skipped by default, `false` passes the key on;
    `ShortcutsItem.action` binds listed items. `provideShortcutsDialog()` / `bindAccelerator()` bind
    Ctrl+? (⌘?) to the dialog, which opens once. 13 new unit tests; story Bindings (play, `no-visual`).
    No strings.
<!-- Plan (2026-11-22): AdwWrapBox
Sources: adw-wrap-box.c, adw-wrap-layout.c (count_line_children, box_allocate, allocate_line), adw-length-unit.c.
- Flexbox: flex-wrap (wrap-reverse), column-gap / row-gap from the spacings (px / pt / sp as the clamp),
  `justify-content: start | center | end` for `align`, children `flex-grow: 1` for fill, space-between for spread,
  row-reverse for end-to-start, column for vertical.
- Last line unjustified: a zero-basis filler pseudo-element with a huge grow factor at the end of the last line.
- Wrap policy minimum: children start at min-content and grow to max-content.
- Natural line length: inline-size containment with contain-intrinsic-inline-size (only matters where the
  box is sized to its content, as GTK's natural size).
- Line homogeneous: CSS can't size flex lines alike, so a ResizeObserver pass sets every child's block size
  to the largest child's (= GTK's equal lines).
- Layout only: no role, no keys, no strings. -->
- [x] `AdwWrapBox`
  - `adw-wrap-box` in `layout` (decision 0034): `childSpacing` / `lineSpacing` (+ units), `justify` none / fill /
    spread with `justifyLastLine`, `align`, `packDirection`, `wrapReverse`, `wrapPolicy`, `lineHomogeneous`,
    `naturalLineLength` (+ unit), `orientation`. Flexbox does the layout; `align` rounds to start / centre / end,
    the unjustified last line packs at its start (filler), homogeneous lines are measured (ResizeObserver).
    `lengthUnitCss` shared with the clamp. Harness `AdwWrapBoxHarness`, 5 unit tests; stories Justify (play),
    Align and Direction, Lines and Policy (play), Vertical and Natural Length; baselines in all modes, axe and
    text spacing pass. No strings. GTK reference pair left to Domain G.
<!-- Plan (2026-11-22): AdwMultiLayoutView
Sources: adw-multi-layout-view.c, adw-layout.c, adw-layout-slot.c; adw-multi-layout-demo-dialog.ui.
- Layouts and children as ng-templates; children created once as embedded views and moved between slot
  ViewContainerRefs (detach / insert), so their state survives; focus restored after a move.
- Slots find the view through DI (the layout template is declared inside it); display: contents.
- No role, no keys, no strings. -->
- [x] `AdwMultiLayoutView` / `AdwLayout` / `AdwLayoutSlot`
  - In `layout` (decision 0035): `adw-multi-layout-view [(layoutName)]`, `ng-template adwLayout`,
    `ng-template adwLayoutChild`, `adw-layout-slot slotId`; `getChild(id)`. Children are moved, not re-created
    (state and focus kept; a child without a slot stays alive out of the document). Harness
    `AdwMultiLayoutViewHarness`, 6 unit tests; stories Switching (play: typed text survives both moves) and
    Follows Breakpoint Bin (`no-visual`). No strings. GTK reference pair left to Domain G.
- [x] `AdwEditableLabel`
  - `entry` entry point (decision 0031). Click, Enter or Space edits; Enter keeps, Escape restores, leaving
    keeps (after 100 ms, as stop_editing_soon); the field opens focused with its text selected and focus
    returns to the label only if it was inside. Button named "label: text" with an edit hint; the field
    named by `label` while editing. `[(text)]`, `[(editing)]`, `startEditing()` / `stopEditing(commit)`,
    `(changed)`, `disabled`; CVA with `aria-invalid` and the error colours. Styles from `_labels.scss`
    (view colours) and `_column-view.scss` (focus / editing outlines). 2 new strings. Harness
    `AdwEditableLabelHarness`, 7 unit tests; stories States and Editing (play, `no-visual`).
- [x] Animation API (Web Animations; CSS stays the default)
  - Done as CSS, at the maintainer's request (decision 0032): `styles/_easing.scss` gives every AdwEasing
    (35) as `easing(name)`: exact `cubic-bezier()` for quad / cubic / back in and out, `linear()` samples
    of adw-easing.c otherwise. `easing()`, `$easing-names` and `spring()` are public from
    `adwaita-clinical/styles` (README "Motion"). Toast, rows, toolbar view, banner and switch now use them
    instead of their own Béziers. No TypeScript animation classes; velocity-dependent springs are decided
    with the swipe tracker. `styles/motion.test.mjs` (in `npm run test:tools`) checks the easings and a
    spring against the C formulas.
- [x] Shared swipe tracker; swipe-back in navigation and split views
  - Decision 0033. Internal entry `adwaita-clinical/swipe`: adw-swipe-tracker.c's logic (threshold,
    velocity history, fling projection, snap points, long swipes, overshoot) and a touch binding that decides on
    the first move, leaves scrollable content its drags and skips touches a nested swipeable took. While dragging,
    progress custom properties drive the CSS; on release the existing transitions finish (no JavaScript
    animation; velocity picks the end point only).
  - Navigation view and collapsed navigation split view: swipe back when the top page can pop, RTL mirrored;
    `popped` / `hiding` / `showing` only once it completes. Overlay split view (collapsed): edge strip shows the
    sidebar, a swipe on it hides it; `enableShowGesture` / `enableHideGesture`. Bottom sheet and bottom-sheet
    dialogs moved onto it (`__attachSheetSwipe`); a mouse drags the sheet's handle only.
  - Tests: 10 tracker, 6 navigation / overlay swipe, sheet and dialog swipe specs updated; story play tests
    pass; overlay swipes checked in headless Chromium. Not ported: swipe forward, velocity-seeded springs,
    overlay overshoot.
<!-- Plan (2026-11-22): AdwCarousel
Sources: adw-carousel.c (keynav_cb, scroll_cb, scroll_to, page-changed), adw-carousel-indicator-dots.c /
-lines.c (snapshot_*), demo/pages/carousel; APG Carousel.
- New `carousel` entry point. Viewport with CSS scroll snapping (touch, touchpad, focus); swipe tracker for mouse
  drags only; wheel steps a page; keys on the host.
- Indicators are DOM + CSS from `position`, decorative. 3 strings (roledescriptions, "n of count"). -->
- [x] `AdwCarousel` + indicator dots / lines
  - `carousel` entry point (decision 0036): `adw-carousel label orientation spacing interactive allowMouseDrag
    allowScrollWheel`, `position` / `nPages` / `currentPage`, `scrollTo(i, animate)`, `(pageChanged)`;
    `adw-carousel-indicator-dots` / `-lines [carousel] orientation`. Native scroll snapping, mouse drag through the
    swipe tracker, wheel pages, keys (arrows mirrored in RTL, Page Up / Down, Home / End). APG Carousel region and
    slides ("n of count"). 3 new strings. Harness `AdwCarouselHarness`, 6 unit tests; stories Dots (play), Lines
    (play), Vertical, Not Interactive. Keys, RTL and mouse drags checked in headless Chromium.
  - One page per swipe, enforced: `allowLongSwipes` removed (decision 0048). A fast trackpad flick in the demo
    crossed two pages with it on.
<!-- Plan (2026-11-22): Tab overview + AdwTabButton
Sources: adw-tab-overview.c / .ui (search, empty states, new tab button, Escape / Ctrl+F), adw-tab-grid.c
(columns, focus moves), adw-tab-thumbnail.c / .ui (close / unpin, needs-attention), adw-tab-button.c (count, ∞
from 100); _tab-view.scss L183–306, _buttons.scss tabbutton L647–663.
- In `tab-view`: `adw-tab-overview` wraps the app part with the view; thumbnails are static copies (decision
  0037). `button[adw-tab-button]` on the button base with the internal indicator bin.
- Modal dialog, roving tab stop over thumbnail buttons, search on title / tooltip / new `keyword`. -->
- [x] Tab overview + `AdwTabButton`
  - `adw-tab-overview [view] [(open)] title enableSearch enableNewTab secondaryMenu inverted (createTab)` and
    `button[adw-tab-button] [view] [overview]` in `tab-view` (decision 0037); `AdwTabPage` gains `keyword`.
    Thumbnails are copies taken on open, hidden pages laid out first. Modal dialog, arrows / Home / End / Enter /
    Delete, Escape, Ctrl+F, focus returned. Icon aliases `adw-tab-new-symbolic`, `adw-tab-unpin-symbolic`; 12 new
    strings. The indicator bin now loads its own styles. Harnesses `AdwTabOverviewHarness`,
    `AdwTabThumbnailHarness`, `AdwTabButtonHarness`; 7 unit tests; stories Closed, Open (play), Search (play), No
    Results (play), Empty, Inverted, Tab Buttons. RTL and dark checked in headless Chromium. GTK reference pair
    left to Domain G.
<!-- Plan (2026-11-22): AdwFadingLabel, AdwBin, adaptive preview
Sources: adw-fading-label.c (measure, size_allocate, snapshot, is_rtl), adw-bin.c, adw-adaptive-preview.c,
adw-adaptive-preview-presets-private.h, _inspector.scss adaptive-preview.
- Fading label in `layout`: placed by `align` in CSS, mask-image fade, ResizeObserver for "cut".
- AdwBin: skip (`ng-content`). Adaptive preview: Storybook decorator + toolbar, off by default. Decision 0038. -->
- [x] `AdwFadingLabel`
  - `adw-fading-label [label] [align]` in `layout` (decision 0038): one line, placed by `align`, 18px mask fade on
    each cut edge, `dir="auto"`, the full text as `title` while cut. Harness `AdwFadingLabelHarness`, 3 unit tests;
    stories Align, Right To Left Text, In A Heading. Tab bar titles now use it (maintainer, 2026-11-22; 48 tab view baselines refreshed). The
    text-spacing check accepts a faded label with a title.
- [x] `AdwBin` (or a skip decision)
  - Skipped (decision 0038): `<ng-content>`, `@if` / `@switch` and the outlets do what AdwBin does.
- [x] Adaptive preview as a Storybook addon / decorator
  - `.storybook/adaptive-preview.ts` (decision 0038): toolbar Device / Shell / Orientation with libadwaita's
    presets, frame styles from `_inspector.scss`, the screen a size container. Off by default; baselines
    unchanged. Checked by eye on the tab overview stories (phone portrait, OnePlus 6 landscape).
- [x] Breakpoints in templates and styles (maintainer request, 2026-11-22)
  - Decision 0039 (unit 444, story tests 213, tools 18, e2e 3,658 screens pass; no existing baseline changed): Sass `adw.breakpoint($condition, $in: viewport | bin)` and `breakpoint-query()` with libadwaita's
    syntax; `adw-breakpoint-bin` is a named inline-size container; names `small` / `medium` (`ADW_BREAKPOINTS`,
    `$breakpoints`); viewport `adwBreakpoint`s now apply last-match-wins through `BreakpointService`
    (`currentBreakpoint`). Node test checks the Sass queries against the TypeScript parser; unit tests for names
    and the viewport rule; story "Styles Follow The Bin" (CSS only). README section "Breakpoints".
- Domain E check (2026-11-22): unit 441, story tests 212, tools, i18n check and the library build pass; visual / a11y /
  text-spacing pass for every story in all eight modes (3,640 screens). Existing baselines are unchanged, except the
  icon aliases gallery, which gains the two new tab aliases. GTK reference pairs for the Domain E widgets are left to
  Domain G. The text-spacing check skips carousel viewports, tab overview thumbnails and faded labels with a
  title, as recorded in decisions 0036–0038.

Domain F – Drag and drop and data views
<!-- Plan (2026-11-22): decision 0040 first. CDK drag-drop moves items (tab bar, column view rows and headers) and
emits requests the app applies (0016); HTML drag and drop transfers content through one AdwDropTarget directive
([data-drop-active] for :drop(active)). Shared [adwContextMenu] in `menu`. Then tab bar (adw-tab-box.c reorder
bindings, between bars via a root registry), column view (row / header drag, resize handle, editable cells,
scroll-driven undershoot), adw-grid-view on CDK virtual scrolling (gtkgridview.c, APG Grid), colour chooser
(gtkcolorswatch.c checkerboard, customize, drag source / drop), list rows and sidebar (adw_sidebar_setup_drop_target,
TIMEOUT_ACTIVATE). Maintainer: list and sidebar rows are drop targets only; tabs move between bars, not windows. -->
- [x] Decision: `@angular/cdk/drag-drop`; keyboard alternatives (WCAG 2.5.7)
  - Decision 0040: CDK drag-drop moves items, HTML drag and drop (`AdwDropTarget`, root entry point) takes
    content; `[data-drop-active]` in adw.base with per-widget exceptions; a keyboard and a no-drag path for every
    drag. `[adwContextMenu]` (menu entry point): right click, Shift+F10, Menu key. Supersedes 0025 point 4.
- [x] Drag and drop: column view rows, tab bar reorder, colour swatches, list and sidebar rows, column headers
  - Tab bar: drag within a bar and between bars on the page (`pageTransferred`; pinned tabs and a view's last page
    stay), `dnd tab` preview, a drag resting on a tab selects it (`extraDropTypes` / `extraDrop`). Keys: Shift+arrows
    / Page Up / Page Down / Home / End on a tab (mirrored in RTL), Ctrl+Shift+Page Up / Down / Home / End in the view.
    Story "Drag And Drop" (keyboard play test; pointer drags checked in the browser).
  - Column view: `reorderableRows` (`rowReordered`; tree rows move among siblings; Ctrl+Shift+arrows / Home / End)
    and `reorderableColumns` (`th[adwColumnHeader]`, `columnsReordered` with the new order; Ctrl+Shift+Left / Right).
  - Colour swatches drag as `application/x-color` and hex text; custom swatches take drops (2px ring).
  - List rows take `[adwDropTarget]` (story "Drop On Rows"); `adw-sidebar` `dropTypes` / `dropEffect` / `dropped`,
    and `dragMotionActivate` on items (500 ms, adw-sidebar.c). Not ported: detaching a tab into a new window,
    drags between overview thumbnails, list and sidebar reordering (not upstream).
- [x] Column view: sticky-header undershoot, resizing and reordering, editable cells (M2 deferred items)
  - Undershoot: `th.cdk-table-sticky::after`, faded in by a scroll-driven animation (`scroll(nearest block)`), so it
    works in any scroller, `[adwScrolledWindow]` included; high contrast draws a 1px line. Story "Scrolling".
  - Resizing: `resizable` and `[(width)]` on `th[adwColumnHeader]`; a separator handle (pointer capture; arrows by
    10px, Shift 50px, mirrored in RTL; Home minimum 40px; End or a double click natural width). Own code, as the
    paned (0015): CSS `resize` has no keyboard and does not apply to table cells.
  - Editable cells: `adw-editable-label` in cells; F2 on a row edits its first label, Escape returns to the row,
    clicks on a label do not activate the row. Stories "Reorder Rows", "Reorder And Resize Columns", "Editable Cells".
- [x] Grid view virtual scrolling (M2 deferred item)
  - `adw-grid-view` (`layout`): `items`, `ng-template[adwGridViewItem]`, `minColumnWidth`, `minColumns` /
    `maxColumns` (1 / 7, GtkGridView), `itemHeight` (measured when null), selection modes, `[(selection)]`,
    `itemActivated`. CDK virtual scroll viewport over rows; columns follow the width (`__observeResize`).
    ARIA grid with `aria-rowcount` / `aria-colcount` / `aria-rowindex`; arrows (RTL), Home / End, Ctrl+Home / End,
    Page Up / Down scroll to the target and focus it once rendered (own code: CDK has no virtual 2-D focus
    manager). Stories "Virtual Scrolling" (1,000 items, play test), "Selection".
- [x] Colour chooser checkerboard and "Customize" context menu (M3 deferred item)
  - Checkerboard (10px cells, 20px repeat, `repeating-conic-gradient`) behind translucent swatches, the editor
    sample, the alpha scale and the colour button; GTK's greys replaced by `--light-5` / `--dark-2`.
  - "Customize" on every swatch (`[adwContextMenu]`; Enter / Space on the selected swatch): a custom colour is
    edited in place, a palette colour becomes a new custom colour. Stories "Translucent", "Customize", "Drag".
- Domain F check (2026-11-22): unit 472, story tests 225, tools 18, i18n check and the library build pass; visual / a11y /
  text-spacing pass for every story in all eight modes (3,927 screens). Changed baselines: colour chooser Palette and
  Editor (checkerboard), grid view (captions no longer dimmed). e2e screens now wait for a story's play function, and
  the text-spacing check skips scroll-driven animations. GTK reference pairs for the Domain F widgets are left to Domain G.

API gap review (2026-11-23): every libadwaita `adw-*.c` and the ported GTK widgets' properties, signals and public
functions checked against the library. Most misses are covered the Angular way (content projection for children and
`buildable`, templates and outputs for GActions / GMenu models, CSS for measure / snapshot) or are out of scope
(markup, mnemonics, About dialog, JS animation classes, font button, view switcher title, live thumbnails, window /
application / settings back ends, deprecated widgets). Real gaps left:
- [x] Tab page indicator (AdwTabPage:indicator-icon, -tooltip, -activatable; AdwTabView::indicator-activated).
  `indicatorIcon` / `indicatorTooltip` / `indicatorActivatable` on `adw-tab-page`, `indicatorActivated` on the view.
  At the tab's start (end when inverted), in place of a pinned tab's icon, top start on overview thumbnails. Not a tab
  stop, as in GTK (the docs ask apps to offer the action elsewhere too); its tooltip is the tab's description.
- [x] Sidebar item context menu: `menuModel` on `adw-sidebar` and `adw-sidebar-section` (the section's wins),
  `setupMenu` / `menuItem`, through `[adwContextMenu]` (right click, long press, Shift+F10, Menu) in both modes.
- [x] Search entry: `nextMatch` / `previousMatch` on Ctrl+G / Shift+Ctrl+G (⌘ on Apple systems) and `searchStarted`,
  which the search bar's key capture fires through an internal `adw-search-started` event.
- [x] Dropdown and combo row sections: `adw-option-section [title]` (role group named by its header, listview >
  header style lined up with the options' text); a search hides sections it empties.
- [x] Scale: `fillLevel`, `showFillLevel`, `restrictToFillLevel` (clamped in the input's capture phase, before forms
  see it; a lower level pulls the value back) and `hasOrigin`.
- [x] Calendar: `showHeading`, `showDayNames` (hidden from sight; the grid keeps its name and column headers).
- [x] Single-click activation. Defaults already matched GTK: column / grid view activate on a double click, list box /
  flow box on a single click. Added `singleClickActivate` to the column view and grid view (a click activates, hover
  selects, as gtklistfactorywidget.c) and `activateOnSingleClick` to the list box and flow box (default on; a click on
  an option now also emits the row's `activated`, as GTK; Ctrl / Shift clicks still only change the selection).
  Checked: unit 487, stories 234, library build, i18n; e2e visual / a11y / text-spacing for the changed groups.
- Low value (maintainer's call, 2026-11-24):
  - [x] ~~Navigation view `hhomogeneous` / `vhomogeneous`~~: skipped. Pages fill their container on the web, so
    sizing the view to its largest page has almost no effect.
  - [x] ~~Public `visibleSubmenu` on popover menus~~: skipped. Submenus open from keyboard and pointer; opening one
    from code is rarely needed.
  - [x] ~~Menu button `active` as a model~~: skipped in Phase 1; moved to Phase 2a, Domain D4 (2026-11-24).
  - [x] Switch delayed state (GtkSwitch:state, ::state-set). Done 2026-11-24. `state` input (unset: follows
    `active`, as GTK's default ::state-set handler) and `stateSet` output (user toggles only; writes from code or
    forms don't emit it, unlike GTK, since the caller already knows the value). As gtkswitch.c, the slider and
    `aria-checked` follow `active` and the trough and slider colour follow `state` (GTK's :checked), carried by
    `data-ac-state="on|off"` on the host; forced colors split the same way. No extra ARIA while pending, as GTK:
    apps report the outcome (e.g. a toast when a save fails). Harness `getState()`. Stories: two pending switches
    in "States"; "Delayed State" (a save that succeeds and one that fails, play test). Checked: unit 498, switch
    story tests, library build; visual / a11y / text spacing for the switch stories in all eight modes (new
    baselines). Found while checking: OpenDyslexic baselines across the library (185 of 216) and the boxed list's
    value rows (spin row's last button) were not regenerated after f66397a (decision 0047); regenerated below.
- [x] Visual baselines brought up to date (2026-11-24; maintainer checked the changed widgets by hand). 285 stale
  screens, all from f66397a: every OpenDyslexic screen whose text height changed with the line-metric overrides
  (decision 0047: glyphs and spacing unchanged, lines shorter); homogeneous toggle groups (appearance settings,
  preferences page and dialog); the spin row's circular last button (value rows, selectable titles); the alert
  dialog's width cap (stacked responses; default in forced colors, where the 1px border now wraps the body onto
  two lines); the carousel "Lines" story, which now ends on page 2 (steps count from the target page). The
  resizable split view stories (decision 0049) had no committed baselines; added (24 screens). Visual 1,728 pass;
  a11y and text spacing 2,380 pass (axe clean, no clipping in either font).
  - Popover fix found by the rerun: the arrow was placed once, so a label that grew after opening (OpenDyslexic
    swapping in) left it off the anchor's centre, and "Pushed Into View [opendyslexic]" failed about 1 run in 10.
    The popover's ResizeObserver now watches the anchor as well as the box; 20 of 20 repeats pass.
- Phase 2a candidate (already noted under M5): virtual scrolling for long lists and the column view (GtkListView).

Domain G – GTK reference screenshots: dropped on 2026-11-23 with the GTK reference itself (decision 0045).
- Gap review before dropping it (2026-11-23): the 53 existing pairs matched apart from the dropdown label, which
  was regular weight while GTK draws it bold like every button label. Fixed: `dropdown.scss` keeps the button's
  bold weight; the 24 dropdown baselines are regenerated and unit, story, a11y and text-spacing checks pass.
- The capture had also stopped working: Broadway's client script threw during the demo's Boxed Lists scroll and
  froze every later scene.

Domain H – CI, browsers, i18n: dropped by the maintainer on 2026-11-23 (no longer needed; see the M6 spec).
- [x] Translation seeding, done after all (2026-11-24, CLAUDE.md §9). Terra has 324 English strings and only 11 of ours
  mean the same thing (`tools/i18n-terra-seeds.json`). The rest are libadwaita / GTK text, so the maintainer accepted
  seeding from their `po/` catalogues next (decision 0050, `tools/i18n-gnome-seeds.json`, `tools/i18n-po.mjs`): 126
  messages mapped, Terra first. Result: 128 of 166 translated in de, es (all three), fr (both), pt, pt-BR, sv (both),
  en-GB; 127 fi-FI; 124 nl / nl-BE; ar 35 (GTK only, libadwaita has no Arabic); en-CA 15; en-AU 11. Spot-checked
  German, French, Finnish and Arabic; GTK's Finnish `% %` typo is read as `%`. The 38 left are our own strings
  (density, OpenDyslexic, resize handles, carousel roles…), `initial`. Tool tests 12, i18n check with and without
  the reference tree.

M6 is complete (2026-11-24).

**Phase 1 is complete (2026-11-24).** M0–M6 are done; Phase 2a and 2b can start with their reviews.

## Phase 2a – Web framework parity, bug fixes and QoL
In progress. Plan: `docs/spec/phase-2a-parity-and-qol.md` (decision 0046). Designs: the Phase 2a mockups
(`2a-component-mockups/` under `AC_REFERENCE_DIR`); entry points and autocomplete on the dropdown: decision 0053.

Domain A – Skeleton loader (accepted)
- [x] `AdwSkeleton` (`skeleton`, decision 0058): `.skeleton` utility class (`.circle`, `.card`, `.button`), `adw-skeleton`
  with `lines` (1lh each, last shorter), `width`, `shape`, `delay` (300 ms, space kept). Region pattern (`aria-busy`, one
  announcement) documented in the stories. Column view / grid view `loading`: decision 0066.

Domain B – Framework parity review (accepted 2026-11-24, decision 0051) – done; recipes moved to Phase 3
- [x] Capability checklist from `reference/docs/` (Angular Material, Bootstrap, Yeti)
- [x] Classify (covered / composed / platform / gap / not wanted); propose gaps; maintainer review.
  Findings in `phase-2a-parity-and-qol.md`; rows in `widget-inventory.md` ("Phase 2a"); pulled-forward
  rows in `terra-mapping.md` now "Adwaita"
- [x] Calendar range mode and unavailable dates (`calendar`, decision 0063): `selection="range"` with `[(range)]` and
  `rangeStart`, `unavailable` day ranges (`AdwDateRange`, merged, binary search; reachable by arrows, not choosable),
  `months` side by side. Harness `getHeadings()`, `getSelectedDays()`, `getUnavailableDays()`.
- [x] `AdwBadge` + public `AdwIndicatorBin` (`badge`, decision 0054): five variants in standalone colours; the bin moved
  from `view-stack`, projects content, `max`, description linked to the first focusable child.
- [x] `AdwIconLink` (`icon-link`, decision 0055): `a[adw-icon-link]`, `icon`, `iconPosition`, `external`.
- [x] `AdwFormField`, `AdwFieldset`, `AdwValidationSummary` (`form-field`, decision 0061): label / hint / error around
  any control, wired with `for` / `aria-labelledby`, `aria-describedby`, `aria-required`, `aria-invalid`; errors after
  blur or submit; `counter`, `optional`, read-only and disabled looks, inline layout (container query); native
  fieldset with description and group error; summary after a failed submit, focused, linking to fields.
- [x] `AdwBreadcrumbs` (`breadcrumbs`, decision 0056): `nav[adw-breadcrumbs]`, `items` data, router links through the
  optional Router, folding into a "…" menu measured off-screen.
- [x] `AdwPaginator` (`paginator`, decision 0057): `[(page)]`, `[(pageSize)]`, `length`, `compact`, announced.
- [x] `AdwChip`, `AdwChipSet`, `AdwTagEntry` (`chip`, decision 0059): pill chips (static, removable with a 24 px
  "Remove …" button, toggle with a check mark), a chip set with one tab stop (toolbar / radio group / group), and a
  tag entry (Enter / comma, Backspace, duplicates refused, announced, CVA `string[]`).
- [x] Dropdown `autocomplete` mode (decision 0053): `adw-dropdown autocomplete` is a text field (APG Combobox, list
  autocomplete; focus stays, `aria-activedescendant`); typing filters and marks the match in bold, Enter picks,
  Escape closes then clears; `loading` ("Searching…"), "No results" row (`noMatchesText`), `searchChange`,
  `searchMatchMode="none"` for app-side filtering; on blur, text naming an option chooses it and other text fails
  validation (`adwUnmatched`, `NG_VALIDATORS`). Harness `type()`, `blur()`, `getStatusText()`, option `getMatchedText()`.
- ~~[ ] Combo row `autocomplete` mode: needs an entry inside the row (AdwEntryRow layout); not built yet.~~
- [x] `AdwMultiCombo` (`dropdown`, decision 0060): the autocomplete field with an `aria-multiselectable` list; Enter /
  click toggle and keep it open; chosen values as removable chips (Backspace, arrows into the chips); "+n" fold past
  two lines while unfocused; CVA `T[]`. Harness `AdwMultiComboHarness`, unit tests, stories.
- [x] `AdwDateEntry`, `AdwDateRangeEntry` (`date-entry`, decision 0065): locale-order text (any separator, ISO, Arabic
  digits) read on blur / Enter, calendar popover (button, Alt+Down; APG Date Picker Dialog); `min` / `max` / `unavailable`
  invalid with a message; range entry with two inputs, two-month range calendar, `adwDateRangeOrder` /
  `adwDateRangeIncomplete`. Harnesses, unit tests, stories.
- [x] `AdwTimeEntry` (`time-entry`, decision 0064): hour / minute / period spin-button segments (Intl order, digits,
  12 / 24 h), `step`, list of times, value in minutes; `min` / `max` / `unavailable` (`AdwTimeRange`, end exclusive,
  wrapping) invalid with a message. Form field: `data-ac-field-target`, errors' own `message`.
- [x] `AdwDateTimeEntry` (`date-entry`, decision 0065): date + time entries, value an instant; `timeZone` badge,
  `facilityTimeZone` warning and facility-time hint; `AdwDateTimeRange` unavailability split into calendar days and
  times. Harness, unit tests, story.
- [x] `AdwFileDropZone` (`file-drop`, decision 0062): hidden native file input behind a "Choose files…" button, drops
  through `AdwDropTarget`; CVA `File[]`, `accept` / `multiple` / `maxSize`, `rejected` with reasons, announced; border-only
  drag states (accent glow, rejected drag), compact row zone, disabled; upload list rows as a story recipe.
<!-- Plan (2026-11-27, Group 6): mockup `column-view`; gtkcolumnview.c, gtkcolumnviewcolumn.c (`visible`), CDK table
`sticky` / `stickyEnd`, CDK 22 table virtual scrolling (CdkTable inside cdk-virtual-scroll-viewport). Sticky: CDK only,
styles new (opaque pinned cells under the row state colour, edge line, forced colours). Hidden: `[(hiddenColumns)]` +
`visibleColumns()` in the row defs, first column stays; `adw-column-view-columns` menu (menu button + check items).
Virtual: `adwColumnViewScroll` on the viewport (fixed-size strategy, row height measured), `aria-rowcount` /
`aria-rowindex`, keys by data index (APG Treegrid keys unchanged). `loading` placeholder rows (skeleton) on the column
view and tiles on the grid view (decision 0058 left it here). Decision 0066. -->
- [x] Column view: sticky header and columns, hidden columns, virtual scrolling (`column-view`, decision 0066): CDK
  `sticky` / `stickyEnd` columns with opaque pinned cells and an edge line; `[(hiddenColumns)]` + `visibleColumns()`,
  `adw-column-view-columns` ("Columns" menu, first column locked); `cdk-virtual-scroll-viewport adwColumnViewScroll`
  (measured row height, `aria-rowcount` / `aria-rowindex`, Up / Down / Home / End / Page keys and Shift ranges over
  unrendered rows); `loading` / `loadingRows` placeholder rows (column view) and tiles (grid view), `aria-busy`.
  Harness `AdwColumnViewColumnsHarness`, `isLoading()`, `getPlaceholderRowCount()`, `getAriaRowCount()`,
  `getRowIndexes()`; stories Sticky And Hidden Columns, Virtual Scrolling (10 000 rows), Loading; grid view Loading.
- [x] Unfinished recipes (stepper / wizard, standalone tree, the other "Composed" findings, skeleton
  compositions, upload list) moved to Phase 3 (maintainer, 2026-11-27); listed in `phase-3-documentation.md`, Guides.

Domain C – Quality of life and bug fixes
- [x] C1 bug sweep (incl. a permanent console-error check over every story): fixes from the demo review below,
  the console-error check, the story a11y failures and the per-widget pass. The TODO / skip sweep found none in
  tracked code apart from the two Chromium wheel skips in `e2e/regressions`.
  - [x] Per-widget pass (2026-11-27), every story: visual in all modes (light, dark, high contrast, dense, RTL,
    OpenDyslexic, forced colours), axe in the same modes, WCAG 1.4.12 text spacing in both fonts, regressions in
    Chromium, WebKit and Firefox, plus two one-off sweeps of the built Storybook: 400 % zoom (320 × 256 CSS px,
    WCAG 1.4.10; 48 of 308 stories overflowed) and focus return (each popup trigger opened with Enter, closed
    with Escape: 92 returned focus, 5 reports checked by hand). Keyboard, pointer and touch behaviour stay
    covered by the unit tests and harnesses; no separate sweep. Found and fixed:
    - Flow box (homogeneous): measuring inside its ResizeObserver callback resized the box during the delivery
      ("ResizeObserver loop" error when OpenDyslexic loaded, which the console check failed); it now measures
      a frame later.
    - Toast: the overlay's auto grid column grew to a long toast, which passed the overlay's edge at 320 px;
      the column is the overlay's width, so the title ellipsizes.
    - Paginator: the page buttons wrap instead of running past a narrow edge.
    - Level bar (discrete): blocks keep libadwaita's 26 px as natural width but shrink in a narrower bar
      instead of overflowing the trough.
    - Breadcrumbs: the hidden measuring list widened the bar's overflow (text-spacing failures in
      OpenDyslexic and the narrow story); it sits in a 0 × 0 clipping box. A current location still cut
      once everything has folded gets its full name as a title.
    - Visual run: 2208 passed, 105 failed in 23 stories. All 105 fail the same way on a build of ddd1637
      (before C3), so none come from C3 or this pass: they are the baselines not regenerated after the QoL
      items (badge Failed / Urgent / Critical, density scale, scale end marks, centred calendar popover) and
      the RTL column-view reorder story. The earlier C3 notes said "baselines unchanged"; that misread
      the run. Regenerated at the maintainer's request (2026-11-27); the full visual run then passed
      (2264 of 2264).
    - Shortcuts dialog: Escape in the empty search field (where focus starts) did nothing, so the dialog
      never closed from the keyboard; as in `adw-shortcuts-dialog.c`, it clears a search, else closes the
      dialog. `AdwSearchEntry` emits `stopSearch` before clearing its text.
    - Not changed: at 320 px, 22 stories overflow because of widths they set themselves and 17 more lay
      examples out in a row or beside a label column; the colour chooser's 9-column palette and a header bar full of split buttons
      keep GTK's fixed layouts. Opening the preferences dialog from the keyboard focuses its Search button,
      whose tooltip takes the first Escape (WCAG 1.4.13), so closing takes two presses.
  - [x] Console-error check (`.storybook/console-check.ts`, preview `beforeEach` / `afterEach`): a story fails when
    its render or play logs `console.error`, an Angular `NG0…` warning, an uncaught error or an unhandled
    rejection; `parameters.consoleCheck.allow` takes expected patterns. Runs in `npm run test:stories` (308 stories).
    It found: entry and editable label stories passed a prop named `invalid`, which Storybook copied over
    `AdwEntry.invalid` (`ctx.invalid is not a function`; prop renamed); `adw-dialog` and `adw-alert-dialog`
    emitted `closed` / `open` / `response` after being destroyed (NG0953); the navigation view emitted a page's
    `hidden` / `shown` when a slide ended after the view was destroyed (a closing about or preferences dialog).
  - [x] `npm run test:stories`: 13 stories with an open popover failed axe `aria-hidden-focus` on the CDK
    focus-trap anchors. Autohide popovers drop CDK's FocusTrap and move Tab / Shift+Tab focus themselves,
    wrapping at the ends, so no anchors exist; WebKit on macOS (whose Tab skips buttons) now cycles too.
    Regressions pass in Chromium, WebKit and Firefox.
  - [x] Column view Sticky And Hidden Columns failed axe `scrollable-region-focusable`: a read-only table has no
    focusable rows, so its scroller is a labelled, focusable region; `adwScrolledWindow` documents the pattern and
    draws the focus ring on a scroller with `tabindex`.
  - [x] Popover: only keyboard focus leaving closes it (WebKit moved focus on a press, so the next click reopened
    it); autohide popovers trap Tab (f66397a)
  - [x] Column view drag: the CDK placeholder stands in for the dragged header or row, no rebuild mid-drag,
    neighbours slide aside; tab and column drag previews lose the 250 ms slide; a lone tab bar keeps its dragged
    tab (f66397a)
  - [x] Carousel: steps count from the target page, wheel gestures classed once per gesture, a settled scroll snaps
    to the nearest page (f66397a); one page per swipe, `allowLongSwipes` removed (decision 0048, e10625e)
  - [x] Spin row's last button circular; entries capped at 100 % width; alert dialog no wider than its content;
    homogeneous toggle groups on equal grid tracks (f66397a)
  - [x] OpenDyslexic line metrics: `normal` line 1.30 em instead of 1.82 em (decision 0047, f66397a)
  - [x] Hidden view stack pages kept their measured size: `__observeResize` gains `skipHidden`; clamp, flow box,
    wrap box, grid view and paned use it, so switching pages no longer flashes one-letter-per-line text (a84c41d)
- [ ] C2 leftovers from generated code
- [x] C3 fluid UX (motion against libadwaita, layout shift, performance):
  - [x] Scale track animates only its colour, not the fill gradient (f66397a)
  - [x] Toolbar view compiled to 82.9 kB and failed the 64 kB `anyComponentStyle` budget in the demo's production
    build; `%toolbar` included once under `:is()`: 47 kB (894a0fc)
  - [x] Motion audit against libadwaita's stylesheet and the C sources (`adw_timed_animation_new`, springs,
    GtkStack / GtkRevealer defaults). Stylesheet transitions all match. Fixed: view stack crossfade
    (`ADW_EASE`, was ease-out-quad), tab overview open (400 ms `ADW_EASE`, was 250 ms ease-out-quad), menu
    submenu slide (GtkStack's ease-out-cubic, was ease-out-quad), bottom sheet sheet / bar crossfade (linear,
    as GtkStack crossfades), preferences dialog pages ↔ search results and title ↔ search entry (GtkStack
    crossfade, 200 ms linear; was instant). Known differences, kept: the tab overview's open motion is a
    scale and fade, not libadwaita's thumbnail zoom; the bottom sheet's bar reveal uses the sheet's spring,
    not its own 250 ms `ADW_EASE` animation. Overlay enter / leave match upstream (popovers and menus have
    no motion in GTK 4; dialogs, sheets and toasts use their springs / timings). View Transitions API: not
    adopted; the navigation view's CSS slides already match `adw-navigation-view.c` and a snapshot transition
    would lose the live parallax dimming (decision 0032 stands).
  - [x] Bundle size per entry point: `npm run sizes` (`tools/entry-sizes.mjs`) bundles each entry as a
    production app would take it (minified, dev metadata dropped, Angular / CDK / date-fns external). Found
    27 stylesheets compiled into several components each (`list.scss` 16 times); now loaded once per app
    (decision 0071, accepted by the maintainer 2026-11-27). Sum over all entries 15.3 → 10.1 MB minified, 2.35 → 2.06 MB gzip;
    `preferences-dialog` 1 448 → 793 kB (gzip 190 → 146 kB), `list` 626 → 332 kB. No new visual differences (see the C1 per-widget pass).
  - [x] Touch targets: where the primary pointer is coarse the density level counts for half
    (decision 0069), so dense keeps finger-sized rows (boxed-list row 44 px instead of 38 px, table row
    32 px instead of 28 px). Checked with touch emulation; `styles/density.test.mjs`.
  - [x] States: every hover rule sits under `@media (hover: hover)` except menu items (where hover moves
    focus) and high-contrast / forced-colors outlines combined with focus; the list row and bottom-sheet
    handle forced-colors hover outlines were guarded too.
  - [x] Layout shift: dialogs block scrolling with CDK's block strategy, which keeps the page scrollbar,
    so opening one does not shift the page.
  - [x] First render (Storybook dev build, long tasks while a story loads): column view with 10 000 rows,
    calendar and grid view each stay at Storybook's own 53–67 ms start-up task; grid view Selection
    peaks at 113 ms including its play function.
  - [x] Component stylesheets under the demo's 16 kB `anyComponentStyle` warning (largest now 15.8 kB;
    `npm run sizes` reads every sheet of a component). The toolbar rules (header bar, action bar, search
    bar, toolbar view, `adw-toolbar`) are one shared sheet, `toolbars.scss`, scoped by `:where()` so the
    hosts keep their own specificity; the undershoot shade is one gradient with its high-contrast line
    and fade in `--ac-undershoot-line` / `--ac-undershoot-fade`; the scale's hover and high-contrast
    states change two private properties instead of repeating the trough gradient; the navigation view
    and the collapsed split view share their page-transition rules, and the sidebar handle's focus ring
    is emitted once; the boxed and boxed-separate expander headers share their row rules. No new
    visual differences (see the C1 per-widget pass); the demo's production build has no budget warnings.
  - [x] Long lists, production build (built Storybook, Chromium at 4× CPU slowdown): column view with
    10 000 rows and grid view with 1 000 items (both virtual) scroll at 16.5–16.7 ms median frames
    (p95 under 19 ms); each Arrow / Page key move renders in one frame. The only long task is Storybook's
    a11y addon loading axe. Fixed: key presses made before the target row or cell was rendered were
    lost (the next press still came from the old row: 16 of 20 fast presses landed, now all) in the
    column view and the grid view; the column view looked rows up by element by walking every row
    (O(n²) per key in a non-virtual table, now a map), and its roving tab stop scanned every row for
    each row while no row was focused (now only the first row does). Unit tests for the lost presses.
    Not measured: a long non-virtual table (no story has one; virtual scrolling is the documented
    path for long lists).
  - [x] `Reorder and resize columns` story: the play function moved the column with Right in RTL too
    (direction-aware now). The full visual run had passed it; run on its own, RTL failed.
- [ ] C4 consistency
- [x] Resizable split view sidebar (`navigation`): opt-in `resizable` and `[(sidebarWidth)]` (sp) on
  `adw-navigation-split-view` and `adw-overlay-split-view`; a separator over the sidebar's inner edge built
  like the paned divider (shared key helper), within the min / max widths, side by side only. Not in
  libadwaita: decision 0049 (accepted by the maintainer 2026-11-27). Unit tests, harness methods, stories; the demo
  shell uses it. A feature outside the three domains; no Phase 2a inventory section exists yet.
- [x] Brand stylesheet (`styles/_brand.scss`, decision 0052): `$brand-colors` → `.brand-<name>-bg`,
  `--ac-brand-<name>-bg-color` / `-fg-light` / `-fg-dark`, each moved the least (ΔE_OK) to reach AA,
  darkened on a tie, with `.brand-<name>-bg` / `-fg-light` / `-fg-dark` classes; brand colours are accent
  presets; `$brand-contextual` (success, warning, error / danger, destructive) replaces libadwaita's
  semantic colours; `$brand-font-family` / `$brand-font-faces`
  replace Adwaita Sans (OpenDyslexic and Adwaita Mono fixed); `documentFontName` on the appearance
  settings. Tests in `styles/brand.test.mjs`; Foundations/Colors "Brand" story. Requested by the
  maintainer before continuing Phase 2a; outside the three domains.
- [x] Findings accepted by the maintainer

Domain D – Items carried from Phase 1 (accepted 2026-11-24)
- [x] D1 a11y and text-spacing suites in WebKit and Firefox (local, no screenshots). Projects `a11y-webkit`,
  `a11y-firefox`, `text-spacing-webkit`, `text-spacing-firefox` (`playwright.config.ts`, Desktop Safari / Firefox).
  First run (2026-11-26, all eight modes, 4 820 tests): 71 failures, fixed in 1fea46e (badge success text, time
  entry 24px segments, `--ac-field-dim-opacity`, brand story scheme surfaces) and here. Engine exceptions:
  `color-contrast` off under Firefox / WebKit forced colours (their default system palettes are below AA);
  an uncut `adw-fading-label` is not "clipped" when its text fits (Firefox counts the label's untranslated box in
  `scrollWidth`). a11y runs in WebKit / Firefox in light, dark, hc-dark and dense only, text spacing in both
  fonts (decision 0073, maintainer, 2026-11-27): 3 696 tests, all passed (2026-11-27).
<!-- Plan (2026-11-27, Group 6): mockup `column-view`; gtkcolumnview.c, gtkcolumnviewcolumn.c (`visible`), CDK table
`sticky` / `stickyEnd`, CDK 22 table virtual scrolling (CdkTable inside cdk-virtual-scroll-viewport). Sticky: CDK only,
styles new (opaque pinned cells under the row state colour, edge line, forced colours). Hidden: `[(hiddenColumns)]` +
`visibleColumns()` in the row defs, first column stays; `adw-column-view-columns` menu (menu button + check items).
Virtual: `adwColumnViewScroll` on the viewport (fixed-size strategy, row height measured), `aria-rowcount` /
`aria-rowindex`, keys by data index (APG Treegrid keys unchanged). `loading` placeholder rows (skeleton) on the column
view and tiles on the grid view (decision 0058 left it here). Decision 0066. -->
- [x] Column view: sticky header and columns, hidden columns, virtual scrolling (`column-view`, decision 0066): CDK
  `sticky` / `stickyEnd` columns with opaque pinned cells and an edge line; `[(hiddenColumns)]` + `visibleColumns()`,
  `adw-column-view-columns` ("Columns" menu, first column locked); `cdk-virtual-scroll-viewport adwColumnViewScroll`
  (measured row height, `aria-rowcount` / `aria-rowindex`, Up / Down / Home / End / Page keys and Shift ranges over
  unrendered rows); `loading` / `loadingRows` placeholder rows (column view) and tiles (grid view), `aria-busy`.
  Harness `AdwColumnViewColumnsHarness`, `isLoading()`, `getPlaceholderRowCount()`, `getAriaRowCount()`,
  `getRowIndexes()`; stories Sticky And Hidden Columns, Virtual Scrolling (10 000 rows), Loading; grid view Loading.
- [x] Unfinished recipes (stepper / wizard, standalone tree, the other "Composed" findings, skeleton
  compositions, upload list) moved to Phase 3 (maintainer, 2026-11-27); listed in `phase-3-documentation.md`, Guides.

Domain C – Quality of life and bug fixes
- [x] C1 bug sweep (incl. a permanent console-error check over every story): fixes from the demo review below,
  the console-error check, the story a11y failures and the per-widget pass. The TODO / skip sweep found none in
  tracked code apart from the two Chromium wheel skips in `e2e/regressions`.
  - [x] Per-widget pass (2026-11-27), every story: visual in all modes (light, dark, high contrast, dense, RTL,
    OpenDyslexic, forced colours), axe in the same modes, WCAG 1.4.12 text spacing in both fonts, regressions in
    Chromium, WebKit and Firefox, plus two one-off sweeps of the built Storybook: 400 % zoom (320 × 256 CSS px,
    WCAG 1.4.10; 48 of 308 stories overflowed) and focus return (each popup trigger opened with Enter, closed
    with Escape: 92 returned focus, 5 reports checked by hand). Keyboard, pointer and touch behaviour stay
    covered by the unit tests and harnesses; no separate sweep. Found and fixed:
    - Flow box (homogeneous): measuring inside its ResizeObserver callback resized the box during the delivery
      ("ResizeObserver loop" error when OpenDyslexic loaded, which the console check failed); it now measures
      a frame later.
    - Toast: the overlay's auto grid column grew to a long toast, which passed the overlay's edge at 320 px;
      the column is the overlay's width, so the title ellipsizes.
    - Paginator: the page buttons wrap instead of running past a narrow edge.
    - Level bar (discrete): blocks keep libadwaita's 26 px as natural width but shrink in a narrower bar
      instead of overflowing the trough.
    - Breadcrumbs: the hidden measuring list widened the bar's overflow (text-spacing failures in
      OpenDyslexic and the narrow story); it sits in a 0 × 0 clipping box. A current location still cut
      once everything has folded gets its full name as a title.
    - Visual run: 2208 passed, 105 failed in 23 stories. All 105 fail the same way on a build of ddd1637
      (before C3), so none come from C3 or this pass: they are the baselines not regenerated after the QoL
      items (badge Failed / Urgent / Critical, density scale, scale end marks, centred calendar popover) and
      the RTL column-view reorder story. The earlier C3 notes said "baselines unchanged"; that misread
      the run. Regenerated at the maintainer's request (2026-11-27); the full visual run then passed
      (2264 of 2264).
    - Shortcuts dialog: Escape in the empty search field (where focus starts) did nothing, so the dialog
      never closed from the keyboard; as in `adw-shortcuts-dialog.c`, it clears a search, else closes the
      dialog. `AdwSearchEntry` emits `stopSearch` before clearing its text.
    - Not changed: at 320 px, 22 stories overflow because of widths they set themselves and 17 more lay
      examples out in a row or beside a label column; the colour chooser's 9-column palette and a header bar full of split buttons
      keep GTK's fixed layouts. Opening the preferences dialog from the keyboard focuses its Search button,
      whose tooltip takes the first Escape (WCAG 1.4.13), so closing takes two presses.
  - [x] Console-error check (`.storybook/console-check.ts`, preview `beforeEach` / `afterEach`): a story fails when
    its render or play logs `console.error`, an Angular `NG0…` warning, an uncaught error or an unhandled
    rejection; `parameters.consoleCheck.allow` takes expected patterns. Runs in `npm run test:stories` (308 stories).
    It found: entry and editable label stories passed a prop named `invalid`, which Storybook copied over
    `AdwEntry.invalid` (`ctx.invalid is not a function`; prop renamed); `adw-dialog` and `adw-alert-dialog`
    emitted `closed` / `open` / `response` after being destroyed (NG0953); the navigation view emitted a page's
    `hidden` / `shown` when a slide ended after the view was destroyed (a closing about or preferences dialog).
  - [x] `npm run test:stories`: 13 stories with an open popover failed axe `aria-hidden-focus` on the CDK
    focus-trap anchors. Autohide popovers drop CDK's FocusTrap and move Tab / Shift+Tab focus themselves,
    wrapping at the ends, so no anchors exist; WebKit on macOS (whose Tab skips buttons) now cycles too.
    Regressions pass in Chromium, WebKit and Firefox.
  - [x] Column view Sticky And Hidden Columns failed axe `scrollable-region-focusable`: a read-only table has no
    focusable rows, so its scroller is a labelled, focusable region; `adwScrolledWindow` documents the pattern and
    draws the focus ring on a scroller with `tabindex`.
  - [x] Popover: only keyboard focus leaving closes it (WebKit moved focus on a press, so the next click reopened
    it); autohide popovers trap Tab (f66397a)
  - [x] Column view drag: the CDK placeholder stands in for the dragged header or row, no rebuild mid-drag,
    neighbours slide aside; tab and column drag previews lose the 250 ms slide; a lone tab bar keeps its dragged
    tab (f66397a)
  - [x] Carousel: steps count from the target page, wheel gestures classed once per gesture, a settled scroll snaps
    to the nearest page (f66397a); one page per swipe, `allowLongSwipes` removed (decision 0048, e10625e)
  - [x] Spin row's last button circular; entries capped at 100 % width; alert dialog no wider than its content;
    homogeneous toggle groups on equal grid tracks (f66397a)
  - [x] OpenDyslexic line metrics: `normal` line 1.30 em instead of 1.82 em (decision 0047, f66397a)
  - [x] Hidden view stack pages kept their measured size: `__observeResize` gains `skipHidden`; clamp, flow box,
    wrap box, grid view and paned use it, so switching pages no longer flashes one-letter-per-line text (a84c41d)
- [ ] C2 leftovers from generated code
- [x] C3 fluid UX (motion against libadwaita, layout shift, performance):
  - [x] Scale track animates only its colour, not the fill gradient (f66397a)
  - [x] Toolbar view compiled to 82.9 kB and failed the 64 kB `anyComponentStyle` budget in the demo's production
    build; `%toolbar` included once under `:is()`: 47 kB (894a0fc)
  - [x] Motion audit against libadwaita's stylesheet and the C sources (`adw_timed_animation_new`, springs,
    GtkStack / GtkRevealer defaults). Stylesheet transitions all match. Fixed: view stack crossfade
    (`ADW_EASE`, was ease-out-quad), tab overview open (400 ms `ADW_EASE`, was 250 ms ease-out-quad), menu
    submenu slide (GtkStack's ease-out-cubic, was ease-out-quad), bottom sheet sheet / bar crossfade (linear,
    as GtkStack crossfades), preferences dialog pages ↔ search results and title ↔ search entry (GtkStack
    crossfade, 200 ms linear; was instant). Known differences, kept: the tab overview's open motion is a
    scale and fade, not libadwaita's thumbnail zoom; the bottom sheet's bar reveal uses the sheet's spring,
    not its own 250 ms `ADW_EASE` animation. Overlay enter / leave match upstream (popovers and menus have
    no motion in GTK 4; dialogs, sheets and toasts use their springs / timings). View Transitions API: not
    adopted; the navigation view's CSS slides already match `adw-navigation-view.c` and a snapshot transition
    would lose the live parallax dimming (decision 0032 stands).
  - [x] Bundle size per entry point: `npm run sizes` (`tools/entry-sizes.mjs`) bundles each entry as a
    production app would take it (minified, dev metadata dropped, Angular / CDK / date-fns external). Found
    27 stylesheets compiled into several components each (`list.scss` 16 times); now loaded once per app
    (decision 0071, accepted by the maintainer 2026-11-27). Sum over all entries 15.3 → 10.1 MB minified, 2.35 → 2.06 MB gzip;
    `preferences-dialog` 1 448 → 793 kB (gzip 190 → 146 kB), `list` 626 → 332 kB. No new visual differences (see the C1 per-widget pass).
  - [x] Touch targets: where the primary pointer is coarse the density level counts for half
    (decision 0069), so dense keeps finger-sized rows (boxed-list row 44 px instead of 38 px, table row
    32 px instead of 28 px). Checked with touch emulation; `styles/density.test.mjs`.
  - [x] States: every hover rule sits under `@media (hover: hover)` except menu items (where hover moves
    focus) and high-contrast / forced-colors outlines combined with focus; the list row and bottom-sheet
    handle forced-colors hover outlines were guarded too.
  - [x] Layout shift: dialogs block scrolling with CDK's block strategy, which keeps the page scrollbar,
    so opening one does not shift the page.
  - [x] First render (Storybook dev build, long tasks while a story loads): column view with 10 000 rows,
    calendar and grid view each stay at Storybook's own 53–67 ms start-up task; grid view Selection
    peaks at 113 ms including its play function.
  - [x] Component stylesheets under the demo's 16 kB `anyComponentStyle` warning (largest now 15.8 kB;
    `npm run sizes` reads every sheet of a component). The toolbar rules (header bar, action bar, search
    bar, toolbar view, `adw-toolbar`) are one shared sheet, `toolbars.scss`, scoped by `:where()` so the
    hosts keep their own specificity; the undershoot shade is one gradient with its high-contrast line
    and fade in `--ac-undershoot-line` / `--ac-undershoot-fade`; the scale's hover and high-contrast
    states change two private properties instead of repeating the trough gradient; the navigation view
    and the collapsed split view share their page-transition rules, and the sidebar handle's focus ring
    is emitted once; the boxed and boxed-separate expander headers share their row rules. No new
    visual differences (see the C1 per-widget pass); the demo's production build has no budget warnings.
  - [x] Long lists, production build (built Storybook, Chromium at 4× CPU slowdown): column view with
    10 000 rows and grid view with 1 000 items (both virtual) scroll at 16.5–16.7 ms median frames
    (p95 under 19 ms); each Arrow / Page key move renders in one frame. The only long task is Storybook's
    a11y addon loading axe. Fixed: key presses made before the target row or cell was rendered were
    lost (the next press still came from the old row: 16 of 20 fast presses landed, now all) in the
    column view and the grid view; the column view looked rows up by element by walking every row
    (O(n²) per key in a non-virtual table, now a map), and its roving tab stop scanned every row for
    each row while no row was focused (now only the first row does). Unit tests for the lost presses.
    Not measured: a long non-virtual table (no story has one; virtual scrolling is the documented
    path for long lists).
  - [x] `Reorder and resize columns` story: the play function moved the column with Right in RTL too
    (direction-aware now). The full visual run had passed it; run on its own, RTL failed.
- [ ] C4 consistency
- [x] Resizable split view sidebar (`navigation`): opt-in `resizable` and `[(sidebarWidth)]` (sp) on
  `adw-navigation-split-view` and `adw-overlay-split-view`; a separator over the sidebar's inner edge built
  like the paned divider (shared key helper), within the min / max widths, side by side only. Not in
  libadwaita: decision 0049 (accepted by the maintainer 2026-11-27). Unit tests, harness methods, stories; the demo
  shell uses it. A feature outside the three domains; no Phase 2a inventory section exists yet.
- [x] Brand stylesheet (`styles/_brand.scss`, decision 0052): `$brand-colors` → `.brand-<name>-bg`,
  `--ac-brand-<name>-bg-color` / `-fg-light` / `-fg-dark`, each moved the least (ΔE_OK) to reach AA,
  darkened on a tie, with `.brand-<name>-bg` / `-fg-light` / `-fg-dark` classes; brand colours are accent
  presets; `$brand-contextual` (success, warning, error / danger, destructive) replaces libadwaita's
  semantic colours; `$brand-font-family` / `$brand-font-faces`
  replace Adwaita Sans (OpenDyslexic and Adwaita Mono fixed); `documentFontName` on the appearance
  settings. Tests in `styles/brand.test.mjs`; Foundations/Colors "Brand" story. Requested by the
  maintainer before continuing Phase 2a; outside the three domains.
- [x] Findings accepted by the maintainer

Domain D – Items carried from Phase 1 (accepted 2026-11-24)
- [ ] D1 a11y and text-spacing suites in WebKit and Firefox (local, no screenshots). Projects `a11y-webkit`,
  `a11y-firefox`, `text-spacing-webkit`, `text-spacing-firefox` added (`playwright.config.ts`, Desktop Safari /
  Firefox). First full run (2026-11-26, 4 820 tests against the Group 2 Storybook): 4 749 passed, 71 failed. Open:
  - Firefox `forced-colors` (53): Firefox's emulated palette pairs `HighlightText` #fff with `Highlight` #3399ff
    (2.94:1) and draws disabled text `GrayText` #c0c0c0 on white; every selected or disabled item fails
    `color-contrast`. The colours are the browser's system colours, not ours: likely an engine exception
    (skip `color-contrast` for Firefox forced-colors), to be confirmed by the maintainer.
  - WebKit `forced-colors` (2): `lists-boxed-list--boxed-list` and `--combo-rows`; cause not checked yet.
  - `foundations-colors--brand` in every mode on both engines (16): the `-fg-dark` swatches show on the light
    background. To investigate (the story, or the brand colour rules in these engines).
  - Firefox text spacing (2): `adw-fading-label` (align story) reported as clipped horizontally.
<!-- Plan (2026-11-27, Group 6): mockup `about-dialog`; adw-about-dialog.c / .ui, _misc.scss `dialog.about`. Component,
not recipe: AdwDialog + toast overlay + navigation view (main, credits, legal, acknowledgements), each a toolbar view
with a header bar and a preferences page; rows are action / link rows. Escape pops (navigation view) then closes;
focus returns to the row (navigation view focus memory). Library credits as data from NOTICE, checked by a tools
test. Decision 0067. -->
- [x] D2 About / legal dialog (`dialog`, decision 0067): `AdwAboutDialog` component (icon, name, developer, version
  button that copies with a toast, website / links / support / issue link rows; Credits, Legal, Acknowledgements
  pages with back, Escape back then close, focus back on the row); `ADW_LIBRARY_CREDITS` added to every page, kept in
  step with NOTICE by `tools/notice.test.mjs`. Release notes, details, troubleshooting, other apps not ported.
  Harness `AdwAboutDialogHarness`, unit tests, stories (Dialogs/About Dialog).
- [x] D3 Progress bar `pulse()` stepping (`progress-bar`): `pulse()` and `pulseStep` (default 0.1). Plan: port
  gtk_progress_bar_pulse / tick_cb; the first call enters stepped activity mode at the start (end when
  `inverted`), each call moves the block one step along the free track and turns at either end; the block
  glides linearly over the time between the last two calls (none after a pause over 3 s), steps without
  easing under reduced motion; setting `fraction` leaves the mode (act_mode_leave). `aria-busy`, no value.
  Unit tests, story "Pulse" (mockup `progress-bar-pulse`).
- [x] D4 Menu button `active` as a two-way model (`menu`): `active = model(false)` follows the popup however
  it opens or closes and opens / closes it from code (gtk_menu_button_set_active), focus into the menu and back
  to the button as for a click; a disabled button stays closed and reports `false`. Unit tests, story
  "Active Model" (mockup `menu-button-active`).

QoL pass (maintainer list, 2026-11-27)
- [x] View switcher (`view-stack`): its button styles were lost when the indicator bin moved to `badge`
  (403bbd0); restored (flat buttons, 6px icon/label gap, narrow layout in the bottom bar).
- [x] Demo "In basket" button used a bare icon plus text (styled as an icon-only button); now `adw-button-content`.
- [x] `beaker-symbolic` is drawn at 82 % with a 0.94 px stroke (`data-optical-inset="crowded"`), lighter and
  smaller than its neighbours; 20 other specialty icons share the inset. The SVGs come from outside the repo:
  needs a redraw there (Phase 2b), with geometry simplified for 2 px outlines. Interim (decision 0072,
  maintainer's choice after comparing four variants): the icon font build drops the centred inset scale, so
  the 21 icons fill the same box as their neighbours at the authored 1.15 px stroke; heavier strokes clogged
  the detailed glyphs at 16 px.
  Resolved: the maintainer reviewed the full-size icons in context (header bar, sidebar, boxed list, beside
  icons without an inset, light and dark) and accepted them as they are (2026-11-27); no redraw needed.
  Demo, stories and the view stack docs use `beaker-symbolic` for Results again (was `results-multiple-symbolic`).
- [x] Fieldset (`form-field`): the legend is no longer floated; title/description spacing is its own 6px margin
  (libadwaita `box.labels`), the same in WebKit and Chromium (overlapped where the float was not honoured).
- [x] Date entries: the calendar popover is centred on the field (was start-aligned), still pushed into the viewport.
- [x] Multi combo: choosing an option clears the typed text and shows the whole list again; `AdwOption.iconName`
  shows a leading icon in the list and on the chip (pools vs people). Chip harness `getIconName()`.
- [x] Carousel: a mouse drag turned snapping back on before scrolling, so the browser snapped to the nearer page
  (usually the one the drag left) and then animated across it: drags felt like they were pulled back.
  Snapping now returns after the scroll starts. Touchpad swipes were not reproducible here; recheck on a trackpad.
- [x] Toast and banner `variant` (success, warning, error, urgent, critical) and `.urgent` / `.critical`
  colours (decision 0068). Demo: Feedback page.
  Badges take `urgent` and `critical` too; the OSD surfaces restate the urgency colours.
- [x] One `variant` (`StatusVariant`) on chips, entries and every field, level bars and progress bars
  (decision 0068); validation still shows `error`. Destructive buttons stay red. Demo: Forms and Feedback pages.
  Visual baselines for the new Status stories generated 2026-11-27 (C1 per-widget pass).
- [x] Unavailable-day / time overrides: `allowOverride` on the date, date-range, time and date-time entries
  (decision 0070): an error first, confirmed with the form field's Override link (then yellow, with Undo);
  `override()` / `(overrideChange)` for endpoints. Demo: Forms page. Override story baselines in place (C1 per-widget pass, 2026-11-27).
- [x] Density scale: regular 0 – compact 50 – dense 100 (old compact), CSS interpolation, OpenDyslexic counts
  half the level, settings scale (decision 0069). Scale end-mark labels stay inside the scale.
  Visual baselines for `dense` (was `compact`) regenerated 2026-11-27 (C1 per-widget pass).

## Phase 2b – Icon refinement
Closed 2026-11-23: no changes needed. Findings: `docs/spec/phase-2b-icon-refinement.md`.
- [x] Review against `icon-library-master/`: the app draws nothing itself (GTK does); our font
  metrics are pixel-aligned; recolouring covers GTK's roles; icons render well in every target
  browser (maintainer). Side-by-side QA page not built (nothing to chase).
- [x] Findings accepted by the maintainer

## Phase 3 – Documentation
Not started (waits for 2a and 2b). Plan: `docs/spec/phase-3-documentation.md` (draft).
Carries the recipes moved from Phase 2a domain B (listed in the plan's Guides section).

## Phase 4 – Clinical UI
Not started (waits for Phase 3). Formerly Phase 2. Plan: `docs/spec/phase-4-clinical-ui.md` (draft);
starting draft of the mapping: `docs/spec/terra-mapping.md`.

## Phase 5 – Graphing and charts
Not started (waits for Phase 4). Plan: `docs/spec/phase-5-charts.md` (draft).
