# 0064 – Time entry

Date: 2026-11-26 · Status: proposed

## Context

Phase 2a Domain B asks for a time entry (decision 0051). GNOME has none in GTK or
libadwaita: GNOME Calendar and Clocks build theirs from spin buttons
(`gcal-time-selector.c`). Design: the Phase 2a `time-entry` mockup (decision 0053).
`<input type="time">` was considered and rejected: browsers draw it differently, it can't
show unavailable times, and its picker can't be styled (§5.1 exception).

## Decision

- **Entry point `time-entry`**, `CpuiTimeEntry` (`cpui-time-entry`). Value: minutes since
  midnight (0–1439) or null; CVA and validator.
- **Segments.** Hour, minute and (12-hour clock) day period, each an APG spin button and a tab
  stop, inside a `role="group"` drawn as a libadwaita entry. Up / Down step (minutes by `step`,
  snapped to it, carrying into the hour), Home / End go to the segment's ends, digits type
  (moving on after two digits or when no second digit could follow; ASCII and Arabic-Indic
  digits), A / P or the first letter of the locale's periods set the period, Backspace and
  Delete clear the segment (the value is null until hour and minute are both set), Left /
  Right move between segments (mirrored in RTL). The focused segment takes the selection
  colours. Order, separators, digits, period names and 12 / 24 hours come from `Intl`
  (`hourCycle` overrides).
- **List.** The clock button opens a popover listbox of times every `listStep` minutes
  (default `step`, at least 15), within `min` / `max`; focus goes to the list
  (`aria-activedescendant`), Enter picks and returns focus to the button.
- **Availability** (decision 0051): `min`, `max` (minutes) and `unavailable:
  readonly CpuiTimeRange[]` (`{ start, end, reason? }`, minutes, end exclusive, wrapping past
  midnight when the end is earlier). Ranges are split at midnight, sorted and merged once; a
  lookup is a binary search. A value outside them is kept and made invalid: errors
  `cpuiTimeMin`, `cpuiTimeMax`, `cpuiTimeUnavailable`, each with a `message` ("12:00 – 1:00 PM is
  unavailable", plus "; <reason>"), formatted with `Intl.DateTimeFormat.formatRange`.
  Unavailable times stay in the list, struck through and `aria-disabled`, reachable by
  arrows, not choosable.
- **Form field.** `cpui-form-field` labels the group (`data-cpui-field-target`, decision 0061)
  and shows an error's own `message` when it has no default for the key.
