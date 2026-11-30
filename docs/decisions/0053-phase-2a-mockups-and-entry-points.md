# 0053 – Phase 2a mockups, entry points and autocomplete on the combo box

Date: 2026-11-26 · Status: accepted (maintainer)

## Context

The maintainer supplied design mockups for every Phase 2a widget (Domains A, B and D), one
page per component in light and dark, kept with the reference sources under
`CPUI_REFERENCE_DIR` (`2a-component-mockups/`). They name some entry points differently from
the inventory's proposals in `widget-inventory.md`, and they show autocomplete as a
directive on `cpui-entry` (decision 0051).

## Decision

- The mockups are the accepted design for each Phase 2a widget: layout, states, keyboard,
  ARIA and strings. Their stylesheet is not copied: each widget is built from the existing
  widgets, generated tokens, mixins and density properties (CLAUDE.md §6). Where the
  mockups mark something as a placeholder (licence names in the about dialog), the
  library's `NOTICE` wins.
- Entry points: `skeleton`, `breadcrumbs`, `paginator`, `badge`, `icon-link`, `chip`
  (chip, chip set, tag entry), `date-entry` (date, date range, date and time), `time-entry`,
  `form-field` (form field, fieldset, validation summary), `file-drop`; the column view,
  progress bar, menu button and about dialog extend `column-view`, `progress-bar`, `menu`
  and `dialog`.
- **Autocomplete is a mode of the existing combo box**, not a separate directive (amends
  0051). `CpuiDropdownBase` gains an `autocomplete` input, so `cpui-dropdown` and
  `cpui-combo-row` both get it: the trigger becomes an editable `role="combobox"` input with
  `aria-autocomplete="list"`, typed text filters the options through the existing search
  logic, focus stays in the field (`aria-activedescendant`). The select-only behaviour is
  unchanged when the input is off. There is no `autocomplete` entry point.
- The multi-select combobox, `CpuiMultiCombo`, lives in the `dropdown` entry point and is
  built on the same base, with `CpuiChip`s for the chosen values.

## Consequences

- `widget-inventory.md` Phase 2a rows and `status.md` use these entry points.
- Gaps without a GNOME source still record their design in their own decision when built
  (0051).
