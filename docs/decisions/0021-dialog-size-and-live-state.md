# 0021 – Dialog size follows GTK (measured once); `canClose` and alert responses are live

Date: 2026-11-15 · Status: accepted

## Context

CpuiDialog measures its content once, when it is presented (adw-dialog.c
`adw_dialog_root` → `set_content_size`): `content-width` / `-height`, else the
content's natural size, stay the dialog's natural size afterwards. With
`follows-content-size` the dialog always takes its content's size instead
(CpuiAlertDialog sets it in its .ui file). Until M6 every web dialog followed its
content, because CSS sizes the sheet from its content by default.

`CpuiDialogRef.canClose` was a plain boolean field, and CpuiAlertDialog copied its
responses once when it opened, so `adw_alert_dialog_set_response_enabled` /
`_label` / `_appearance` had no equivalent.

## Decision

- `followsContentSize` (option, `cpui-dialog` input, `CpuiDialogRef.followsContentSize`
  signal), default false as in GTK. When false, a floating dialog measures its
  sheet after the first render and after `document.fonts.ready` (so a late font
  does not freeze a fallback-font size). The measured width is kept as the
  sheet's width (`--cpui-dialog-content-width`, unless `contentWidth` is given);
  the measured height is kept as a **minimum** (`--cpui-dialog-natural-height`), so
  content that grows still fits, as GTK never allocates below the minimum size.
  Widths and heights stay clamped to the window. Bottom sheets are not measured.
  Turning it on drops the measured size; turning it off measures again.
- The alert dialog follows its content (adw-alert-dialog.ui).
- `CpuiDialogRef.canClose` is a `WritableSignal<boolean>` (`ref.canClose.set(false)`),
  read on every Escape, dimming click, close button and swipe. This replaces the
  boolean field (no published consumers yet).
- `CpuiAlertDialogService.open()` returns an `CpuiAlertDialogRef` (an
  `CpuiDialogRef<string>`) with `setResponseEnabled`, `setResponseLabel`,
  `setResponseAppearance`, `getResponse…` and `hasResponse`; unknown ids warn
  (GTK's `g_return_if_fail`). `<cpui-alert-dialog>` pushes changes of its
  `responses` input into the open alert. Internally the dialog service gained
  `__openWith(ref, …)` so a subclass ref can be used.

## Consequences

A dialog whose content shrinks while it is open keeps its size, and wide content
added later wraps to the opening width, as in GTK. Apps that want the old
behaviour set `followsContentSize`. Text-spacing overrides applied after opening
still fit (the height only grows).
