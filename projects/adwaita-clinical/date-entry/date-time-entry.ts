// SPDX-License-Identifier: LGPL-3.0-or-later
// HTML's <input type="datetime-local"> as a toolkit control, built from AdwDateEntry and
// AdwTimeEntry (decision 0051, 0065).
import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  linkedSignal,
  model,
  output,
  numberAttribute,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  AbstractControl,
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { TZDate } from '@date-fns/tz';
import { startOfDay } from 'date-fns';
import { ADW_OVERRIDABLE, __uniqueId as uniqueId, type AdwOverridable, type StatusVariant, __loadStyles } from 'adwaita-clinical';
import { AdwBadge } from 'adwaita-clinical/badge';
import { __dayKey as dayKey, type AdwDateRange } from 'adwaita-clinical/calendar';
import { AdwTimeEntry, type AdwTimeOverride, type AdwTimeRange, type TimeHourCycle } from 'adwaita-clinical/time-entry';
import { AdwDateEntry } from './date-entry';
import type { AdwDateErrors, AdwDateOverride } from './date-format';
import { __AdwDateEntryStyles } from './date-entry-styles';

/** A range of date-times: start inclusive, end exclusive (decision 0051). */
export interface AdwDateTimeRange {
  start: Date;
  end: Date;
  /** Why the times are unavailable, shown after "… is unavailable;". */
  reason?: string;
}

/** The errors the date-time entry reports, each with a message for people. */
export interface AdwDateTimeErrors extends AdwDateErrors {
  adwDateTimeIncomplete?: { missing: 'date' | 'time'; message: string };
  adwDateTimeMin?: { min: Date; message: string };
  adwDateTimeMax?: { max: Date; message: string };
  adwDateTimeUnavailable?: { range: AdwDateTimeRange; message: string };
  adwTimeUnavailable?: { range: AdwTimeRange; message: string };
}

/**
 * What a date-time entry with `allowOverride` overrides (decision 0070): an
 * unavailable day, an unavailable time of day, and / or an unavailable
 * date-time range. At least one is set.
 */
export interface AdwDateTimeOverride {
  date: AdwDateOverride | null;
  time: AdwTimeOverride | null;
  range: { range: AdwDateTimeRange; message: string } | null;
}

const DAY = 1440;

/** The wall-clock day and minutes of an instant, in `zone` or the browser's zone. */
export function wallClock(instant: Date, zone: string | null): { day: Date; minutes: number } {
  const z = zone ? new TZDate(instant.getTime(), zone) : instant;
  return { day: new Date(z.getFullYear(), z.getMonth(), z.getDate()), minutes: z.getHours() * 60 + z.getMinutes() };
}

/** The instant of a wall-clock day and time in `zone` or the browser's zone. */
export function instantOf(day: Date, minutes: number, zone: string | null): Date {
  const [y, m, d, h, mi] = [day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(minutes / 60), minutes % 60];
  return zone ? new Date(new TZDate(y, m, d, h, mi, zone).getTime()) : new Date(y, m, d, h, mi);
}

/** A local Date for a day number (see `dayKey`). */
function dayOf(key: number): Date {
  const u = new Date(key * 86_400_000);
  return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate());
}

interface WallBlock {
  start: number;
  end: number;
  source: AdwDateTimeRange;
}

/** Date-time ranges as wall-clock minutes (day number × 1440 + minutes), sorted and merged. */
function wallBlocks(ranges: readonly AdwDateTimeRange[], zone: string | null): WallBlock[] {
  const key = (d: Date) => {
    const w = wallClock(d, zone);
    return dayKey(w.day) * DAY + w.minutes;
  };
  const parts = ranges
    .map((r) => ({ start: key(r.start), end: key(r.end), source: r }))
    .filter((p) => p.end > p.start)
    .sort((a, b) => a.start - b.start);
  const out: WallBlock[] = [];
  for (const p of parts) {
    const last = out.at(-1);
    if (last && p.start <= last.end) last.end = Math.max(last.end, p.end);
    else out.push({ ...p });
  }
  return out;
}

/** The errors an override clears. */
const OVERRIDABLE_ERRORS = new Set<string>(['adwDateUnavailable', 'adwTimeUnavailable', 'adwDateTimeUnavailable']);

