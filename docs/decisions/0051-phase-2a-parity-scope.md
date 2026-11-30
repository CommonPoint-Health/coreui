# 0051 – Phase 2a parity scope (Domain B)

Date: 2026-11-24 · Status: accepted (maintainer)

## Context

Phase 2a Domain B (`docs/spec/phase-2a-parity-and-qol.md`) compares the toolkit with the
component lists of Angular Material + CDK, Bootstrap and Yeti (`reference/docs/`). The
review sorted every capability into covered, composed, platform, gap and not wanted. Six of
the gaps are already Phase 4 "Port" rows in `terra-mapping.md` (badge, form field, paginator,
tag, date picker, time input). Those are general components, not clinical ones, and Phase 1
must be usable without Phase 4.

## Decision

The maintainer accepted these new components and features for Phase 2a on 2026-11-24:

| Capability | Component |
|---|---|
| Breadcrumbs | `CpuiBreadcrumbs` |
| Paginator | `CpuiPaginator` |
| Chips / tag entry | `CpuiChip`, `CpuiChipSet`, `CpuiTagEntry` |
| Autocomplete entry | `cpuiAutocomplete` on `input[cpui-entry]` |
| Multi-select combobox | `CpuiMultiCombo` (chips + autocomplete) |
| Date entry and date range entry | `CpuiDateEntry`, `CpuiDateRangeEntry`; range mode on `CpuiCalendar` |
| Time entry | `CpuiTimeEntry` |
| Date and time entry | `CpuiDateTimeEntry` (HTML's `datetime-local`) |
| Form field and validation | `CpuiFormField`, `CpuiFieldset`, `CpuiValidationSummary` |
| Badge | `CpuiBadge`; `CpuiIndicatorBin` made public |
| Icon link | `CpuiIconLink` |
| File drop zone | `CpuiFileDropZone` |
| Column view | sticky header and columns, hidden columns, virtual scrolling |

**Unavailable dates and times.** Date and time entries accept a minimum, a maximum and an
`unavailable` input: a list of ranges, so values that do not form one consecutive block can be
set from code (and changed at runtime, since it is a signal input).
- Dates: `readonly CpuiDateRange[]`, `{ start, end }` as calendar days, both ends inclusive; a
  single day is a range whose start and end are the same day. Days carry no time of day, so the
  browser's time zone never shifts a range.
- Times: `readonly CpuiTimeRange[]`, `{ start, end }` as times of day, start inclusive and end
  exclusive, so a 12:00–13:00 block leaves 13:00 free. A range whose end is earlier than its
  start wraps past midnight (22:00–02:00).
- The component sorts and merges overlapping or touching ranges once when the input changes,
  so checking a value is a binary search, and the order apps pass ranges in does not matter.
- The date range entry's own value uses the same `CpuiDateRange` type.
- Date and time: `readonly CpuiDateTimeRange[]`, `{ start, end }` as date-times, start inclusive
  and end exclusive. A day the ranges cover completely is disabled in the calendar; on a
  partly covered day only the covered times are disabled.

**Date and time entry.** HTML defines `<input type="datetime-local">`, so the toolkit offers the
same control: `CpuiDateTimeEntry`, built from `CpuiDateEntry` and `CpuiTimeEntry` and sharing their
parsing, locale and availability rules. Like `datetime-local`, its value is a wall-clock date and
time with no time zone. An optional `timeZone` input (an IANA name, through `@date-fns/tz`)
converts it to and from an instant, because the browser's zone is not necessarily the patient's
or the facility's (CLAUDE.md §9). The name follows the toolkit's `…Entry` family rather than
HTML's "input".

Unavailable values still appear in the calendar and time lists but are shown as disabled (`aria-disabled="true"`, the `:disabled` look,
`GrayText` under forced colours). They stay reachable by arrow keys, so keyboard users can
move past them and screen readers can announce them, as APG's date picker grid expects. They
cannot be selected. A typed value that is unavailable makes the control invalid
(`aria-invalid`, a forms validator) rather than being silently changed.

**Not added:**
- Stepper / wizard: compose it from navigation view, carousel, view stack and header-bar
  buttons. That gives apps more freedom over layout than a fixed stepper. Phase 3 gets a recipe.
- Standalone tree: use `CpuiColumnView` with `tree` and a single column. Phase 3 gets a recipe.
  If the recipe needs the column headers hidden, that option is added to the column view.
- Grouped (stacked) progress bars: the Phase 5 charts cover them.

**Names.** The maintainer accepted the component names above on 2026-11-24. They follow
`terra-mapping.md` where it already named one (`CpuiBadge`, `CpuiPaginator`, `CpuiFormField`,
`CpuiFieldset`). Entry points are still proposals, confirmed in each widget's plan comment in
`status.md`.

**Icon link.** `CpuiIconLink` is the attribute component `a[cpui-icon-link]`
(`<a cpui-icon-link icon="…" href="…">`), not a standalone element, so the native link keeps its
behaviour (CLAUDE.md §5.2). Accepted by the maintainer on 2026-11-24.

**Phase 4.** The pulled-forward rows in `terra-mapping.md` become "Adwaita": Phase 4 folds in
Terra-only behaviour or adapts the widget, as for any other Adwaita row.

## Consequences

- `widget-inventory.md` gains a "Phase 2a" section with these rows.
- Every gap that has no GNOME source (paginator, badge outside the indicator bin, file drop
  zone, form field, validation summary, icon link) records its design in its own decision when
  it is planned.
- The date and time entries depend on the calendar's range and disabled-date support, and the
  multi-select combobox depends on chips and autocomplete. Build those first.
