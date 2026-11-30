// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from libadwaita src/adw-bottom-sheet.c (swipe to close, the CpuiSwipeable side)
// (LGPL-2.1-or-later), used under LGPL-3.0-or-later.

import { __attachSwipeTracker as attachSwipeTracker, __scrollsAlong as scrollsAlong } from 'commonpoint-health-coreui/swipe';
import type { __SwipeStart as SwipeStart } from 'commonpoint-health-coreui/swipe';

/** What a swipeable sheet tells the tracker and hears back from it. */
export interface SheetSwipeHost {
  /** The sheet's height in px: the distance from open to closed. */
  height(): number;
  /** Whether a downward drag from here may move the sheet (open and allowed to close, …). */
  canStart(target: Element | null, start: SwipeStart): boolean;
  /** The sheet's offset in px while it follows the finger; null when the swipe ends. */
  drag(offset: number | null): void;
  /** Released: whether the sheet closes (it was dragged far or fast enough). */
  end(closes: boolean): void;
}

/**
 * adw-bottom-sheet.c as an CpuiSwipeable: a vertical swipe between closed (0)
 * and open (1); the finger moving down closes. Upward drags, and drags on
 * content scrolled away from its top, are left to the page. Shared by
 * CpuiBottomSheet and bottom-sheet dialogs. Browser only; returns a function
 * that detaches it. Internal.
 */
export function attachSheetSwipe(element: HTMLElement, host: SheetSwipeHost, options: { mouse?: boolean } = {}): () => void {
  let progress: number | null = null;
  let height = 1;
  return attachSwipeTracker(element, {
    orientation: 'vertical',
    distance: () => height,
    snapPoints: () => [0, 1],
    progress: () => progress ?? 1,
    cancelProgress: () => 1,
    allowMouseDrag: options.mouse ?? false,
    canStart: (direction, target, start) =>
      direction === -1 && host.canStart(target, start) && !scrollsAlong(target, element, 'y', 1),
    prepare: () => (height = host.height() || 1),
    begin: () => {
      progress = 1;
      host.drag(0);
    },
    update: (p) => {
      progress = p;
      host.drag(Math.max(0, (1 - p) * height));
    },
    end: (_velocity, to) => {
      progress = null;
      host.end(to === 0);
    },
  });
}