const DATE = $localize`:@@adw.date-time-entry.date:Date`;
const TIME = $localize`:@@adw.date-time-entry.time:Time`;

/**
 * A date and a time of day together (HTML `datetime-local`), built from
 * `adw-date-entry` and `adw-time-entry` (AdwDateTimeEntry, decision 0051).
 * Value: a `Date`, or null until both are set.
 *
 * ```html
 * <adw-date-time-entry aria-label="Procedure start" timeZone="America/Los_Angeles"
 *                      [unavailableDates]="closedDays" [unavailable]="surgeries" [(value)]="start" />
 * ```
 *
 * Without `timeZone` the value is the wall-clock time in the browser's zone,
 * as `datetime-local`. With it (an IANA name, through `@date-fns/tz`) the
 * entries show the time in that zone and the value is the matching instant;
 * the zone's abbreviation is shown beside the time, and when
 * `facilityTimeZone` differs, in the warning colour with the time in the
 * facility's zone below. `unavailable` (`AdwDateTimeRange[]`, end exclusive):
 * days it covers completely are disabled in the calendar, partly covered days
 * disable those times in the list. `unavailableDates` and `unavailableTimes`
 * add whole days and daily times (weekends, nights). `min` / `max` are
 * instants. Errors (each with a `message`): the date entry's, `adwTimeUnavailable`,
 * `adwDateTimeUnavailable`, `adwDateTimeMin`, `adwDateTimeMax`,
 * `adwDateTimeIncomplete`. Angular forms.
 *
 * With `allowOverride` (decision 0070) unavailable days, times and ranges can
 * be chosen anyway. They are errors first; in an `adw-form-field` the message
 * offers an "Override" link (outside one, call `confirmOverride()`), which
 * confirms every part. Then the date or time entry turns `warning` (yellow),
 * and `override()` / `(overrideChange)` say what was overridden. A new value
 * needs a new confirmation. `min` and `max` stay hard limits.
 */
