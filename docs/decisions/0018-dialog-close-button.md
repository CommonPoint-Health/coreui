# 0018 – Dialog close button: a flat circular image button

Date: 2026-11-15 · Status: accepted (maintainer)

## Context

A header bar inside an CpuiDialog shows a close button at its end (adw-header-bar.c:
"When placed in a Dialog, it will only show a close button"). GTK draws it as a
window control (`windowcontrols > button.close`, `_header-bar.scss`), and the
inventory excludes `windowcontrols`: there is no window chrome in a browser.

## Decision

- The dialog provides the close button to its header bars through
  `CPUI_HEADER_BAR_CONTEXT` (`endTitleButtons`), with the dialog's title as the
  default title.
- The button is an ordinary `button[cpui-button] circular` with
  `window-close-symbolic`; inside a header bar it is flat (libadwaita's
  `%toolbar` image buttons). No `windowcontrols` styles are ported.
- It is named and titled "Close" (`cpui.dialog.close`) and calls
  `CpuiDialogRef.tryClose()`: like `adw_dialog_close`, it emits `closeAttempt`
  instead when the dialog cannot close. It shows whether or not the dialog can
  close, as in GTK.

## Consequences

The close button is lighter than GTK's (no filled circle behind the icon until
hovered). The target is the regular image button's size, above 24 × 24px in both
densities. A header bar can still hide it with `showEndTitleButtons` false.
