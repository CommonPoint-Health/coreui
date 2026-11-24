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
  signal,
  untracked,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Directionality } from '@angular/cdk/bidi';
import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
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
import { __uniqueId as uniqueId } from 'adwaita-clinical';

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
  today: boolean;
  disabled: boolean;
  marked: boolean;
}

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
 */
@Component({
  selector: 'adw-calendar',
  exportAs: 'adwCalendar',
  imports: [AdwIcon],
  styleUrl: './calendar.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwCalendar), multi: true }],
  host: {
    class: 'adw-calendar view',
    role: 'group',
    '[attr.aria-labelledby]': 'headingId',
    '[class.disabled]': 'isDisabled()',
  },
  template: `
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
    <h2 class="visually-hidden" [id]="headingId" aria-live="polite">{{ heading() }}</h2>
    <table class="grid" role="grid" [attr.aria-labelledby]="headingId" (keydown)="onKeydown($event)">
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
        @for (week of weeks(); track week.number + '-' + $index) {
          <tr>
            @if (showWeekNumbers()) {
              <th class="week-number" scope="row">{{ week.number }}</th>
            }
            @for (day of week.days; track day.date.getTime()) {
              <td
                role="gridcell"
                class="day-number"
                [class.other-month]="day.otherMonth"
                [class.today]="day.today"
                [class.marked]="day.marked"
                [attr.aria-selected]="isSelected(day.date)"
                [attr.aria-current]="day.today ? 'date' : null"
                [attr.aria-disabled]="day.disabled || isDisabled() ? 'true' : null"
                [attr.aria-label]="day.name"
                [attr.tabindex]="isFocusDay(day.date) && !isDisabled() ? 0 : -1"
                [attr.data-date]="day.date.getTime()"
                (click)="choose(day)"
                (focus)="onTouched()"
              >
                {{ day.label }}
              </td>
            }
          </tr>
        }
      </tbody>
    </table>
  `,
})
export class AdwCalendar implements ControlValueAccessor {
  private readonly locale = inject(LOCALE_ID);
  private readonly dir = inject(Directionality, { optional: true });
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  /** The chosen day (GtkCalendar:date), or null. */
  readonly value = model<Date | null>(null);
  readonly min = input<Date | null>(null);
  readonly max = input<Date | null>(null);
  /** Days drawn as marked (gtk_calendar_mark_day). */
  readonly markedDays = input<readonly Date[] | ((day: Date) => boolean)>([]);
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
  /** The month shown; follows the value (GtkCalendar:month / :year). */
  readonly month = linkedSignal<Date>(() => startOfMonth(this.value() ?? this.todayDate()));
  private readonly todayDate = computed(() => startOfDay(this.today() ?? new Date()));

  protected readonly headingId = uniqueId('adw-calendar-heading');
  protected readonly prevMonth = PREV_MONTH;
  protected readonly nextMonth = NEXT_MONTH;
  protected readonly prevYear = PREV_YEAR;
  protected readonly nextYear = NEXT_YEAR;
  protected readonly weekLabel = WEEK;

  /** The day with the grid's tab stop (the focused / selected / today). */
  private readonly focusDay = linkedSignal<Date>(() => {
    const value = this.value();
    const month = this.month();
    if (value && isSameMonth(value, month)) return startOfDay(value);
    const today = this.todayDate();
    return isSameMonth(today, month) ? today : month;
  });

  private readonly start = computed<Weekday>(() => this.weekStart() ?? weekStartFor(this.locale));
  protected readonly monthName = computed(() =>
    new Intl.DateTimeFormat(this.locale, { month: 'long' }).format(this.month()),
  );
  protected readonly yearName = computed(() =>
    new Intl.DateTimeFormat(this.locale, { year: 'numeric' }).format(this.month()),
  );
  protected readonly heading = computed(() =>
    new Intl.DateTimeFormat(this.locale, { month: 'long', year: 'numeric' }).format(this.month()),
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

  /** gtkcalendar.c: six weeks, starting with the week holding the 1st. */
  protected readonly weeks = computed(() => {
    const month = this.month();
    const weekStartsOn = this.start();
    const first = startOfWeek(month, { weekStartsOn });
    const today = this.todayDate();
    const dayFmt = new Intl.DateTimeFormat(this.locale, { day: 'numeric' });
    const nameFmt = new Intl.DateTimeFormat(this.locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const marked = this.markedDays();
    const isMarked = typeof marked === 'function' ? marked : (d: Date) => marked.some((m) => isSameDay(m, d));
    const min = this.min();
    const max = this.max();
    return Array.from({ length: 6 }, (_, w) => {
      const days: Day[] = Array.from({ length: 7 }, (_, i) => {
        const date = addDays(first, w * 7 + i);
        return {
          date,
          label: dayFmt.format(date),
          name: nameFmt.format(date),
          otherMonth: !isSameMonth(date, month),
          today: isSameDay(date, today),
          disabled: (!!min && isBefore(date, startOfDay(min))) || (!!max && isAfter(date, startOfDay(max))),
          marked: isMarked(date),
        };
      });
      // ISO weeks go by their Thursday, whatever day the row starts on.
      return { number: getISOWeek(days.find((d) => d.date.getDay() === 4)!.date), days };
    });
  });

  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  private onChange: (value: Date | null) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    // Keep the tab stop inside the range.
    effect(() => {
      const day = this.focusDay();
      untracked(() => {
        const clamped = this.clamp(day);
        if (clamped.getTime() !== day.getTime()) this.focusDay.set(clamped);
      });
    });
  }

  protected isSelected(day: Date): boolean {
    const v = this.value();
    return !!v && isSameDay(v, day);
  }

  protected isFocusDay(day: Date): boolean {
    return isSameDay(this.focusDay(), day);
  }

  /** Steps the shown month or year (the header arrows). */
  shift(delta: number, unit: 'month' | 'year'): void {
    const next = unit === 'month' ? addMonths(this.month(), delta) : addYears(this.month(), delta);
    this.month.set(startOfMonth(next));
  }

  protected choose(day: Day): void {
    if (day.disabled || this.isDisabled()) return;
    this.focusDay.set(day.date);
    // gtkcalendar.c: choosing a neighbouring month's day shows that month.
    if (day.otherMonth) this.month.set(startOfMonth(day.date));
    if (!this.isSelected(day.date)) {
      this.value.set(day.date);
      this.onChange(day.date);
    }
    this.focusCell();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.isDisabled()) return;
    const rtl = this.dir?.value === 'rtl';
    const current = this.focusDay();
    const weekStartsOn = this.start();
    let next: Date | null = null;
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
        const day = this.weeks().flatMap((w) => w.days).find((d) => isSameDay(d.date, current));
        if (day) this.choose(day);
        return;
      }
      default:
        return;
    }
    event.preventDefault();
    next = this.clamp(next);
    this.focusDay.set(next);
    if (!isSameMonth(next, this.month())) this.month.set(startOfMonth(next));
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

  writeValue(value: Date | null): void {
    this.value.set(value ? startOfDay(value) : null);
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
}
