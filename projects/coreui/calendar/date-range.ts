// SPDX-License-Identifier: LGPL-3.0-or-later
// Ranges of calendar days for unavailable dates and range selection (decision 0051, 0063).
import { startOfDay } from 'date-fns';

/**
 * A range of calendar days, both ends inclusive; one day is a range whose
 * start and end are the same day. Times of day are ignored, so the browser's
 * time zone never moves a range (decision 0051).
 */
export interface CpuiDateRange {
  start: Date;
  end: Date;
  /** Why the days are unavailable, shown after "… is unavailable;" (only for `unavailable`). */
  reason?: string;
}

/** A day as a whole number (days since 1970-01-01 in the calendar, not in any time zone). */
export function dayKey(d: Date): number {
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

/**
 * Whether `day` lies within `range`. Compares whole calendar days, both ends
 * inclusive, with the ends in either order; times of day are ignored, so the
 * browser's time zone never moves the result (decision 0051).
 */
export function rangeContains(range: CpuiDateRange, day: Date): boolean {
  const k = dayKey(day);
  const a = dayKey(range.start);
  const b = dayKey(range.end);
  return k >= Math.min(a, b) && k <= Math.max(a, b);
}

/** A range with its ends in order and at midnight. */
export function normalizeRange(range: CpuiDateRange): CpuiDateRange {
  const a = startOfDay(range.start);
  const b = startOfDay(range.end);
  return a.getTime() <= b.getTime() ? { ...range, start: a, end: b } : { ...range, start: b, end: a };
}

interface Block {
  start: number;
  end: number;
  sources: CpuiDateRange[];
}

/**
 * @internal A set of day ranges, sorted and merged once (overlapping or
 * touching ranges become one block), so a lookup is a binary search
 * (decision 0051). The original ranges are kept for their reasons.
 */
export class __DateRangeSet {
  private readonly blocks: Block[] = [];

  constructor(ranges: readonly CpuiDateRange[] = []) {
    const keyed = ranges
      .map((r) => {
        const a = dayKey(r.start);
        const b = dayKey(r.end);
        return { start: Math.min(a, b), end: Math.max(a, b), range: r };
      })
      .sort((x, y) => x.start - y.start);
    for (const r of keyed) {
      const last = this.blocks.at(-1);
      if (last && r.start <= last.end + 1) {
        last.end = Math.max(last.end, r.end);
        last.sources.push(r.range);
      } else {
        this.blocks.push({ start: r.start, end: r.end, sources: [r.range] });
      }
    }
  }

  get empty(): boolean {
    return this.blocks.length === 0;
  }

  private block(key: number): Block | null {
    let lo = 0;
    let hi = this.blocks.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const b = this.blocks[mid]!;
      if (key < b.start) hi = mid - 1;
      else if (key > b.end) lo = mid + 1;
      else return b;
    }
    return null;
  }

  /** Whether the day is in the set. */
  has(day: Date): boolean {
    return this.block(dayKey(day)) !== null;
  }

  /** The range given for this day (the first that holds it, for its reason), or null. */
  find(day: Date): CpuiDateRange | null {
    const b = this.block(dayKey(day));
    if (!b) return null;
    return b.sources.find((r) => rangeContains(r, day)) ?? b.sources[0]!;
  }
}
