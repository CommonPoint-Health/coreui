# 0063 – Calendar range selection, unavailable days and several months

Date: 2026-11-26 · Status: proposed

## Context

The Phase 2a date entries need a calendar that chooses ranges, shows days that can't be
chosen, and shows two months for ranges (decision 0051; mockups `date-entry` and
`date-range-entry`, decision 0053). GtkCalendar has single selection only, and libadwaita's
`_calendar.scss` has no range or disabled-day styles.

## Decision

- **`CpuiDateRange`** (`{ start, end, reason? }`, whole days, both ends inclusive) lives in
  `calendar` and is shared by the date entries. Days are compared as calendar-day numbers
  (`Date.UTC(y, m, d)`), never as instants, so no time zone moves a range.
- **`unavailable: readonly CpuiDateRange[]`.** Sorted and merged once when the input changes
  (overlapping or touching ranges become one block; the given ranges are kept for their
  `reason`), so a lookup is a binary search. Unavailable days get `aria-disabled="true"`, the
  disabled look (30 %) and a line-through, which tells them apart from days outside
  `min` / `max`. Arrow keys still reach them (the APG grid lets screen readers announce them);
  Enter, Space and clicks do nothing there. `min` / `max` still stop the tab stop, as before.
- **`selection="range"`** with `[(range)]`: the first choice is the start (`rangeStart` emits
  it), the second the end; a day before the start starts again. The grid gets
  `aria-multiselectable="true"` and every day of the range `aria-selected="true"`. Look: the
  ends as selected days, squared on their inner side; the days between in the selected-row
  tint of a view (`$view_selected_color`), which also fills the 3 px gap after each day so a
  week reads as one band. Forced colours: ends in `Highlight`, days between outlined in
  `Highlight`, unavailable days `GrayText`.
- **`months`** (1–3): months side by side, each with its own heading (named grid), the
  previous-month arrow on the first and the next-month arrow on the last, as the mockup and
  GNOME Calendar's range popover. Neighbouring months' days are left empty there. The tab
  stop moves across months; the shown months follow it.
- The calendar keeps libadwaita's look (rounded day cells with 3 px gaps), not the mockup's
  round cells: the mockup's CSS is not ported (decision 0053).
