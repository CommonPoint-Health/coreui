# 0048 – Carousel: one page per swipe, enforced

Date: 2026-11-23 · Status: accepted (maintainer)

## Context

CpuiCarousel has `allow-long-swipes` (default FALSE): when TRUE, one swipe may pass several pages.
`CpuiCarousel` ported it as the `allowLongSwipes` input; the demo turned it on.

Trackpad events captured in the demo (Chromium 156) showed what that does with native scrolling:
a slow swipe moved one page, while a fast flick went from page 0 to page 2 (or back) in about
100 ms. How far a swipe went depended on its speed, which read as inconsistent scrolling. With the
option off, `scroll-snap-stop: always` stops every swipe at the next page.

## Decision

The carousel always moves at most one page per swipe, flick, mouse drag or wheel step. The
`allowLongSwipes` input is removed; apps cannot turn long swipes on.

- Pages always have `scroll-snap-stop: always` (touch, touchpads, scroll bars).
- **Touchpads are limited in script as well**, because Chromium does not apply `scroll-snap-stop` to
  Mac trackpad momentum: a second capture with it set still went from page 0 to 2 in one flick. The
  carousel notes the page a touchpad swipe starts on and, when a wheel step would carry it past the
  neighbouring page (looking two steps ahead, since Chromium scrolls before the page sees the event),
  cancels the step if it can and holds the viewport on that page (`overflow: hidden`, class
  `swipe-held`) until the swipe's events pause for 120 ms. Chromium only lets the first wheel event
  of a scroll be cancelled, so the hold is what stops the momentum there.
- A new touchpad swipe is recognised by a pause of 200 ms, a change of direction, or (while resting
  on a page) a pause of 30 ms followed by a step of 12 px or less. Measured on a MacBook trackpad:
  new swipes start at 2–12 px after 40–75 ms, momentum starts large and decays every ~16 ms.
- Checked with real trackpad flicks in Chromium 156: every flick, fast or slow, moved exactly one
  page, with no overshoot and no jump back.
- Mouse drags pass `allowLongSwipes: false` to the swipe tracker, so a release projects to at most
  the neighbouring page.
- The wheel already turns one page per step; keys already move one page (Home / End jump, as GTK).

This is a deliberate difference from libadwaita, which offers the property. The swipe tracker keeps
its own `allowLongSwipes` option (CpuiSwipeTracker:allow-long-swipes) for other swipeable widgets.

## Consequences

- Breaking: templates that set `allowLongSwipes` on `cpui-carousel` fail to compile (strict
  templates); remove the attribute.
- `scrollTo(index)`, Home / End and the indicators still reach any page directly.
- Decision 0036 is amended accordingly.
