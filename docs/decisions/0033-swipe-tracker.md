# 0033 – Swipe tracker: one engine, touch input, CSS finishes the motion

Date: 2026-11-22 · Status: proposed (M6 Domain E)

## Context

libadwaita has one swipe engine, CpuiSwipeTracker, used by CpuiNavigationView (swipe back),
CpuiOverlaySplitView (edge swipe to show or hide the sidebar), CpuiBottomSheet, CpuiCarousel and others.
The library had a sheet-only `__SheetSwipe` (fixed 0.5 distance / 0.5 px/ms thresholds, downward
only) used by CpuiBottomSheet and bottom-sheet dialogs. Decision 0032 left velocity-dependent springs
to this package, and the maintainer asked for CSS before JavaScript in all motion.

## Decision

- **Entry point `commonpoint-health-coreui/swipe`**, internal (`__` exports only): `SwipeTracker` ports
  adw-swipe-tracker.c's logic (16 px threshold, measured from where the drag crosses it as upstream;
  150 ms velocity history in px/ms; 0.3 px/ms fling threshold; the deceleration projection with
  `find_point_for_projection`; snap points, cancel progress, long swipes, overshoot rubber band).
  `attachSwipeTracker` connects it to an element; widgets implement a small `Swipeable` interface
  (distance, snap points, progress, `canStart`, prepare / begin / update / end).
- **Input.** Touch events, `touchmove` non-passive: the decision is made on the first move (wrong
  axis, not allowed here, or content under the finger that can scroll that way → the touch is left to
  the page), since only that move can still stop scrolling. A touch a nested swipeable already took
  (`defaultPrevented`) is skipped. Mouse drags only where upstream allows them (`allowMouseDrag`):
  the bottom sheet's drag handle. `canStart` is told which pointer started the drag.
- **Motion.** While dragging, the widget sets a progress custom property (`--cpui-swipe-progress`,
  `--cpui-show-progress`, the sheets' drag offset) that CSS turns into `translate` / `opacity`. On release
  it changes state and the widget's existing CSS transition finishes from where the finger left it.
  The release velocity chooses *where* the swipe ends (fling or snap), not the curve: CSS transitions
  start from rest, so upstream's velocity-seeded spring is not ported. No JavaScript animation.
- **Users.**
  - Navigation view (and the navigation split view when collapsed): swipe back from anywhere on
    the page, as CpuiNavigationView (it is not an edge swipe there), when `canPop` allows it; RTL mirrored.
    `popped` / `hiding` / `showing` fire only when the swipe completes. Swipe forward
    (CpuiNavigationPage pushes on swipe via `get-next-page`) is not ported.
  - Overlay split view: only while collapsed, a 32 px edge strip (CPUI_SWIPE_BORDER) shows the
    sidebar, a swipe on the shown sidebar hides it (`enableShowGesture` / `enableHideGesture`). No
    overshoot.
  - Bottom sheet and bottom-sheet dialogs now run on the tracker (`__attachSheetSwipe` replaces
    `__SheetSwipe` / `__canSwipeSheetFrom`). Closing is the tracker's rule (past half, or a fling), not the
    old fixed thresholds. Touch anywhere on the sheet, including the handle; a mouse drags only the
    handle.

## Consequences

One engine for package 7 (carousel) and later swipeables. Sheets follow the finger from the
threshold point rather than the touch point, as GTK does (no jump at the start). The release
velocity has no effect on the closing curve's speed.
