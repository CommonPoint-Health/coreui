# 0030 – Keyboard shortcut binding and dispatch

Date: 2026-11-22 · Status: proposed (M6 Domain E)

## Context

`CpuiShortcutRegistry` (M4) only collected sections for the shortcuts dialog; apps bound keys
themselves, and nothing opened the dialog with Ctrl+?. In GTK, accelerators are set on actions
(gtk_application_set_accels_for_action), shortcut controllers scope them to widgets, and CpuiApplication
binds `<Control>question` (`<Meta>question` on macOS) to `app.shortcuts` when the app ships a
shortcuts dialog (adw-application.c, init_shortcuts_dialog). The web has no action map, and the root
entry point cannot import `shortcuts` (which depends on dialogs) without a cycle.

## Decision

- **`matchAccelerator(event, accelerator, {apple})`** in `shortcuts` matches GTK's accelerator
  format: modifiers exactly, `<Primary>` = ⌘ on Apple systems and Ctrl elsewhere, any of the
  space-separated alternatives. As gtk_keyval_trigger_match, the Shift that produces a character is
  ignored (`<Control>question` is Ctrl+Shift+/ on a US layout) unless `<Shift>` is named. The physical
  key (`code`) counts only when the typed key is not a Latin letter or digit, so a Cyrillic layout or
  an Option-typed character still matches while a remapped Latin layout (Dvorak) never matches two
  shortcuts. Sequences, ranges and `&` combinations are display-only and never match.
- **`CpuiShortcutRegistry.bind(accelerator, handler, {scope, allowInEditable})`** returns an unbind
  function. One `keydown` listener on the document (browser only) dispatches: events already
  `defaultPrevented` or composing are skipped; text fields are skipped unless `allowInEditable`;
  among matching bindings, scoped ones whose element contains focus go first (innermost first), then
  the most recently bound. A handler returning `false` passes the key on; otherwise the event's
  default is prevented. `ShortcutsItem.action` binds an item while its section is registered, so one
  declaration lists and binds a shortcut.
- **`provideShortcutsDialog()`** (environment initializer) or
  `CpuiShortcutsDialogService.bindAccelerator()` binds `<Primary>question` to `open()`, also in text
  fields (the combination types nothing). `open()` returns the open dialog instead of stacking a
  second one. It is a separate provider rather than an option of `provideCommonPointHealthCoreUI()`, because
  the root entry point cannot depend on `shortcuts`.

## Consequences

Apps get GTK-style accelerators without a keymap library. Multi-key sequences remain display-only;
an app that needs them binds the first combination and tracks the rest itself.
