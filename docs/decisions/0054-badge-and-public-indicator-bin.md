# 0054 – Badge and public indicator bin

Date: 2026-11-26 · Status: proposed

## Context

Decision 0051 accepted `CpuiBadge` and a public `CpuiIndicatorBin` for Phase 2a. libadwaita's
indicator bin is private (used by the view switchers), and it has no inline status label, so
the badge has no GNOME source. Design: the Phase 2a `badge` mockup (decision 0053).

## Decision

- **Indicator bin.** The internal view-switcher bin moves to the `badge` entry point and becomes
  public, unchanged in look (decision 0017's 70 % fill). It now projects content, so it can sit
  on any button, and keeps `iconName` for the switchers. `max` (default 999, libadwaita's cap)
  lets apps show `99+`. The indicator stays `aria-hidden`; its description (libadwaita's
  strings, "Has a badge: 12.") is linked with `aria-describedby` to the first focusable element
  inside, after any description the app set, so the control keeps its name and the count is
  announced. Content without a focusable element gets nothing; the switchers describe their
  tabs themselves as before. The mockup's "neutral" count is the bin's default fill; its accent
  count is `needsAttention` with a number, as in libadwaita.
- **Badge.** `cpui-badge`: a pill (`.pill` radius, caption-heading text) with five variants:
  neutral (current colour at 10 %), accent, success, warning, error (the fill colour at 18 %,
  22 % for warning, under the standalone colour `--<ctx>-color`, which reaches AA). Brand
  contextual colours (0052) follow automatically. High contrast adds a 1 px outline in the
  text colour; forced colours a `CanvasText` border. Optional decorative leading icon.

## Consequences

- `__CpuiIndicatorBin` leaves the `view-stack` internal exports; the tab overview imports the
  public bin. Badge colours live in `badge/_indicator.scss`, shared with the view switcher
  sidebar.
