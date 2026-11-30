// SPDX-License-Identifier: LGPL-3.0-or-later
// Ranges of times of day for unavailable times (decision 0051, 0064).

/** Minutes in a day. */
export const DAY_MINUTES = 1440;

/**
 * A range of times of day in minutes since midnight: start inclusive, end
 * exclusive, so 12:00–13:00 leaves 13:00 free. An end before the start wraps
 * past midnight (22:00–02:00) (decision 0051).
 */
export interface CpuiTimeRange {
  start: number;
  end: number;
  /** Why the times are unavailable, shown after "… is unavailable;". */
  reason?: string;
}

interface Block {
  start: number;
  end: number;
  sources: CpuiTimeRange[];
}

/** Minutes folded into one day (0–1439). */
export function wrapMinutes(m: number): number {
  return ((Math.trunc(m) % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
}

/**
 * @internal A set of time ranges: wrapped ranges split at midnight, sorted and
 * merged once, so a lookup is a binary search (decision 0051).
 */
export class __TimeRangeSet {
  private readonly blocks: Block[] = [];

  constructor(ranges: readonly CpuiTimeRange[] = []) {
    const parts: { start: number; end: number; range: CpuiTimeRange }[] = [];
    for (const r of ranges) {
      const s = wrapMinutes(r.start);
      const e = r.end >= DAY_MINUTES ? DAY_MINUTES : wrapMinutes(r.end);
      if (s < e) parts.push({ start: s, end: e, range: r });
      else if (s > e) {
        parts.push({ start: s, end: DAY_MINUTES, range: r });
        if (e > 0) parts.push({ start: 0, end: e, range: r });
      }
      // s === e: an empty range.
    }
    parts.sort((a, b) => a.start - b.start);
    for (const p of parts) {
      const last = this.blocks.at(-1);
      if (last && p.start <= last.end) {
        last.end = Math.max(last.end, p.end);
        if (!last.sources.includes(p.range)) last.sources.push(p.range);
      } else {
        this.blocks.push({ start: p.start, end: p.end, sources: [p.range] });
      }
    }
  }

  get empty(): boolean {
    return this.blocks.length === 0;
  }

  private block(m: number): Block | null {
    let lo = 0;
    let hi = this.blocks.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const b = this.blocks[mid]!;
      if (m < b.start) hi = mid - 1;
      else if (m >= b.end) lo = mid + 1;
      else return b;
    }
    return null;
  }

  /** Whether the time (minutes since midnight) is in the set. */
  has(minutes: number): boolean {
    return this.block(wrapMinutes(minutes)) !== null;
  }

  /** The given range holding this time (for its reason and its own start and end), or null. */
  find(minutes: number): CpuiTimeRange | null {
    const m = wrapMinutes(minutes);
    const b = this.block(m);
    if (!b) return null;
    return b.sources.find((r) => timeRangeContains(r, m)) ?? b.sources[0]!;
  }
}

/** Whether `minutes` lies within `range` (start inclusive, end exclusive, wrapping). */
export function timeRangeContains(range: CpuiTimeRange, minutes: number): boolean {
  const m = wrapMinutes(minutes);
  const s = wrapMinutes(range.start);
  const e = range.end >= DAY_MINUTES ? DAY_MINUTES : wrapMinutes(range.end);
  return s < e ? m >= s && m < e : s > e ? m >= s || m < e : false;
}

/** A time of day as a Date on a fixed day, for Intl. */
function at(minutes: number): Date {
  const m = wrapMinutes(minutes);
  return new Date(2000, 0, 1, Math.floor(m / 60), m % 60);
}

/** Whether the locale writes times with a 12-hour clock (Intl). */
export function uses12Hour(locale: string): boolean {
  const cycle = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hourCycle;
  return cycle === 'h11' || cycle === 'h12';
}

/** A time of day for people, in the locale ("1:00 PM", "13:00"). */
export function formatTime(minutes: number, locale: string, hour12?: boolean): string {
  return new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', hour12 }).format(at(minutes));
}

/** A time range for people ("12:00 – 1:00 PM"); a range past midnight joins its ends. */
export function formatTimeRange(range: CpuiTimeRange, locale: string, hour12?: boolean): string {
  const fmt = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', hour12 });
  const s = wrapMinutes(range.start);
  const e = range.end >= DAY_MINUTES ? DAY_MINUTES : wrapMinutes(range.end);
  if (s < e && e < DAY_MINUTES) return fmt.formatRange(at(s), at(e));
  const start = fmt.format(at(s));
  const end = fmt.format(at(e));
  return $localize`:@@cpui.time-entry.range:${start}:START: – ${end}:END:`;
}
