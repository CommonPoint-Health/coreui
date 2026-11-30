# 0070 – Overriding unavailable days and times

Date: 2026-11-27 · Status: proposed

## Context

Date and time entries take `unavailable` ranges (decision 0051): closed days, nights, a
provider's surgery. A value in one is an error, and the calendar and time list will not choose
it. Clinical work needs exceptions (an add-on appointment on a weekend, an after-hours start), but
not everywhere: some contexts must keep the hard rule. When an exception is made, the endpoint
receiving the value often has to know, to audit it or route it for approval.

## Decision

- **Opt-in per component.** `allowOverride` (boolean, default off) on `cpui-date-entry`,
  `cpui-date-range-entry`, `cpui-time-entry` and `cpui-date-time-entry` (which passes it to its date
  and time parts and also applies it to its own date-time ranges). Without it nothing changes.
- **Only `unavailable` is overridable.** `min` and `max` stay hard limits: they mark what the
  system cannot accept, unavailability marks what is normally not booked.
- **An override starts as an error and is confirmed by choice.** An unavailable value is kept
  and is the usual `cpuiDateUnavailable` / `cpuiTimeUnavailable` / `cpuiDateTimeUnavailable` error
  (red, form invalid). In an `cpui-form-field` the error shows as soon as the value changes and
  reads "<message> Using it needs an override." followed by an **Override** link in the warning
  colour (a `button`: it acts, it goes nowhere). Outside a form field the app calls
  `confirmOverride()`.
- **A confirmed override is a warning.** The error goes, the form control is valid, the field
  takes the `warning` status (yellow, decision 0068), and the form field's message becomes
  "Overriding: <message>" with an **Undo** link (`cancelOverride()`). Focus returns to the
  control after either link, which then reads the new description. A confirmation holds for that
  value only: choosing another unavailable value is an error again. A failed validation still
  shows `error`, and an override wins over the app's own `variant`.
- **The control and the form field talk through `CPUI_OVERRIDABLE`** (root entry point):
  `overrideNeeded()`, `overrideMessage()`, `confirmOverride()`, `cancelOverride()`.
- **It is not shown by colour alone.** The form field's "Overriding: …" message is the control's
  description; an entry outside a form field adds a visually hidden one. In the calendar and the
  time list, overridable unavailable days and times are no longer `aria-disabled`; they stay
  struck through, are dimmed only to `--dim-opacity` (AA), and their names say "unavailable"
  (and the reason).
- **It is available to code.** Each entry has `override()` (a signal: what was overridden once
  confirmed, with
  the range and the message that would have been the error, or null), `overridden()` (a
  boolean) and `(overrideChange)` (emitted when the override starts, changes or stops, with null
  when it stops). Types: `CpuiDateOverride`, `CpuiDateRangeOverride` (`start` / `end`),
  `CpuiTimeOverride`, `CpuiDateTimeOverride` (`date` / `time` / `range`). The value itself keeps its
  type (`Date`, minutes, `CpuiDateRange`), so forms and existing code are unaffected; apps send the
  override next to it, e.g. `(overrideChange)="form.patchValue({ dateOverride: $event?.message ?? null })"`.
- The host gets the class `overridden`; entry harnesses have `isOverridden()` and
  `getOverrideDescription()`, the form field harness `canOverride()`, `override()`,
  `getOverrideWarning()` and `undoOverride()`. An app restoring a saved, already-overridden value
  calls `confirmOverride()` after setting it.

## Consequences

- New strings `cpui.override.description`, `cpui.calendar.unavailable-day(-reason)`,
  `cpui.time-entry.unavailable-option`, `cpui.form-field.override`, `.override-needed`,
  `.overriding`, `.undo-override`.
- `cpui-calendar` gains `allowUnavailable`, which the entries set from `allowOverride`.
- An override travels beside the value, not inside it. If the maintainer wants it in the form
  value (a `{ value, override }` object), that is a separate, opt-in value shape.
