// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkcalendar.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  LOCALE_ID,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  DestroyRef,
  type OnInit,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Directionality } from '@angular/cdk/bidi';
import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  differenceInCalendarMonths,
  endOfWeek,
  getISOWeek,
  isAfter,
  isBefore,
  isSameDay,
  isSameMonth,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { AdwIcon } from 'adwaita-clinical/icon';
import { __uniqueId as uniqueId, __trackInvalid } from 'adwaita-clinical';
import { __DateRangeSet, dayKey, normalizeRange, type AdwDateRange } from './date-range';

/** What clicking days chooses: one day, or a range of days (decision 0063). */
export type CalendarSelection = 'single' | 'range';

type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/**
 * The locale's first day of the week (0 = Sunday), from Intl.Locale week
 * info; Monday when the browser does not know (CLAUDE.md §9: Intl for locale data).
 */
export function weekStartFor(locale: string): Weekday {
  try {
    const l = new Intl.Locale(locale) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    const info = l.getWeekInfo?.() ?? l.weekInfo;
    if (info) return (info.firstDay % 7) as Weekday; // Intl: 1 = Monday … 7 = Sunday
  } catch {
    // Unknown locale: fall through.
  }
  return 1;
}

const PREV_MONTH = $localize`:@@adw.calendar.previous-month:Previous Month`;
const NEXT_MONTH = $localize`:@@adw.calendar.next-month:Next Month`;
const PREV_YEAR = $localize`:@@adw.calendar.previous-year:Previous Year`;
const NEXT_YEAR = $localize`:@@adw.calendar.next-year:Next Year`;
const WEEK = $localize`:@@adw.calendar.week:Week`;

interface Day {
  date: Date;
  label: string;
  /** Full date for screen readers. */
  name: string;
  otherMonth: boolean;
  /** A neighbouring month's day left empty (several months shown). */
  blank: boolean;
  today: boolean;
  /** Outside min / max: not reachable by keys either. */
  disabled: boolean;
  /** In `unavailable`: reachable by keys, not choosable (decision 0051). */
  unavailable: boolean;
  marked: boolean;
}

interface MonthView {
  date: Date;
  heading: string;
  headingId: string;
  weeks: { number: number; days: Day[] }[];
}

/** Most months shown side by side. */
const MAX_MONTHS = 3;

/**
 * A month calendar to choose a day (GtkCalendar; APG Date Picker Dialog's
 * grid).
 *
 * ```html
 * <adw-calendar [(value)]="appointment" [min]="today" [markedDays]="clinicDays" />
 * ```
 *
 * The header steps months and years; the grid shows the locale's weekdays
 * (Intl) starting on its first day of the week. One tab stop in the grid:
 * arrows move by day / week (mirrored in RTL), Home / End to the start / end
 * of the week, Page Up / Down by month, Shift+Page Up / Down by year; Enter or
 * Space chooses (a click too). Days of the neighbouring months are dimmed and
 * still choosable (GTK). Dates are local calendar days (midnight); time zones
 * are the app's concern (CLAUDE.md §9). Angular forms.
 *
 * `unavailable` days (ranges, decision 0051) are drawn disabled and struck
 * through; arrows still reach them, but they can't be chosen, unless
 * `allowUnavailable` is set (an override, decision 0070): then they can be
 * chosen and their name says they are unavailable. `selection="range"`
 * chooses `[(range)]` with two clicks (start, then end; a day before the start
 * starts again); the ends are filled and the days between take the selected-row
 * tint. `months="2"` shows months side by side, each with its own heading.
 */
