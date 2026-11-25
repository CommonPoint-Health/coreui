# Phase 2a – Web framework parity, bug fixes and QoL

Scoped by the maintainer on 2026-11-23 (decision 0046). Starts when Phase 1 (M6) is done.
Status: **draft**. Domains B and C start with a review; nothing in them is built until the
maintainer accepts the findings. Domains A and D are already accepted.

## Goal

Phase 1 ported libadwaita faithfully. Phase 2a makes the result a complete, modern web framework:
nothing an app team would reasonably expect is missing, the bugs left from the port are gone, and
it feels as fluid and finished as GNOME, Apple's platforms or Material Design.

Rules for every domain: CLAUDE.md conventions and the §11 definition of done. Before writing code
for a widget, add its inventory row (new section "Phase 2a" in `widget-inventory.md`) and a plan
comment in `status.md`.

---

## Domain A: Skeleton loader (accepted)

`AdwSkeleton`, entry point `skeleton`. libadwaita has no skeleton, so there is no upstream source;
record the design in a decision.

- **Shapes:** text lines (count, last line shorter), circle (avatar), rectangle (media, card).
  Sizes follow the typography scale and density, so a skeleton has the same height as the
  content it stands in for and nothing shifts when the content arrives.
- **Look:** built only from existing design values (for example a `--card-bg-color` /
  `--dim-opacity` mix); no literal colours. Correct in light, dark, high contrast and
  forced-colors (`CanvasText` outline or `GrayText` fill).
- **Motion:** a CSS-only shimmer or pulse. Static under `prefers-reduced-motion`.
- **Accessibility:** the skeleton is hidden from assistive technology; the region that is
  loading carries `aria-busy="true"` and announces once ("Loading…", `$localize`). Document the
  pattern rather than hiding it inside the component.
- **Composition:** recipes for skeleton rows in `adw-list-box`, a skeleton card, and placeholder
  rows in the column view. Check whether the column view and grid view should accept a
  `loading` state directly.
- **Platform first:** a plain element with a class should be enough for most uses; a component
  only where it adds real behaviour (line count, delayed show to avoid flashing on fast loads).

---

## Domain B: Framework parity review

**Question:** does the toolkit have what you would expect from a web UI framework?

1. **Build the checklist.** List every component, utility and pattern offered by the sample
   frameworks in `reference/docs/` (Angular Material + CDK, Bootstrap, Yeti). Merge duplicates
   into one capability list.
2. **Classify each capability:**

   | Class | Meaning | Outcome |
   |---|---|---|
   | Covered | an Adwaita Clinical component does it | nothing; note the mapping for Phase 3 |
   | Composed | covered by combining existing components or a pattern | a recipe in Phase 3; no new component |
   | Platform | HTML, CSS or Angular already does it well | a short guide in Phase 3; no component |
   | Gap | needs a new component, directive or service | proposed for this phase |
   | Not wanted | does not fit the toolkit or GNOME's HIG | listed with the reason |

