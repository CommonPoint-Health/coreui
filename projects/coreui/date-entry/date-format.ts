// SPDX-License-Identifier: LGPL-3.0-or-later
// Typing, showing and checking calendar dates in the locale's numeric form (decision 0065).
import { isAfter, isBefore, startOfDay } from 'date-fns';
import { __DateRangeSet, type CpuiDateRange } from 'commonpoint-health-coreui/calendar';

type DatePart = 'day' | 'month' | 'year';

/** The locale's numeric date: part order and separator (Intl), e.g. month, day, year with "/". */
export interface DatePattern {
  order: DatePart[];
  separator: string;
}

const NUMERIC: Intl.DateTimeFormatOptions = { year: 'numeric', month: '2-digit', day: '2-digit' };

export function datePattern(locale: string): DatePattern {
  const parts = new Intl.DateTimeFormat(locale, NUMERIC).formatToParts(new Date(2026, 11, 9));
  const order = parts.filter((p) => p.type === 'day' || p.type === 'month' || p.type === 'year').map((p) => p.type as DatePart);
  // Direction marks (Arabic) are not part of what people type.
  const separator = (parts.find((p) => p.type === 'literal')?.value ?? '/').replace(/[‎‏؜]/g, '').trim() || '/';
  return { order, separator };
}

/** A date in the locale's numeric form ("12/09/2026", "09.12.2026"), digits as the locale writes them. */
export function formatDate(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, NUMERIC).format(date);
}

/** The placeholder for typing a date ("MM/DD/YYYY"). */
export function datePlaceholder(locale: string): string {
  const letters: Record<DatePart, string> = {
    day: $localize`:@@cpui.date-entry.day-letters:DD`,
    month: $localize`:@@cpui.date-entry.month-letters:MM`,
    year: $localize`:@@cpui.date-entry.year-letters:YYYY`,
  };
  const { order, separator } = datePattern(locale);
  return order.map((p) => letters[p]).join(separator);
}

/** Text with every decimal digit as ASCII (Arabic-Indic and Eastern Arabic-Indic digits too). */
function asciiDigits(text: string): string {
  return text.replace(/[٠-٩۰-۹]/g, (d) => {
    const c = d.charCodeAt(0);
    return String(c >= 0x6f0 ? c - 0x6f0 : c - 0x660);
  });
}

/**
 * A typed date in the locale's order with any separator ("12/9/2026",
 * "12-09-26"); ISO "2026-12-09" too. Two-digit years are 2000–2099. Null when
 * the text is no real date.
 */
export function parseDate(text: string, locale: string): Date | null {
  const groups = asciiDigits(text).match(/\d+/g);
  if (!groups || groups.length !== 3) return null;
  let y: number;
  let m: number;
  let d: number;
  if (groups[0]!.length === 4) {
    [y, m, d] = groups.map(Number) as [number, number, number];
  } else {
    const { order } = datePattern(locale);
    const at = (part: DatePart) => Number(groups[order.indexOf(part)]);
    y = at('year');
    m = at('month');
    d = at('day');
    if (groups[order.indexOf('year')]!.length <= 2) y += 2000;
  }
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1000 || y > 9999) return null;
  const date = new Date(y, m - 1, d);
  return date.getMonth() === m - 1 && date.getDate() === d ? date : null;
}

/** A date for messages: "Dec 25, 2026", or "Dec 25" without the year. */
export function formatShortDate(date: Date, locale: string, withYear = true): string {
  return new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', year: withYear ? 'numeric' : undefined }).format(date);
}

/** The errors the date entries report, each with a message for people. */
export interface CpuiDateErrors {
  cpuiDateParse?: { text: string; message: string };
  cpuiDateMin?: { min: Date; message: string };
  cpuiDateMax?: { max: Date; message: string };
  cpuiDateUnavailable?: { date: Date; range: CpuiDateRange; message: string };
}

/**
 * An unavailable day the user chose anyway, in an entry with `allowOverride`
 * (decision 0070): the day, the unavailable range that holds it, and the
 * message that would otherwise have been the error.
 */
export type CpuiDateOverride = NonNullable<CpuiDateErrors['cpuiDateUnavailable']>;

/** The message for text that is no date. */
export function parseError(text: string, locale: string): CpuiDateErrors {
  const pattern = datePlaceholder(locale);
  return { cpuiDateParse: { text, message: $localize`:@@cpui.date-entry.parse:Enter a date as ${pattern}:PATTERN:` } };
}

/** Checks a date against min, max and unavailable days; null when it is fine (or empty). */
export function validateDate(
  date: Date | null,
  rules: { min?: Date | null; max?: Date | null; unavailable?: __DateRangeSet },
  locale: string,
): CpuiDateErrors | null {
  if (!date) return null;
  const { min, max, unavailable } = rules;
  if (min && isBefore(startOfDay(date), startOfDay(min))) {
    const text = formatShortDate(min, locale);
    return { cpuiDateMin: { min, message: $localize`:@@cpui.date-entry.min:Choose a date on or after ${text}:DATE:` } };
  }
  if (max && isAfter(startOfDay(date), startOfDay(max))) {
    const text = formatShortDate(max, locale);
    return { cpuiDateMax: { max, message: $localize`:@@cpui.date-entry.max:Choose a date on or before ${text}:DATE:` } };
  }
  const range = unavailable?.find(date);
  if (range) {
    const text = formatShortDate(date, locale, false);
    const reason = range.reason;
    const message = reason
      ? $localize`:@@cpui.date-entry.unavailable-reason:${text}:DATE: is unavailable; ${reason}:REASON:`
      : $localize`:@@cpui.date-entry.unavailable:${text}:DATE: is unavailable`;
    return { cpuiDateUnavailable: { date, range, message } };
  }
  return null;
}
