# 0023 – List section headers: `cpui-list-header` in `cpui-list-box`

Date: 2026-11-15 · Status: accepted

## Context

libadwaita styles section headers of GtkListView (`listview > header`, GtkListHeader,
`_lists.scss` L40–45) and of rich lists (`.rich-list > header`, L113–116).
CpuiListBox is the web counterpart of both GtkListBox and the list views. GTK
gives the header the accessible role row header. On the web a `list` may only
own `listitem`s and a `listbox` only `option`s and `group`s, and rows cannot be
wrapped in groups without changing how lists find their rows.

## Decision

- `cpui-list-header` is an element placed between the rows of an `cpui-list-box`
  (`.heading` weight, 18px above, 6px below, 2px / 12px in rich lists). It is
  not a row: keyboard navigation and selection skip it.
- In a plain list it is a `listitem`; with `level` its text is also a heading
  of that level (none by default, so it does not disturb the page's outline).
- In a selectable list it is `role="presentation"`: its text is still in the
  reading order, but the options must make sense without it.
- Not for boxed lists: libadwaita has no headers inside `.boxed-list` (a
  preferences group's title sits above the card), and the card's rounded
  first / last rows assume rows only. Use `cpui-preferences-group`.

## Consequences

Selectable lists lose the grouping a `group` role would give; revisit if a
selectable list with sections is needed (it would need section components that
wrap their rows).