3. **For each gap, propose how to add it in the established style:**
   - Look for a GNOME answer first: a libadwaita or GTK widget, a pattern used across GNOME
     core apps (for example Nautilus's path bar for breadcrumbs), or the GNOME HIG. Cite it in
     the inventory row's source column. If there is none, say so and record the design in a
     decision.
   - Use only existing design values, mixins and widgets; no new colours or radii unless a
     decision adds them under an `--ac-` name.
   - Follow the Platform-First Order and the Angular API style of the existing widgets
     (signal inputs, outputs, CVA, harness).

Candidates to check in the first review (not commitments): breadcrumbs, pagination, stepper
(CDK stepper is already reserved), tree view (CDK tree reserved), virtual scrolling for long
lists and the column view (deferred in M6), chips / tag input, autocomplete entry, date range
picker, file drop zone / upload, form field wrapper (label, help text, error) and validation
summary, timeline, sticky and hidden columns in the column view, empty and error states beyond
the status page.

---

## Domain C: Quality of life and bug fixes

**Question:** what makes the framework feel modern and high quality, and what bugs are left
from the port? Review first; each finding gets a severity and an owner widget.

**C1 – Bug sweep**
- Open and unticked items in `status.md`; `TODO`, `FIXME` and skipped tests in the code.
- Run every story in Playwright and fail on console errors and Angular runtime warnings
  (`NG0…`). Add this as a permanent check.
- Interaction checks on every widget: keyboard, pointer, touch, focus return after overlays,
  RTL, compact density, OpenDyslexic, zoom to 400 % and text spacing.

**C2 – Leftovers from generated code**
- Dead code, unused exports and helpers that duplicate each other or the CDK.
- Inconsistent public API across widgets: input and output names, `model()` vs input + output,
  defaults, how `disabled` and `readonly` behave.
- Over-defensive code, comments that narrate instead of explain, tests that assert
  implementation details instead of behaviour.

**C3 – Fluid UX**
Bar to meet: input feedback within 100 ms, no layout shift when content loads or overlays open,
smooth frames during gestures, and motion that matches libadwaita.
- Check every transition's duration and easing against libadwaita (`adw-timed-animation`,
  `adw-spring-animation`, the stylesheet's transitions). Enter and leave motion should be
  consistent across overlays.
- Where it fits, use the View Transitions API (for example navigation view pages) on top of
  the existing CSS-first motion (decision 0032).
- Hover, active, focus-visible and pressed states present and consistent; touch targets for
  `pointer: coarse`; swipe gestures where GNOME has them.
- Performance: bundle size per entry point, change detection on long lists, first render of
  heavy widgets (column view, calendar).

**C4 – Consistency**
Spacing, density, typography and icon sizes across widgets; the same pattern solved the same
way everywhere.

---

## Domain D: Items carried from Phase 1 (accepted)

Added by the maintainer on 2026-11-24, from the review of what Phase 1 skipped.

**D1 – Accessibility and text spacing in Firefox and Safari**
Today only the regression suite runs in all three engines. The visual, a11y and text-spacing
suites run in Chromium only. Clinical staff use iPads and Macs, where WebKit draws focus rings,
scrollbars and `color-mix()` edge cases differently.
- Add WebKit and Firefox projects for `e2e/a11y` and `e2e/text-spacing`, in all eight modes.
- No committed screenshots for these engines; the visual suite stays Chromium only.
- They stay local like the other Playwright suites; CI is unchanged.
- Fix what they find, or record engine-specific exceptions with the reason.

**D2 – About / legal dialog**
`dialog.about` was excluded in Phase 1. Now that the icons are CC BY-SA 3.0 and need credit
(decision 0006), and the translations come partly from GNOME (decision 0050), apps need one
place to show credits and licences.
- Source: libadwaita's `adw-about-dialog.c` / `.ui` and `_misc.scss` `dialog.about`. Keep its
  sections (app details, credits, legal, acknowledgements) and drop what does not fit the web
  (debug info, troubleshooting, release notes unless an app asks).
- Decide in the plan between a component (`AdwAboutDialog` on `AdwDialog` with navigation
  pages) and a Phase 3 recipe built from the dialog, preferences page and action rows.
- The library's own legal text (LGPL-3.0-or-later, CC BY-SA 3.0 icons, Terra, fonts, GNOME
  translations) is available as data, so every app shows the same credits without copying
  NOTICE. Remove the `dialog.about` row from the inventory's Excluded list.

**D3 – Progress bar `pulse()` stepping**
GtkProgressBar's `pulse()` moves the activity block one `pulse-step` each call, so an app can
show that work is happening when it has no percentage. Our indeterminate mode only animates on
its own.
- Add a `pulse()` method (and `pulseStep` input) that steps the block, beside the existing
  self-running indeterminate mode; source `gtkprogressbar.c`.
- Under reduced motion the block steps without easing. Keep `aria-busy`, no value.

**D4 – Menu button `active` as a two-way model**
Phase 1 skipped it as rarely needed. Make `active` a `model()` on `adw-menu-button`, so an app
can open or close the popover from code and bind it with `[(active)]`, as GtkMenuButton's
`active` property allows. Keep focus return and the existing keyboard behaviour.

## Findings

Not reviewed yet.
