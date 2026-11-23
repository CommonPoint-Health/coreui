// SPDX-License-Identifier: LGPL-3.0-or-later
export { AdwBottomSheet, AdwBottomSheetBar, AdwBottomSheetSheet } from './bottom-sheet';

// Internal: swipe to close, shared with bottom-sheet dialogs. Not public API.
export { attachSheetSwipe as __attachSheetSwipe, type SheetSwipeHost as __SheetSwipeHost } from './sheet-swipe';