@Component({
  selector: 'adw-date-time-entry',
  exportAs: 'adwDateTimeEntry',
  imports: [AdwDateEntry, AdwTimeEntry, AdwBadge],
  template: `
    <div
      class="date-time-group"
      role="group"
      data-ac-field-target
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledby()"
      [attr.aria-describedby]="describedby()"
    >
      <adw-date-entry
        [aria-label]="dateLabel"
        [value]="date()"
        [min]="minDay()"
        [max]="maxDay()"
        [unavailable]="calendarUnavailable()"
        [allowOverride]="allowOverride()"
        [today]="todayInZone()"
        [disabled]="isDisabled()"
        [readonly]="readonly()"
        [invalid]="dateInvalid()"
        [variant]="variant()"
        (valueChange)="onDate($event)"
      />
      <adw-time-entry
        [aria-label]="timeLabel"
        [value]="time()"
        [step]="step()"
        [hourCycle]="hourCycle()"
        [unavailable]="timeUnavailable()"
        [allowOverride]="allowOverride()"
        [disabled]="isDisabled()"
        [readonly]="readonly()"
        [invalid]="timeInvalid()"
        [variant]="variant()"
        (valueChange)="onTime($event)"
      />
      @if (zoneName(); as zone) {
        <adw-badge [variant]="zoneDiffers() ? 'warning' : 'neutral'" [attr.title]="timeZone()">{{ zone }}</adw-badge>
      }
    </div>
    @if (facilityTime(); as text) {
      <p class="facility-time" [id]="facilityId">{{ text }}</p>
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwDateTimeEntry), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => AdwDateTimeEntry), multi: true },
    { provide: ADW_OVERRIDABLE, useExisting: forwardRef(() => AdwDateTimeEntry) },
  ],
  host: {
    class: 'adw-date-time-entry',
    '[class.disabled]': 'isDisabled()',
    '[class.overridden]': 'overridden()',
  },
})
export class AdwDateTimeEntry implements ControlValueAccessor, Validator, AdwOverridable {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwDateEntryStyles);
  private readonly locale = inject(LOCALE_ID);

  /** The chosen date and time, or null. */
  readonly value = model<Date | null>(null);
  /** The zone the date and time are in (IANA name); by default the browser's. */
  readonly timeZone = input<string | null>(null);
  /** The facility's zone: when `timeZone` differs, its time is shown below. */
  readonly facilityTimeZone = input<string | null>(null);
  readonly min = input<Date | null>(null);
  readonly max = input<Date | null>(null);
  /** Date-times that can't be chosen: start inclusive, end exclusive (decision 0051). */
  readonly unavailable = input<readonly AdwDateTimeRange[]>([]);
  /** Whole days that can't be chosen (weekends, holidays). */
  readonly unavailableDates = input<readonly AdwDateRange[]>([]);
  /** Times that can't be chosen on any day (nights), end exclusive, wrapping. */
  readonly unavailableTimes = input<readonly AdwTimeRange[]>([]);
  /**
   * Lets the user choose unavailable days, times and ranges anyway (decision
   * 0070). Set it only where overriding is allowed; the override is reported.
   */
  readonly allowOverride = input(false, { transform: booleanAttribute });
  /** Minutes the time's arrows step by. */
  readonly step = input(1, { transform: numberAttribute });
  readonly hourCycle = input<TimeHourCycle>('auto');
  readonly today = input<Date | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  /**
   * A status colour (decision 0068), e.g. `warning` for a value outside the
   * reference range. A failed validation shows `error` instead. Say what the
   * status means in the field's hint; colour alone does not (WCAG 1.4.1).
   */
  readonly variant = input<StatusVariant | null>(null);
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
  readonly ariaDescribedby = input<string | null>(null, { alias: 'aria-describedby' });
  /** Emitted when the value starts, changes or stops overriding (null when it stops). */
  readonly overrideChange = output<AdwDateTimeOverride | null>();

  protected readonly dateLabel = DATE;
  protected readonly timeLabel = TIME;
  protected readonly facilityId = uniqueId('adw-date-time-facility');

  private readonly dateEntry = viewChild.required(AdwDateEntry);
  private readonly timeEntry = viewChild.required(AdwTimeEntry);

  private readonly wall = computed(() => {
    const v = this.value();
    return v ? wallClock(v, this.timeZone()) : null;
  });
  /** The date part (wall clock in the zone); kept while the time is still empty. */
  protected readonly date = linkedSignal<Date | null>(() => this.wall()?.day ?? null);
  protected readonly time = linkedSignal<number | null>(() => this.wall()?.minutes ?? null);

  protected readonly todayInZone = computed(() => {
    const today = this.today();
    if (today) return today;
    const zone = this.timeZone();
    return zone ? wallClock(new Date(), zone).day : null;
  });
  protected readonly minDay = computed(() => {
    const min = this.min();
    return min ? wallClock(min, this.timeZone()).day : null;
  });
  protected readonly maxDay = computed(() => {
    const max = this.max();
    return max ? wallClock(max, this.timeZone()).day : null;
  });

  private readonly blocks = computed(() => wallBlocks(this.unavailable(), this.timeZone()));

  /** The calendar's unavailable days: the given days and the days the ranges cover completely. */
  protected readonly calendarUnavailable = computed<AdwDateRange[]>(() => {
    const out: AdwDateRange[] = [...this.unavailableDates()];
    for (const b of this.blocks()) {
      const first = Math.ceil(b.start / DAY);
      const last = Math.floor(b.end / DAY) - 1;
      if (first <= last) out.push({ start: dayOf(first), end: dayOf(last), reason: b.source.reason });
    }
    return out;
  });

  /** The time list's unavailable times: the daily ones and the ranges' times on the chosen day. */
  protected readonly timeUnavailable = computed<AdwTimeRange[]>(() => {
    const out: AdwTimeRange[] = [...this.unavailableTimes()];
    const date = this.date();
    if (!date) return out;
    const k = dayKey(date) * DAY;
    for (const b of this.blocks()) {
      const s = Math.max(b.start, k);
      const e = Math.min(b.end, k + DAY);
      if (s < e) out.push({ start: s - k, end: e - k, reason: b.source.reason });
    }
    return out;
  });

  protected readonly zoneName = computed(() => {
    const zone = this.timeZone();
    if (!zone) return null;
    const parts = new Intl.DateTimeFormat(this.locale, { timeZone: zone, timeZoneName: 'short' }).formatToParts(this.value() ?? new Date());
    return parts.find((p) => p.type === 'timeZoneName')?.value ?? zone;
  });
  protected readonly zoneDiffers = computed(() => {
    const facility = this.facilityTimeZone();
    const zone = this.timeZone();
    return !!facility && !!zone && facility !== zone;
  });
  /** "8:45 AM facility time", when the zone isn't the facility's. */
  protected readonly facilityTime = computed(() => {
    const v = this.value();
    const facility = this.facilityTimeZone();
    if (!v || !facility || !this.zoneDiffers()) return null;
    const time = new Intl.DateTimeFormat(this.locale, { timeZone: facility, hour: 'numeric', minute: '2-digit', hourCycle: this.hourCycle() === 'auto' ? undefined : this.hourCycle() === '12' ? 'h12' : 'h23' }).format(v);
    return $localize`:@@adw.date-time-entry.facility-time:${time}:TIME: facility time`;
  });
  protected readonly describedby = computed(() => {
    const ids = [this.ariaDescribedby(), this.facilityTime() ? this.facilityId : null].filter(Boolean);
    return ids.length ? ids.join(' ') : null;
  });

  /** Text typed in the date entry that is no date, min / max days, unavailable days. */
  private readonly dateErrors = signal<AdwDateErrors | null>(null);
  private readonly timeErrors = signal<AdwDateTimeErrors | null>(null);
  private readonly dateOverride = signal<AdwDateOverride | null>(null);
  private readonly timeOverride = signal<AdwTimeOverride | null>(null);

  /** The unavailable range holding the value, with its message, or null. */
  private readonly rangeCheck = computed(() => {
    const v = this.value();
    if (!v) return null;
    const range = this.unavailable().find((r) => v.getTime() >= r.start.getTime() && v.getTime() < r.end.getTime());
    if (!range) return null;
    const fmt = new Intl.DateTimeFormat(this.locale, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZone: this.timeZone() ?? undefined,
    });
    const text = fmt.formatRange(range.start, range.end);
    const reason = range.reason;
    const message = reason
      ? $localize`:@@adw.date-time-entry.unavailable-reason:${text}:RANGE: is unavailable; ${reason}:REASON:`
      : $localize`:@@adw.date-time-entry.unavailable:${text}:RANGE: is unavailable`;
    return { range, message };
  });

  /** The entry's errors, or null. */
  readonly errors = computed<AdwDateTimeErrors | null>(() => {
    const dateErrors = this.dateErrors();
    if (dateErrors) return dateErrors;
    const date = this.date();
    const time = this.time();
    if ((date === null) !== (time === null)) {
      const missing = date === null ? 'date' : 'time';
      const message =
        missing === 'date'
          ? $localize`:@@adw.date-time-entry.missing-date:Enter a date`
          : $localize`:@@adw.date-time-entry.missing-time:Enter a time`;
      return { adwDateTimeIncomplete: { missing, message } };
    }
    const v = this.value();
    if (!v) return null;
    const fmt = new Intl.DateTimeFormat(this.locale, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZone: this.timeZone() ?? undefined,
    });
    const min = this.min();
    if (min && v.getTime() < min.getTime()) {
      const text = fmt.format(min);
      return { adwDateTimeMin: { min, message: $localize`:@@adw.date-time-entry.min:Choose a time on or after ${text}:DATE_TIME:` } };
    }
    const max = this.max();
    if (max && v.getTime() > max.getTime()) {
      const text = fmt.format(max);
      return { adwDateTimeMax: { max, message: $localize`:@@adw.date-time-entry.max:Choose a time on or before ${text}:DATE_TIME:` } };
    }
    const unavailable = this.rangeCheck();
    if (unavailable && !this.rangeOverridden()) return { adwDateTimeUnavailable: unavailable };
    return this.timeErrors();
  });

  /** The instant whose unavailable range the user confirmed overriding, or null. */
  private readonly confirmedInstant = signal<number | null>(null);
  private readonly rangeOverridden = computed(
    () => this.allowOverride() && !!this.rangeCheck() && this.value()?.getTime() === this.confirmedInstant(),
  );

  /** What the value overrides, once confirmed (with `allowOverride`); else null. */
  readonly override = computed<AdwDateTimeOverride | null>(() => {
    if (!this.allowOverride()) return null;
    const o = {
      date: this.dateOverride(),
      time: this.timeOverride(),
      range: this.rangeOverridden() ? this.rangeCheck() : null,
    };
    return o.date || o.time || o.range ? o : null;
  });
  /** Whether the value overrides an unavailable day, time or range (confirmed). */
  readonly overridden = computed(() => this.override() !== null);
  /** The error's message while every error can be overridden; else null. */
  readonly overrideNeeded = computed(() => {
    const e = this.errors();
    if (!this.allowOverride() || !e) return null;
    const keys = Object.keys(e) as (keyof AdwDateTimeErrors)[];
    if (!keys.every((k) => OVERRIDABLE_ERRORS.has(k))) return null;
    return (e[keys[0]!] as { message: string }).message;
  });
  readonly overrideMessage = computed(() => {
    const o = this.override();
    return o ? [o.date?.message, o.time?.message, o.range?.message].filter(Boolean).join('; ') : null;
  });

  /** Confirms the override of every unavailable part of the value (with `allowOverride`). */
  confirmOverride(): void {
    if (!this.allowOverride()) return;
    this.dateEntry().confirmOverride();
    this.timeEntry().confirmOverride();
    if (this.rangeCheck()) this.confirmedInstant.set(this.value()?.getTime() ?? null);
    this.onValidatorChange();
  }

  /** Takes every confirmation back: the unavailable parts are errors again. */
  cancelOverride(): void {
    this.dateEntry().cancelOverride();
    this.timeEntry().cancelOverride();
    this.confirmedInstant.set(null);
    this.onValidatorChange();
  }

  /** The date entry draws the error when the date is at fault, the time entry otherwise. */
  protected readonly dateInvalid = computed(() => {
    const e = this.errors();
    return !!e && (!!this.dateErrors() || e.adwDateTimeIncomplete?.missing === 'date');
  });
  protected readonly timeInvalid = computed(() => {
    const e = this.errors();
    return this.invalid() || (!!e && !this.dateInvalid());
  });

  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  private onChange: (value: Date | null) => void = () => {};
  private onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  constructor() {
    // The children's own checks, read after they update.
    effect(() => {
      const dateErrors = this.dateEntry().errors();
      const timeErrors = this.timeEntry().errors();
      const dateOverride = this.dateEntry().override();
      const timeOverride = this.timeEntry().override();
      untracked(() => {
        this.dateErrors.set(dateErrors);
        this.timeErrors.set(timeErrors as AdwDateTimeErrors | null);
        this.dateOverride.set(dateOverride);
        this.timeOverride.set(timeOverride);
        this.onValidatorChange();
      });
    });
    effect(() => {
      this.min();
      this.max();
      this.blocks();
      this.unavailableDates();
      this.unavailableTimes();
      this.allowOverride();
      untracked(() => this.onValidatorChange());
    });
    // Reports the override as it starts, changes or stops.
    let last = '';
    effect(() => {
      const o = this.override();
      const key = o ? [o.date?.message, o.time?.message, o.range?.message].join('|') : '';
      if (key === last) return;
      last = key;
      untracked(() => this.overrideChange.emit(o));
    });
  }

  protected onDate(date: Date | null): void {
    this.update(date, this.time());
    this.onTouched();
  }

  protected onTime(minutes: number | null): void {
    this.update(this.date(), minutes);
    this.onTouched();
  }

  private update(date: Date | null, minutes: number | null): void {
    const next = date && minutes !== null ? instantOf(date, minutes, this.timeZone()) : null;
    const changed = (next?.getTime() ?? null) !== (this.value()?.getTime() ?? null);
    if (changed) this.value.set(next);
    // After the value (setting it resets the linked parts) and before forms validate.
    this.date.set(date ? startOfDay(date) : null);
    this.time.set(minutes);
    if (changed) this.onChange(next);
    else this.onValidatorChange();
  }

  /** Focuses the date. */
  focus(): void {
    this.dateEntry().focus();
  }

  writeValue(value: Date | null): void {
    this.value.set(value ?? null);
  }

  registerOnChange(fn: (value: Date | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }

  validate(_control: AbstractControl): ValidationErrors | null {
    return this.errors() as ValidationErrors | null;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }
}
