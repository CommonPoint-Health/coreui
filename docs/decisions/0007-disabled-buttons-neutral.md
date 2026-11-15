# 0007 – Disabled buttons look like flat disabled buttons

Date: 2026-11-14 · Status: accepted (maintainer)

## Context

libadwaita draws a disabled button as its enabled self at `--disabled-opacity`
(50 % in light mode, 40 % in high contrast). A disabled suggested button stays blue and a disabled
destructive button stays red. A flat disabled button has no fill and fades to
`$strong_disabled_opacity` (30 %).

The maintainer's rules:
- Red is reserved for destructive actions. A disabled button is not an action
  the user can take, so it is never red.
- Disabled buttons follow the flat disabled style.

## Decision

In `button/button.scss`, every disabled button (`:disabled`, or
`[aria-disabled='true']` on links), whatever its variant, gets:
- the inherited text colour (no accent, destructive or accent-fg colour)
- no fill and no high-contrast outline
- `filter: opacity($strong_disabled_opacity)`

Exceptions:
- **Pressed toggle buttons** keep a neutral fill (`$selected_color`, the flat
  pressed fill) at `--disabled-opacity`, so the pressed state stays visible.
- **OSD buttons** keep their dark fill, because they sit over images and the
  text needs it.

Forced colors are unchanged: GrayText text and border, as CLAUDE.md §9
requires. Chromium's emulated forced-colors palette draws GrayText dark red
(#600000); real Windows contrast themes use their own GrayText.

## Consequences

Composite widgets with disabled button parts (menu button, split button, the
button rows in M2) follow the same rule.
