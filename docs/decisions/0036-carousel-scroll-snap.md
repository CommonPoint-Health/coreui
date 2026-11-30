# 0036 – Carousel: native scroll snapping, the swipe tracker for mouse drags

Date: 2026-11-22 · Status: proposed (M6 Domain E); long swipes removed by 0048

## Context

CpuiCarousel (adw-carousel.c) lays pages side by side and moves between them with its swipe tracker
(touch, touchpad, mouse drag), the scroll wheel and keys; `position` is fractional while moving and
`page-changed` fires once a page settles. CpuiCarouselIndicatorDots / Lines draw from `position`.
Decision 0033 asked to reuse the shared swipe tracker. Per decision 0041, CSS scroll snapping already
gives touch and touchpad swiping, momentum, overscroll, scrolling a focused page into view and
platform-correct physics.

## Decision

- **New `carousel` entry point**: `CpuiCarousel`, `CpuiCarouselIndicatorDots`, `CpuiCarouselIndicatorLines`.
- **Pages scroll natively.** The viewport is a scroll container with `scroll-snap-type: mandatory`,
  pages `scroll-snap-align: start` and `scroll-snap-stop: always` (`allowLongSwipes` removed by decision 0048). `interactive`
  off hides the overflow (no user scrolling; `scrollTo` still works). `position` is read from the
  scroll offset; `pageChanged` is emitted on `scrollend` (a short quiet timer where it is missing).
- **Mouse drags use the swipe tracker** (`__SwipeTracker` from `commonpoint-health-coreui/swipe`), because
  browsers do not drag-scroll with a mouse. Snapping is suspended while dragging; on release the
  tracker's end point (velocity projection, at most the next page per decision 0048) is scrolled to.
- **Wheel:** a mouse wheel turns one page per step (150 ms apart, adw-carousel.c scroll_cb), vertical
  wheels too. Touchpads are left to native scrolling; since the web cannot tell the devices apart,
  line-mode deltas or steps of 50px and more count as a wheel.
- **Programmatic scrolls** go through `scrollBy` with `smooth` (instant under reduced motion). Chrome
  drops a smooth scroll towards negative offsets (RTL) while snapping is mandatory, so snapping is
  suspended until `scrollend` (1 s fallback); the target is a snap position anyway.
- **Accessibility (APG Carousel, which GTK does not expose):** the host is a `region` with
  `aria-roledescription` "carousel" and the `label` input as its name; each page is a `group` with
  roledescription "slide" named "n of count" unless the app gave it a role or `aria-labelledby`;
  the viewport is focusable and `aria-live="polite"` (no auto-rotation). Keys from adw-carousel.c:
  arrows along the orientation (mirrored in RTL), Page Up / Down, Home / End; ignored in text fields.
- **Indicators** port snapshot_dots / snapshot_lines sizes (radius 3 → 4, opacity 0.3 → 0.9, 7px
  spacing; 35 × 3 lines 5px apart) as DOM and CSS from `position`; laid out logically, so RTL mirrors
  them as GTK does. Decorative (`aria-hidden`). Forced colours: GrayText dots / lines, CanvasText for
  the current one.
- **Not ported:** `scroll-params` (the browser's smooth scroll is the animation), `reveal-duration`
  (pages appear at once), `insert` / `reorder` / `remove` (pages come from the template).

## Consequences

Touch behaviour is the platform's, not libadwaita's exact spring. The wheel heuristic can treat a
fast touchpad flick as a wheel step on some systems, which still turns one page.
