// SPDX-License-Identifier: LGPL-3.0-or-later
export { AdwBottomSheet, AdwBottomSheetBar, AdwBottomSheetSheet } from './bottom-sheet';

// Internal: swipe to close, shared with bottom-sheet dialogs. Not public API.
export {
  SHEET_CLOSE_DISTANCE as ɵSHEET_CLOSE_DISTANCE,
  SHEET_CLOSE_VELOCITY as ɵSHEET_CLOSE_VELOCITY,
  SheetSwipe as ɵSheetSwipe,
  canSwipeSheetFrom as ɵcanSwipeSheetFrom,
} from './sheet-swipe';
