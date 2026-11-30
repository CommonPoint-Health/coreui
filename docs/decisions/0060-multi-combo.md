# 0060 – Multi-select combo

Date: 2026-11-26 · Status: proposed

## Context

Phase 2a Domain B asks for a multi-select combobox (decision 0051); libadwaita has none.
Design: the Phase 2a `multi-combo` mockup (decision 0053). Decision 0053 places it in the
`dropdown` entry point, built from the chip and the dropdown's autocomplete mode.

## Decision

- **`CpuiMultiCombo` reuses `DropdownController`.** The controller gains a `multiple` mode:
  the value is an array, picking an option toggles it and keeps the list open, every chosen
  option shows its check mark, Backspace in an empty field removes the last value, and typed
  text only filters (it is dropped when focus leaves; there is no "unmatched" state). Filtering,
  match marking, keys, `loading`, the "No results" row and the popup are the autocomplete's.
- **ARIA.** APG Combobox with a `listbox` that has `aria-multiselectable="true"`; options keep
  `aria-selected`. Chosen values are `cpui-chip`s with their remove buttons out of the tab order
  (as in `cpui-tag-entry`): the left arrow at the start of the field (right in RTL) moves into
  them, Delete / Backspace removes one.
- **Folding.** Without focus in the control, chips that would start a third line, and any
  that would push the "+n" chip or the arrow there, are hidden and counted in a "+n" chip whose
  `title` and accessible name list them ("3 more: …"). With focus, every chip shows. The chips
  are measured and hidden directly in the DOM (each step needs a layout read before the next),
  again when the field resizes, as labels and fonts arrive after the first render.
- Default `searchMatchMode` is `substring` (names are searched by any part), unlike the
  dropdown's GTK default `prefix`.