@Component({
  selector: 'adw-calendar',
  exportAs: 'adwCalendar',
  imports: [AdwIcon, NgTemplateOutlet],
  styleUrl: './calendar.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwCalendar), multi: true }],
  host: {
    class: 'adw-calendar view',
    role: 'group',
    '[attr.aria-labelledby]': 'labelledby()',
    '[attr.aria-invalid]': 'invalid() ? "true" : null',
    '[class.range]': "selection() === 'range'",
    '[class.multi-month]': 'monthCount() > 1',
    '[class.disabled]': 'isDisabled()',
  },
  template: `
    @if (monthCount() === 1) {
      @if (showHeading()) {
      <div class="header">
        <button type="button" class="adw-calendar-arrow" [attr.aria-label]="prevMonth" [attr.title]="prevMonth" [disabled]="isDisabled()" (click)="shift(-1, 'month')">
          <adw-icon name="pan-start-symbolic" />
        </button>
        <span class="month" aria-hidden="true">{{ monthName() }}</span>
        <button type="button" class="adw-calendar-arrow next-month" [attr.aria-label]="nextMonth" [attr.title]="nextMonth" [disabled]="isDisabled()" (click)="shift(1, 'month')">
          <adw-icon name="pan-end-symbolic" />
        </button>
        <button type="button" class="adw-calendar-arrow" [attr.aria-label]="prevYear" [attr.title]="prevYear" [disabled]="isDisabled()" (click)="shift(-1, 'year')">
          <adw-icon name="pan-start-symbolic" />
        </button>
        <span class="year" aria-hidden="true">{{ yearName() }}</span>
        <button type="button" class="adw-calendar-arrow" [attr.aria-label]="nextYear" [attr.title]="nextYear" [disabled]="isDisabled()" (click)="shift(1, 'year')">
          <adw-icon name="pan-end-symbolic" />
        </button>
      </div>
      }
      <!-- Names the grid even without the heading (GtkCalendar:show-heading only hides the header box). -->
      <h2 class="visually-hidden" [id]="shown()[0].headingId" aria-live="polite">{{ shown()[0].heading }}</h2>
      <ng-container [ngTemplateOutlet]="grid" [ngTemplateOutletContext]="{ $implicit: shown()[0] }" />
    } @else {
      <div class="months">
        @for (m of shown(); track m.headingId; let first = $first, last = $last) {
          <div class="month-view">
            <div class="month-header">
              @if (first) {
                <button type="button" class="adw-calendar-arrow" [attr.aria-label]="prevMonth" [attr.title]="prevMonth" [disabled]="isDisabled()" (click)="shift(-1, 'month')">
                  <adw-icon name="pan-start-symbolic" />
                </button>
              } @else {
                <span class="arrow-space"></span>
              }
              <h2 class="month-title" [id]="m.headingId" aria-live="polite">{{ m.heading }}</h2>
              @if (last) {
                <button type="button" class="adw-calendar-arrow" [attr.aria-label]="nextMonth" [attr.title]="nextMonth" [disabled]="isDisabled()" (click)="shift(1, 'month')">
                  <adw-icon name="pan-end-symbolic" />
                </button>
              } @else {
                <span class="arrow-space"></span>
              }
            </div>
            <ng-container [ngTemplateOutlet]="grid" [ngTemplateOutletContext]="{ $implicit: m }" />
          </div>
        }
      </div>
    }
    <ng-template #grid let-m>
      <table
        class="grid"
        role="grid"
        [attr.aria-labelledby]="m.headingId"
        [attr.aria-multiselectable]="selection() === 'range' ? 'true' : null"
      >
        <!-- show-day-names hides the names from sight only: the grid's column headers stay. -->
        <thead [class.visually-hidden]="!showDayNames()">
          <tr>
            @if (showWeekNumbers()) {
              <th class="week-number" scope="col"><span class="visually-hidden">{{ weekLabel }}</span></th>
            }
            @for (d of dayNames(); track d.long) {
              <th class="day-name" scope="col" [attr.abbr]="d.long"><span aria-hidden="true">{{ d.short }}</span><span class="visually-hidden">{{ d.long }}</span></th>
            }
          </tr>
        </thead>
        <tbody>
          @for (week of m.weeks; track week.number + '-' + $index) {
            <tr>
              @if (showWeekNumbers()) {
                <th class="week-number" scope="row">{{ week.number }}</th>
              }
              @for (day of week.days; track day.date.getTime()) {
                @if (day.blank) {
                  <td class="blank"></td>
                } @else {
                  <td
                    role="gridcell"
                    class="day-number"
                    [class.other-month]="day.otherMonth"
                    [class.today]="day.today"
                    [class.marked]="day.marked"
                    [class.unavailable]="day.unavailable"
                    [class.range-start]="isRangeStart(day.date)"
                    [class.range-end]="isRangeEnd(day.date)"
                    [class.in-range]="isInRange(day.date)"
                    [attr.aria-selected]="isSelected(day.date)"
                    [attr.aria-current]="day.today ? 'date' : null"
                    [attr.aria-disabled]="day.disabled || (day.unavailable && !allowUnavailable()) || isDisabled() ? 'true' : null"
                    [attr.aria-label]="day.name"
                    [attr.tabindex]="isFocusDay(day.date) && !isDisabled() ? 0 : -1"
                    [attr.data-date]="day.date.getTime()"
                    (click)="choose(day)"
                    (keydown)="onKeydown($event)"
                    (focus)="onTouched()"
                  >
                    {{ day.label }}
                  </td>
                }
              }
            </tr>
          }
        </tbody>
      </table>
    </ng-template>
  `,
})
export class AdwCalendar implements ControlValueAccessor, OnInit {
  private readonly locale = inject(LOCALE_ID);
  private readonly dir = inject(Directionality, { optional: true });
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  /** The bound form control is invalid and has been touched or changed. */
  protected readonly invalid = signal(false);

