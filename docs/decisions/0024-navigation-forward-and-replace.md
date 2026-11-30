# 0024 – Navigation view: forward navigation, `replaced`, and the router

Date: 2026-11-15 · Status: accepted

## Context

M6 (D2) adds libadwaita's `CpuiNavigationView::replaced`, `::get-next-page` (forward navigation: Alt+Right,
Alt+Left in RTL, the Forward key and mouse button), and `CpuiNavigationPage::showing` / `::hiding`
(adw-navigation-view.c L700–790, L1105–1230, L2069–2130). Three things have no direct web counterpart:

- `get-next-page` is a signal with a return value; Angular outputs return nothing.
- Our stack is the app's `[(navigationStack)]` model (decision 0016), so the view sees stack changes, not calls.
  libadwaita emits `replaced` only from `adw_navigation_view_replace`.
- With router integration (decision 0016) the browser's history already has Back and Forward, and the Back /
  Forward mouse buttons and keys drive it.

## Decision

1. **`nextPage` input** (a page tag, or null) stands in for `get-next-page`. Going forward pushes it;
   `pushNext()` does the same from code. libadwaita's advice holds: the app drops the page from its forward
   history in `pushed`, not when computing `nextPage`. The mouse Back (button 3) pops and Forward (button 4)
   pushes `nextPage`, handled on `mouseup` with `preventDefault()` so the browser does not also move in its
   history. The Back / Forward keys and mouse buttons are not mirrored in RTL (they mean history back /
   forward on the web); Alt+arrows are, as in libadwaita.
2. **`replaced`**: emitted by `replace()`, and by any `navigationStack` change that is neither a push (the old
   stack is a prefix of the new) nor a pop (the new stack is a prefix of the old). As in
   `adw_navigation_view_replace`, a replace switches without a slide and emits neither `pushed` nor `popped`.
   Before M6, such changes slid as a push and emitted `pushed`.
3. **`showing` / `hiding`** are emitted as a switch starts and **`shown` / `hidden`** when its slide ends (at
   once without animation). Before M6, `shown` / `hidden` were emitted at the start. An interrupted switch
   finishes the pages that are not part of the new one. The collapsed navigation split view shares this.
4. **Router: follow the router.** When the pages have `link`s:
   - the Back / Forward keys and mouse buttons are left to the browser; the stack follows the route as it
     already does for the browser's back button. The view does not intercept them, so it never fights or
     duplicates history navigation;
   - Escape and Alt+Left / Alt+Right still pop / go to `nextPage`, by navigating (as push / pop do);
   - `replace(tags)` navigates to the link of the last known page in `tags`; the stack then follows the
     route (a route change that is neither a push nor a pop emits `replaced`). Tags that the route does not
     make active cannot be in a routed stack.

## Consequences

- Apps that relied on `shown` / `hidden` firing at the start of a slide now get them after it; `showing` /
  `hiding` give the old timing.
- Stack changes that are not a single-step extension or truncation no longer animate.
- Forward navigation needs app state (a forward list); the "Forward" story shows the pattern.
