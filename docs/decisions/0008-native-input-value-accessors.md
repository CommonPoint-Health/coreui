# 0008 – Native inputs keep Angular's built-in value accessors

Date: 2026-11-14 · Status: accepted

## Context

CLAUDE.md §5 says every form control implements `ControlValueAccessor`.
`CpuiCheck` styles a native `<input type="checkbox">` / `<input type="radio">`.
Angular already binds these with `CheckboxControlValueAccessor` and
`RadioControlValueAccessor`. The radio accessor keeps a registry of radios
that share a `name` and a form control. A custom accessor would take
precedence over it (Angular prefers custom accessors to built-in ones), so the
library would have to reimplement that registry to keep radio groups working.

## Decision

Components that attach to a native input whose type Angular already binds
(`checkbox`, `radio`, and later `range`, `number`, text inputs and
`textarea`) do not provide `NG_VALUE_ACCESSOR`. They rely on Angular's
built-in accessors, so `formControl`, `formControlName` and `ngModel` behave
exactly as on a plain input, including `disabled` from forms.

They still meet the rest of §5. They inject the `NgControl` on their own
element (`{ self: true, optional: true }`) and set `aria-invalid="true"`
while the control is invalid and touched or dirty. Each such component's
harness drives the native input.

Components that are not native inputs (`CpuiToggleButton`, `CpuiSwitch`,
later dropdowns and spin buttons) implement `ControlValueAccessor`
themselves.

## Consequences

Each of these components' unit tests covers binding through Angular forms, to
show the built-in accessor is in effect.
