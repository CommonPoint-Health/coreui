# 0062 – File drop zone

Date: 2026-11-26 · Status: proposed

## Context

Phase 2a Domain B asks for a file drop zone (decision 0051). GNOME has no equivalent: the
file chooser is excluded and GTK apps take drops through `GtkDropTarget`, which the library
already ports as `CpuiDropTarget` (decision 0040). Design: the Phase 2a `file-drop-zone` mockup
(decision 0053).

## Decision

- **Entry point `file-drop`**, with `CpuiFileDropZone` (`cpui-file-drop-zone`) and the helpers
  `fileMatchesAccept()` and `formatFileSize()`.
- **Platform first.** A native `input type="file"` does the choosing; it is hidden
  (`tabindex="-1"`, `aria-hidden`) and opened by a visible "Choose files…" `cpui-button`, which
  is the keyboard and screen reader path. Drops go through `CpuiDropTarget` with the `Files`
  type, so the drag state is `[data-drop-active]`, as for every other drop target.
- **Value** `File[]`, through `[(value)]` or Angular forms (CVA). `accept` is read as a file
  input reads it (extensions, `type/*`, exact MIME types); `multiple` (default true; off, a new
  file replaces the last); `maxSize` in bytes. Files that fail are not added: they are emitted
  in `rejected` with a reason (`type` / `size`) and a message ("This file type isn’t
  accepted", "48 MB is over the 25 MB limit", sizes in decimal units as `g_format_size`),
  and the app lists them. `added` emits each batch added; `remove(file)` serves remove buttons.
  Additions and rejections are announced (`LiveAnnouncer`, pluralised with `Intl.PluralRules`).
  Nothing is uploaded: uploading, progress and retry belong to the app; the stories show the
  upload list rows as a recipe (boxed list rows, progress bar, error subtitles).
- **Drag states.** Only the border changes: accent border with a 10 px glow of the accent at
  22 %, heading "Release to add" and the file count. When every dragged item's MIME type is
  known not to match `accept` (types are all a page can read during a drag; extensions are
  mapped for common types), the zone shows the error colour and "These files can’t be added"
  instead; the drop is still taken and its files rejected with reasons. Forced colours:
  `CanvasText`, `Highlight`, and a solid `Mark` border for a rejected drag.
- **Look.** Dashed 2 px border at 30 % of the text colour, card radius, 24 px padding, a dimmed
  32 px `upload-symbolic`, a `.heading` title and a dimmed caption. `compact` is an inline zone
  for a row: button radius, 1.5 px border, "Drop or choose", the whole zone clickable (the
  button's hit area is stretched over it). `disabled` dims the zone and turns the target off.
- **Named `heading`, not `title`,** so the host element doesn't get a native tooltip.
