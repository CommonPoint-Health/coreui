# 0065 – Date, date range and date-time entries

Date: 2026-11-26 · Status: proposed

## Context

Phase 2a Domain B asks for a date entry, a date range entry and a date-time entry
(decision 0051). GTK and libadwaita have none; GNOME Calendar's date selector
(`gcal-date-selector.c`) is an entry with a calendar popover, which is the model here (no code
taken). Design: the Phase 2a `date-entry` mockup (decision 0053). `<input type="date">` and
`datetime-local` were considered and rejected: browsers draw them differently, their pickers
can't be styled or show unavailable days, and they have no time zone (§5.1 exception).

## Decision

- **Entry point `date-entry`** with three components, each a CVA and a validator.
- **`CpuiDateEntry`** (`cpui-date-entry`): a text entry with a calendar button (APG Date Picker
  Dialog). Value: a `Date` at local midnight, or null. Text is read on leaving the entry or
  Enter, in the locale's numeric order (from `Intl.DateTimeFormat.formatToParts`) with any
  separator, or ISO; two-digit years are 20xx; ASCII and Arabic-Indic digits. Text that is no
  date stays in the entry and is invalid (`cpuiDateParse`, "Enter a date as MM/DD/YYYY", the
  pattern from the locale). The placeholder is that pattern. The button or Alt+Down opens an
  `cpui-calendar` in a popover under the field with focus on the chosen day; choosing a day
  closes it and returns focus to the entry, Escape closes it.
- **Availability** (decision 0051): `min`, `max`, `unavailable: CpuiDateRange[]` (whole days,
  decision 0063) are drawn in the calendar; a typed date outside them is kept and invalid
  (`cpuiDateMin`, `cpuiDateMax`, `cpuiDateUnavailable`), each with a `message` ("Dec 25 is
  unavailable; <reason>") that `cpui-form-field` shows (decision 0061).
- **`CpuiDateRangeEntry`** (`cpui-date-range-entry`): two entries ("Start date", "End date") with
  an en dash, in a group the form field labels (`data-cpui-field-target`), and one button opening
  a two-month range calendar (`months`, default 2). The first click sets the start and clears
  the end, the second the end; then the popover closes. Value `CpuiDateRange`. A range may span
  unavailable days but neither end may be one; an end before the start is
  `cpuiDateRangeOrder`, one end missing `cpuiDateRangeIncomplete`. Each input carries its own
  `aria-invalid`.
- **`CpuiDateTimeEntry`** (`cpui-date-time-entry`): an `CpuiDateEntry` and an `CpuiTimeEntry`
  (decision 0064) side by side; value a `Date` instant. `timeZone` (IANA; `@date-fns/tz`
  `TZDate`) is the wall clock the two parts show; its abbreviation is a badge. When
  `facilityTimeZone` differs, the badge takes the warning colour and a hint below gives the
  facility time ("8:45 AM facility time"), linked by `aria-describedby`.
  `unavailable: CpuiDateTimeRange[]` (instants, end exclusive): days it fully covers are
  unavailable in the calendar, partly covered days make their times unavailable in the time
  list; plus `unavailableDates` and `unavailableTimes` passed through. Errors: the parts'
  errors, `cpuiDateTimeIncomplete`, `cpuiDateTimeMin`, `cpuiDateTimeMax`,
  `cpuiDateTimeUnavailable` ("Dec 9, 1:00 – 3:00 PM is unavailable; <reason>", from
  `Intl.DateTimeFormat.formatRange`).

## Consequences

- No new runtime dependency: date-fns and `@date-fns/tz` are already allowed.
- `__placeUnder` (internal) lines a popover up under a field without an arrow; the time entry's
  list and the date entries share it.
- Time zones are never guessed from the browser when `timeZone` is given (CLAUDE.md §9).
