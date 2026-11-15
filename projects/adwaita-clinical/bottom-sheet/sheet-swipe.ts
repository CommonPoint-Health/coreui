// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-bottom-sheet.c (swipe to close) and src/adw-swipe-tracker.c
// (LGPL-2.1-or-later), used under LGPL-3.0-or-later.

/** A release this far down (share of the sheet's height) or this fast (px/ms) closes the sheet. */
export const SHEET_CLOSE_DISTANCE = 0.5;
export const SHEET_CLOSE_VELOCITY = 0.5;

/**
 * Follows a downward drag of a bottom sheet: the offset to show and, on
 * release, whether it closes. Only downwards (libadwaita's upward overshoot is
 * not ported). Shared by AdwBottomSheet's drag handle and bottom-sheet
 * dialogs. Internal.
 */
export class SheetSwipe {
  private readonly startY: number;
  private lastY: number;
  private lastTime: number;
  private velocity = 0;

  constructor(y: number, time: number) {
    this.startY = y;
    this.lastY = y;
    this.lastTime = time;
  }

  /** The pointer moved: returns the sheet's offset in px (≥ 0). */
  move(y: number, time: number): number {
    const dt = time - this.lastTime;
    if (dt > 0) this.velocity = (y - this.lastY) / dt;
    this.lastY = y;
    this.lastTime = time;
    return this.offset;
  }

  get offset(): number {
    return Math.max(0, this.lastY - this.startY);
  }

  /** Released: whether the sheet closes, given its height in px. */
  closes(sheetHeight: number): boolean {
    const offset = this.offset;
    return offset / (sheetHeight || 1) >= SHEET_CLOSE_DISTANCE || (offset > 0 && this.velocity >= SHEET_CLOSE_VELOCITY);
  }
}

/**
 * Whether a downward touch drag starting at `target` may move the sheet instead
 * of scrolling: no scrolled element between it and the sheet is away from its
 * top (adw-swipe-tracker.c leaves the drag to a scrolled window that can scroll). Internal.
 */
export function canSwipeSheetFrom(target: EventTarget | null, sheet: HTMLElement): boolean {
  let el = target instanceof Element ? target : null;
  while (el && el !== sheet.parentElement) {
    if (el.scrollTop > 0) return false;
    if (el === sheet) break;
    el = el.parentElement;
  }
  return true;
}
