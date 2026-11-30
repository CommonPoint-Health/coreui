# 0022 – Link row: a real link with the browser's context menu, new tab by default

Date: 2026-11-15 · Status: accepted

## Context

CpuiLinkRow (adw-link-row.c) is an activatable action row with the accessible
role link, an `cpui-external-link-symbolic` suffix (`cpui-mail-send-symbolic` for
`mailto:`), the unescaped URI as tooltip, a `visited` state, an `activate-link`
signal whose handler may take over, and a popover context menu ("Open Link",
"Copy Link Address") on right click, long press, Shift+F10 and Menu. It launches
the URI with the desktop's handler, outside the app.

## Decision

- The row's activator is an `<a href target rel>` over the row (the other rows'
  stretched activator), named by the title and described by the subtitle.
- No custom context menu: a real link already gets the browser's link menu
  (open, open in new tab, copy link address) with the same keys and gestures.
- `target` defaults to `_blank` (the link leaves the app, as GTK's launcher does;
  `rel="noopener noreferrer"`), and the same tab for `mailto:`. A new tab is
  announced through the link's description ("Opens in a new tab",
  `cpui.link-row.new-tab`), the visible cue being the external-link icon.
- `activateLink` emits the click event: `preventDefault()` stops the browser
  (GTK's handler returning TRUE). Otherwise `visited` (a `model`) becomes true;
  browsers do not let scripts read `:visited`, so the row tracks it itself.
  libadwaita draws no visited style, so neither do we (`.visited` is a hook).
- Disabled rows keep the anchor without `href` (`role="link"`,
  `aria-disabled`), as the other link rows do. In a selectable list (no anchor)
  `activate()` opens the URI with `window.open`.

## Consequences

The icons already had aliases in `icons/aliases.json`. The link row has no
`aria-haspopup` (GTK sets it for its own menu).