  /** The chosen day (GtkCalendar:date), or null. Single selection. */
  readonly value = model<Date | null>(null);
  /** The chosen days, both ends inclusive, or null. Range selection. */
  readonly range = model<AdwDateRange | null>(null);
  /** What clicking days chooses: `single` (`value`, default) or `range` (`range`). */
  readonly selection = input<CalendarSelection>('single');
  readonly min = input<Date | null>(null);
  readonly max = input<Date | null>(null);
  /** Days that can't be chosen: ranges of whole days, both ends inclusive (decision 0051). */
  readonly unavailable = input<readonly AdwDateRange[]>([]);
  /**
   * Lets unavailable days be chosen (an override, decision 0070). They stay
   * struck through, and their accessible name says they are unavailable.
   */
  readonly allowUnavailable = input(false, { transform: booleanAttribute });
  /** Days drawn as marked (gtk_calendar_mark_day). */
  readonly markedDays = input<readonly Date[] | ((day: Date) => boolean)>([]);
  /** Months shown side by side (1 to 3); with more than one, each has its own heading. */
  readonly months = input(1, { transform: numberAttribute });
  /** The month and year steppers (GtkCalendar:show-heading); off, only the keyboard changes the month. */
  readonly showHeading = input(true, { transform: booleanAttribute });
  /** The weekday names above the grid (GtkCalendar:show-day-names); off, they stay for screen readers. */
  readonly showDayNames = input(true, { transform: booleanAttribute });
  /** ISO week numbers at the start of each row (GtkCalendar:show-week-numbers). */
  readonly showWeekNumbers = input(false, { transform: booleanAttribute });
  /** First day of the week, 0 = Sunday; by default the locale's. */
  readonly weekStart = input<Weekday | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Today, in the facility's or patient's time zone when that is not the
   * browser's (e.g. from `@date-fns/tz`); by default the browser's today.
   */
  readonly today = input<Date | null>(null);
  /** The first day of a range, when it is chosen (the end follows with the next choice). */
  readonly rangeStart = output<Date>();

  /** The first day of a range being chosen, before its end is. */
  private readonly pendingStart = signal<Date | null>(null);
  /** The day the selection shows from: the value, or the range's start. */
  private readonly anchor = computed(() =>
    this.selection() === 'range' ? (this.pendingStart() ?? this.range()?.start ?? null) : this.value(),
  );
  protected readonly monthCount = computed(() => Math.min(MAX_MONTHS, Math.max(1, Math.trunc(this.months()) || 1)));
  /** The first month shown; follows the value (GtkCalendar:month / :year). */
  readonly month = linkedSignal<Date>(() => startOfMonth(this.anchor() ?? this.todayDate()));
  private readonly todayDate = computed(() => startOfDay(this.today() ?? new Date()));
  private readonly unavailableSet = computed(() => new __DateRangeSet(this.unavailable()));

  private readonly headingIds = Array.from({ length: MAX_MONTHS }, () => uniqueId('adw-calendar-heading'));
  protected readonly prevMonth = PREV_MONTH;
  protected readonly nextMonth = NEXT_MONTH;
  protected readonly prevYear = PREV_YEAR;
  protected readonly nextYear = NEXT_YEAR;
  protected readonly weekLabel = WEEK;

  /** Whether `day` is in one of the months shown. */
  private inShown(day: Date): boolean {
    const diff = differenceInCalendarMonths(day, this.month());
    return diff >= 0 && diff < this.monthCount();
  }

  /** The day with the grid's tab stop (the focused / selected / today). */
  private readonly focusDay = linkedSignal<Date>(() => {
    const anchor = this.anchor();
    this.month();
    if (anchor && untracked(() => this.inShown(anchor))) return startOfDay(anchor);
    const today = this.todayDate();
    return untracked(() => this.inShown(today)) ? today : this.month();
  });

