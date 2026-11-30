# 0061 – Form field, fieldset and validation summary

Date: 2026-11-26 · Status: proposed

## Context

Phase 2a Domain B asks for a form field with label, hint and error, a fieldset and a
validation summary (decision 0051). libadwaita has no equivalent: its rows carry their own
titles. Design: the Phase 2a `form-field`, `fieldset` and `validation-summary` mockups
(decision 0053).

## Decision

- **One entry point, `form-field`**, with `CpuiFormField`, `CpuiFieldset`, `CpuiValidationSummary`.
- **`cpui-form-field` wraps any control** that has an Angular form control (found as a content
  `NgControl`). It finds the control's focus element (an element marked `data-cpui-field-target`, such as the
  time entry's group, or its `combobox`, else the first input,
  text area, select or button) and wires it from outside: label `for` (or `aria-labelledby`
  for an element that is not labelable), `aria-describedby` with the hint or the error,
  `aria-required` (from `required` or `Validators.required`), `aria-invalid` while an error
  shows. The attributes are checked after every render, because the control's own bindings
  may rewrite them; ids are added as tokens, so the control's own ids stay.
- **When errors show.** After the control is touched or its form submitted; they go as soon
  as the value is valid. On submit, the field marks its control touched so the control's own
  error look matches the message. Messages come from `messages` (per error key, string or
  function), else defaults for Angular's validators and the dropdown's `cpuiUnmatched`, else
  the error's own `message` (the date and time entries' validators give one, decisions 0064, 0065).
- **Look.** Label: bold at 87 %; `*` in the error colour (decorative, `aria-hidden`), or
  "(optional)" dimmed; hint and error at 87 %, the error with `dialog-error-symbolic`. Read-only
  entries lose their fill and keep a 1 px border; a disabled control dims the label and hint
  too. `layout="inline"` puts a 10rem label beside the control and stacks below 30rem of the
  field's own width (container query: platform first, no breakpoint service needed).
- **Fieldset** is a native `fieldset` + `legend` (`fieldset[cpui-fieldset]`), the legend styled
  like a preferences group title; `description` and a group `error` are linked with
  `aria-describedby`; native `disabled` disables everything inside.
- **Validation summary.** Fields register with a root registry; a summary lists the fields
  inside its own `<form>`, in page order. After a submit that fails it shows (`role="alert"`,
  `tabindex="-1"`) and takes focus; items link to and focus their fields, update live, and
  "All fields are complete" replaces them when none are left; a reset hides it. An item reads
  "<label>: <message>" unless the message already names the field ("Phone number is
  required"). The count is pluralised with `Intl.PluralRules` (one / other messages).
