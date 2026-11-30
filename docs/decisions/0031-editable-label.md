# 0031 – Editable label: entry point, roles and focus

Date: 2026-11-22 · Status: proposed (M6 Domain E)

## Context

GtkEditableLabel is a GtkStack of a label and a GtkText; click or Enter starts editing, Enter keeps
the text, Escape restores it, and losing focus keeps it after 100 ms (stop_editing_soon). The inventory
left its entry point open (`entry` ?). GTK gives the widget no accessible role of its own and
libadwaita draws no focus ring for it outside a column view; it also has a context menu (Edit, Copy).

## Decision

- **Entry point `entry`**, beside the other text fields (`CpuiEditableLabel`, harness
  `CpuiEditableLabelHarness` in `entry/testing`). The column view (Domain F) imports it from there.
- **Roles.** Not editing, the host is a `button` (APG Button) named "label: text" (`label` input,
  `@@cpui.editable-label.name`) with the hint "Press Enter to edit" as `aria-description`; editing, the
  host has no role and the text field carries the name, since a button cannot contain a text field.
  Space starts editing as well as Enter (APG button keys), click does too.
- **Focus ring** from the column view rules (`_column-view.scss` L116–126) used everywhere: the
  standard focus ring on the label, a 2px accent outline round the field while editing (error colour
  when the form control is invalid). WCAG 2.4.7 needs a visible focus that GTK does not draw here.
- **Focus after editing** goes back to the label only if focus was still inside it (Enter, Escape) or
  nowhere; GTK grabs it unconditionally, which on the web would pull focus back from whatever the user
  clicked or tabbed to.
- **No context menu**: the browser's own text field menu offers editing and copying.
- **Forms.** It is a `ControlValueAccessor`; the value is written when editing ends (as GTK sets the
  label's text only on commit), touched on commit or blur; a disabled control (or `disabled`) stops
  editing without keeping the edit, as setting `editable` to FALSE does.