  private readonly start = computed<Weekday>(() => this.weekStart() ?? weekStartFor(this.locale));
  protected readonly monthName = computed(() =>
    new Intl.DateTimeFormat(this.locale, { month: 'long' }).format(this.month()),
  );
  protected readonly yearName = computed(() =>
    new Intl.DateTimeFormat(this.locale, { year: 'numeric' }).format(this.month()),
  );
  protected readonly dayNames = computed(() => {
    const short = new Intl.DateTimeFormat(this.locale, { weekday: 'short' });
    const long = new Intl.DateTimeFormat(this.locale, { weekday: 'long' });
    const first = startOfWeek(new Date(2024, 0, 10), { weekStartsOn: this.start() });
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(first, i);
      return { short: short.format(d), long: long.format(d) };
    });
  });

  /** The months shown, each six weeks starting with the week holding the 1st (gtkcalendar.c). */
  protected readonly shown = computed<MonthView[]>(() => {
    const count = this.monthCount();
    const weekStartsOn = this.start();
    const today = this.todayDate();
    const headingFmt = new Intl.DateTimeFormat(this.locale, { month: 'long', year: 'numeric' });
    const dayFmt = new Intl.DateTimeFormat(this.locale, { day: 'numeric' });
    const nameFmt = new Intl.DateTimeFormat(this.locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const marked = this.markedDays();
    const isMarked = typeof marked === 'function' ? marked : (d: Date) => marked.some((m) => isSameDay(m, d));
    const unavailable = this.unavailableSet();
    const min = this.min();
    const max = this.max();
    return Array.from({ length: count }, (_, m) => {
      const month = addMonths(this.month(), m);
      const first = startOfWeek(month, { weekStartsOn });
      const weeks = Array.from({ length: 6 }, (_, w) => {
        const days: Day[] = Array.from({ length: 7 }, (_, i) => {
          const date = addDays(first, w * 7 + i);
          const otherMonth = !isSameMonth(date, month);
          return {
            date,
            label: dayFmt.format(date),
            name: this.dayName(nameFmt.format(date), unavailable.find(date)),
            otherMonth,
            blank: otherMonth && count > 1,
            today: isSameDay(date, today),
            disabled: (!!min && isBefore(date, startOfDay(min))) || (!!max && isAfter(date, startOfDay(max))),
            unavailable: unavailable.has(date),
            marked: isMarked(date),
          };
        });
        // ISO weeks go by their Thursday, whatever day the row starts on.
        return { number: getISOWeek(days.find((d) => d.date.getDay() === 4)!.date), days };
      });
      return { date: month, heading: headingFmt.format(month), headingId: this.headingIds[m]!, weeks };
    });
  });

  protected readonly labelledby = computed(() => this.shown().map((m) => m.headingId).join(' '));

  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  private onChange: (value: Date | AdwDateRange | null) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    // Keep the tab stop inside min / max.
    effect(() => {
      const day = this.focusDay();
      untracked(() => {
        const clamped = this.clamp(day);
        if (clamped.getTime() !== day.getTime()) this.focusDay.set(clamped);
      });
    });
  }

  ngOnInit(): void {
    __trackInvalid(this.injector, this.destroyRef, this.invalid);
  }

  /** The range shown: the chosen one, or its start alone while the end is being chosen. */
  private readonly shownRange = computed<{ start: number; end: number } | null>(() => {
    if (this.selection() !== 'range') return null;
    const pending = this.pendingStart();
    if (pending) return { start: dayKey(pending), end: dayKey(pending) };
    const range = this.range();
    return range ? { start: dayKey(range.start), end: dayKey(range.end) } : null;
  });

  protected isSelected(day: Date): boolean {
    const range = this.shownRange();
    if (range) {
      const k = dayKey(day);
      return k >= range.start && k <= range.end;
    }
    if (this.selection() === 'range') return false;
    const v = this.value();
    return !!v && isSameDay(v, day);
  }

  protected isRangeStart(day: Date): boolean {
    return this.shownRange()?.start === dayKey(day);
  }

  protected isRangeEnd(day: Date): boolean {
    return this.shownRange()?.end === dayKey(day);
  }

  protected isInRange(day: Date): boolean {
    const range = this.shownRange();
    const k = dayKey(day);
    return !!range && k > range.start && k < range.end;
  }

  protected isFocusDay(day: Date): boolean {
    return isSameDay(this.focusDay(), day);
  }

  /** Steps the shown month or year (the header arrows). */
  shift(delta: number, unit: 'month' | 'year'): void {
    const next = unit === 'month' ? addMonths(this.month(), delta) : addYears(this.month(), delta);
    this.month.set(startOfMonth(next));
  }

  /** Moves focus to the grid's tab stop (as a date picker dialog does when it opens). */
  focus(): void {
    this.focusCell();
  }

  /** Shows the month holding `day` and puts the tab stop on it. */
  showDay(day: Date): void {
    const d = startOfDay(day);
    if (!this.inShown(d)) this.month.set(startOfMonth(d));
    this.focusDay.set(this.clamp(d));
  }

  /**
   * An overridable unavailable day is not aria-disabled, so its name says it
   * is unavailable (and why); otherwise aria-disabled says enough.
   */
  private dayName(name: string, range: AdwDateRange | null): string {
    if (!range || !this.allowUnavailable()) return name;
    const reason = range.reason;
    return reason
      ? $localize`:@@adw.calendar.unavailable-day-reason:${name}:DAY:, unavailable: ${reason}:REASON:`
      : $localize`:@@adw.calendar.unavailable-day:${name}:DAY:, unavailable`;
  }

  protected choose(day: Day): void {
    if (day.disabled || (day.unavailable && !this.allowUnavailable()) || this.isDisabled()) return;
    // gtkcalendar.c: choosing a neighbouring month's day shows that month.
    if (day.otherMonth) this.month.set(startOfMonth(day.date));
    this.focusDay.set(day.date);
    if (this.selection() === 'range') {
      this.chooseRangeDay(day.date);
    } else if (!this.isSelected(day.date)) {
      this.value.set(day.date);
      this.onChange(day.date);
    }
    this.focusCell();
  }

  /** First choice: the start; second: the end (a day before the start starts again). */
  private chooseRangeDay(date: Date): void {
    const start = this.pendingStart();
    if (start && dayKey(date) >= dayKey(start)) {
      const range = normalizeRange({ start, end: date });
      this.pendingStart.set(null);
      this.range.set(range);
      this.onChange(range);
    } else {
      this.pendingStart.set(date);
      this.rangeStart.emit(date);
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.isDisabled()) return;
    const rtl = this.dir?.value === 'rtl';
    const current = this.focusDay();
    const weekStartsOn = this.start();
    let next: Date | null;
    switch (event.key) {
      case 'ArrowLeft': next = addDays(current, rtl ? 1 : -1); break;
      case 'ArrowRight': next = addDays(current, rtl ? -1 : 1); break;
      case 'ArrowUp': next = addWeeks(current, -1); break;
      case 'ArrowDown': next = addWeeks(current, 1); break;
      case 'Home': next = startOfWeek(current, { weekStartsOn }); break;
      case 'End': next = startOfDay(endOfWeek(current, { weekStartsOn })); break;
      case 'PageUp': next = event.shiftKey ? addYears(current, -1) : addMonths(current, -1); break;
      case 'PageDown': next = event.shiftKey ? addYears(current, 1) : addMonths(current, 1); break;
      case 'Enter':
      case ' ': {
        event.preventDefault();
        const day = this.shown()
          .flatMap((m) => m.weeks.flatMap((w) => w.days))
          .find((d) => !d.blank && isSameDay(d.date, current));
        if (day) this.choose(day);
        return;
      }
      default:
        return;
    }
    event.preventDefault();
    next = this.clamp(next);
    // Unavailable days are passed through, not skipped (decision 0051): they stay reachable.
    if (!this.inShown(next)) {
      const before = isBefore(next, this.month());
      this.month.set(startOfMonth(before ? next : addMonths(next, 1 - this.monthCount())));
    }
    // After the month: changing the month resets the linked tab stop.
    this.focusDay.set(next);
    this.focusCell();
  }

  private clamp(day: Date): Date {
    const min = this.min();
    const max = this.max();
    if (min && isBefore(day, startOfDay(min))) return startOfDay(min);
    if (max && isAfter(day, startOfDay(max))) return startOfDay(max);
    return day;
  }

  private focusCell(): void {
    afterNextRender(
      () => this.el.querySelector<HTMLElement>(`td[data-date="${this.focusDay().getTime()}"]`)?.focus(),
      { injector: this.injector },
    );
  }

  writeValue(value: Date | AdwDateRange | null): void {
    if (this.selection() === 'range') {
      this.pendingStart.set(null);
      this.range.set(value && !(value instanceof Date) ? normalizeRange(value) : null);
    } else {
      this.value.set(value instanceof Date ? startOfDay(value) : null);
    }
  }

  registerOnChange(fn: (value: Date | AdwDateRange | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}
