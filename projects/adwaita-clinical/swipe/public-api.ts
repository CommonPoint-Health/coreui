// SPDX-License-Identifier: LGPL-3.0-or-later
// Internal: the swipe tracker shared by swipeable widgets (navigation views, split views, sheets,
// carousel). Not public API.
export {
  SWIPE_BORDER as __SWIPE_BORDER,
  SWIPE_DRAG_THRESHOLD as __SWIPE_DRAG_THRESHOLD,
  SwipeTracker as __SwipeTracker,
  attachSwipeTracker as __attachSwipeTracker,
  scrollsAlong as __scrollsAlong,
  type SwipeDirection as __SwipeDirection,
  type SwipeStart as __SwipeStart,
  type Swipeable as __Swipeable,
} from './swipe-tracker';
