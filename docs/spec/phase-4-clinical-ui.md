# Phase 4 – Clinical UI

Scoped by the maintainer on 2026-11-23 (decision 0046). This is the former Phase 2 ("Terra for
Angular"). Starts when Phase 3 is done. Status: **draft**, review first.

## Goal

Give CommonPoint apps the clinical, form and data components they need, using as little new
code as possible. Terra supplies API shape, behaviour, accessibility and translation strings;
it never supplies styles (CLAUDE.md §1, §12). Clinical components live under the
`commonpoint-health-coreui/clinical/…` entry points with the `cpui-` prefix.

## Starting point

`terra-mapping.md` was drafted on 2026-11-14, before Phase 1 was finished. Re-review every row
against the library as it stands after Phases 2a and 3, then answer three questions in order.

### 1. Which Terra components can CommonPoint Health CoreUI replace completely?

Disposition **Adwaita**: an existing widget (or a recipe from Phase 3) covers what the Terra
package is for. Nothing is ported; the mapping row points to the widget and the docs page.

### 2. Which Adwaita widgets can be adapted into clinical widgets?

When an Adwaita widget covers most of a Terra component but lacks behaviour clinical apps need,
there are two ways to add it. Choose **case by case**, and record the choice and the reason in
the mapping row:

- **Fold in:** add the behaviour to the Adwaita widget itself (for example searchable and
  multi-select modes on the dropdown). Fits behaviour that would make sense in any app and does
  not change the widget's look or meaning.
- **Adapt:** a new, separate clinical widget that wraps or composes the Adwaita widget (for
  example a result row with interpretation flags built on an action row). Fits behaviour that
  carries clinical concepts or would change what the Adwaita widget is.

Adapting is a last resort: try a recipe or composition in the app first.

### 3. Which domains does Adwaita not address?

Disposition **Port**: a new component built only from Phase 1/2a widgets, design values and
mixins. First-pass candidates from the current mapping: clinical data display (result,
label-value, item display and item view, detail view, demographics banner), the data grid,
clinical date and time entry (onset picker, time input), alerts with Terra's clinical status
types, and filter pills. Check each against the 2a additions before porting.

The other dispositions in `terra-mapping.md` (Pattern, Drop, Later) stay as they are. The
existing "fold in" notes in the mapping are first-pass guesses; each is confirmed or changed to
Adapt during the review.

### Carried over from Phase 1

- **Date picker: disabling single days.** Terra's date picker has `excludeDates`, `includeDates`
  and `filterDate`; `CpuiCalendar` only limits a range (`min` / `max`) and marks days
  (`markedDays`). Decide whether per-day disabling is folded into `CpuiCalendar` (e.g. a
  `disabledDays` list or function, like `markedDays`). Phase 1's "calendar day details" item
  was closed: GTK 4 has no day details to port (`status.md`, M3 deferred items).
- **Dialog-style date picker.** Whether a date picker built from CpuiDialog + CpuiCalendar is
  needed beside the planned popover one (`terra-mapping.md`, terra-date-picker), or is a recipe.

## Rules

- CLAUDE.md conventions, §11 definition of done, and the Phase 3 docs page from the first commit.
- Terra's themes (`orion-fusion`, `clinical-lowlight`) are dropped: not ported, not reviewed
  (CLAUDE.md §14). Adwaita's light, dark and high contrast are the only themes.
- Charts (carbon-graphs) are Phase 5.

## Findings

Not reviewed yet. The updated dispositions go into `terra-mapping.md`.
