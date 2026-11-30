# 0055 – Icon link

Date: 2026-11-26 · Status: proposed

## Context

Decision 0051 accepted `CpuiIconLink` as `a[cpui-icon-link]`; GTK's link button has no icon,
so the layout has no GNOME source. Design: the Phase 2a `icon-link` mockup (decision 0053).

## Decision

- A component on the native `<a>` with `link/link.scss`'s colours and states (libadwaita
  `_links.scss`) and the shared disabled-link directive; its own stylesheet only lays out the
  icon: inline flex, 5 px gap, the label alone underlined (1 px, 2 px on hover, offset 2 px),
  so the icon is never underlined.
- `icon` with `iconPosition` (`start` default, `end`), decorative.
- `external` opens a new tab (`target="_blank"`, `rel="noopener noreferrer"`), adds
  `external-link-symbolic` (14 px) after the label and a visually hidden "(opens in a new
  tab)" (`$localize`, `@@cpui.icon-link.new-tab`), as WCAG 3.2.5 advises.
- It is not folded into `a[cpui-link]`: the layout differs (inline flex) and `button[cpui-link]`
  has no icon use in the mockups.
