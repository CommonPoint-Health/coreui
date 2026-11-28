// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GNOME Calendar's date selector and the APG Date Picker Dialog, with
// the calendar's range mode (decision 0063); no code is taken from GNOME Calendar. Decision 0065.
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
  output,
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
import { startOfDay } from 'date-fns';
import { AdwCalendar, __DateRangeSet, __dayKey as dayKey, type AdwDateRange } from 'adwaita-clinical/calendar';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwPopover } from 'adwaita-clinical/popover';
import { __placeUnder } from './date-entry';
import { datePlaceholder, formatDate, parseDate, parseError, validateDate, type AdwDateErrors, type AdwDateOverride } from './date-format';
import { ADW_OVERRIDABLE, __ADW_OVERRIDE_PRESENTER, __overrideDescription, __statusClass, __uniqueId as uniqueId, type AdwOverridable, type StatusVariant, __loadStyles } from 'adwaita-clinical';
import { __AdwDateEntryStyles } from './date-entry-styles';
import { __AdwEntryStyles, __AdwEntryWrapperStyles } from 'adwaita-clinical/entry';

type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
type End = 'start' | 'end';

/** The ends that override an unavailable day (decision 0070); at least one is set. */
export interface AdwDateRangeOverride {
  start: AdwDateOverride | null;
  end: AdwDateOverride | null;
}

/** The errors the date range entry reports, each with a message for people. */
export interface AdwDateRangeErrors extends AdwDateErrors {
  adwDateRangeOrder?: { message: string };
  adwDateRangeIncomplete?: { missing: End; message: string };
}

const CHOOSE_DATES = $localize`:@@adw.date-range-entry.choose:Choose dates`;
const START_DATE = $localize`:@@adw.date-range-entry.start:Start date`;
const END_DATE = $localize`:@@adw.date-range-entry.end:End date`;

/**
 * A range of days typed as two dates or chosen in a two-month calendar
 * popover (AdwDateRangeEntry). Value: an `AdwDateRange` (whole days, both
 * ends inclusive), or null.
 *
 * ```html
 * <adw-date-range-entry aria-label="Leave of absence" [unavailable]="closedDays" [(value)]="leave" />
 * ```
 *
 * In the calendar the first click chooses the start and the second the end
 * (decision 0063); the popover closes when the end is chosen. A range may
 * span unavailable days, but neither end can be one. Typed text is read when
 * an entry is left or Enter is pressed. Errors (each with a `message`):
 * `adwDateParse`, `adwDateMin`, `adwDateMax`, `adwDateUnavailable` for either
 * end, `adwDateRangeOrder` when the end is before the start,
 * `adwDateRangeIncomplete` when one end is missing. Angular forms.
 *
 * With `allowOverride` (decision 0070) either end can be an unavailable day.
 * It is an error first; in an `adw-form-field` the message offers an
 * "Override" link (outside one, call `confirmOverride()`), which confirms
 * both ends. Then the entry turns `warning` (yellow), and `override()` /
 * `(overrideChange)` say which ends override which ranges. Changing an
 * overridden end needs a new confirmation. `min` and `max` stay hard limits.
 */
@Component({
  selector: 'adw-date-range-entry',
  exportAs: 'adwDateRangeEntry',
  imports: [AdwCalendar, AdwIcon, AdwPopover],
  template: `
    <span
      #field
      class="adw-entry-wrapper date-range-field"
      role="group"
      data-ac-field-target
      [class]="statusClass()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledby()"
      [attr.aria-describedby]="describedBy()"
    >
      <input
        #startInput
        class="adw-entry"
        type="text"
        autocomplete="off"
        [attr.aria-label]="startLabel"
        [attr.aria-invalid]="endInvalid('start') ? 'true' : null"
        [disabled]="isDisabled()"
        [readOnly]="readonly()"
        [placeholder]="placeholder()"
        [value]="startText()"
        (input)="onInput($event, 'start')"
        (change)="commit()"
        (keydown)="onKeydown($event)"
        (blur)="onTouched()"
      />
      <span class="dash" aria-hidden="true">–</span>
      <input
        #endInput
        class="adw-entry"
        type="text"
        autocomplete="off"
        [attr.aria-label]="endLabel"
        [attr.aria-invalid]="endInvalid('end') ? 'true' : null"
        [disabled]="isDisabled()"
        [readOnly]="readonly()"
        [placeholder]="placeholder()"
        [value]="endText()"
        (input)="onInput($event, 'end')"
        (change)="commit()"
        (keydown)="onKeydown($event)"
        (blur)="onTouched()"
      />
      <button
        #button
        type="button"
        class="adw-entry-icon"
        aria-haspopup="dialog"
        [attr.aria-label]="chooseLabel"
        [attr.aria-expanded]="calendarOpen()"
        [disabled]="isDisabled() || readonly()"
        (click)="toggleCalendar()"
      >
        <adw-icon name="calendar-symbolic" />
      </button>
    </span>
    @if (override(); as o) {
      @if (!presenter) {
        <span class="visually-hidden" [id]="overrideId">{{ overrideText(o) }}</span>
      }
    }
    <adw-popover #popover [aria-label]="chooseLabel" [hasArrow]="false" (closed)="onCalendarClosed()">
      <adw-calendar
        selection="range"
        [months]="months()"
        [range]="calendarRange()"
        [min]="min()"
        [max]="max()"
        [unavailable]="unavailable()"
        [allowUnavailable]="allowOverride()"
        [today]="today()"
        [weekStart]="weekStart()"
        (rangeStart)="onRangeStart($event)"
        (rangeChange)="pick($event)"
      />
    </adw-popover>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwDateRangeEntry), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => AdwDateRangeEntry), multi: true },
    { provide: ADW_OVERRIDABLE, useExisting: forwardRef(() => AdwDateRangeEntry) },
  ],
  host: {
    class: 'adw-date-range-entry',
    '[class.disabled]': 'isDisabled()',
    '[class.overridden]': 'overridden()',
  },
})
export class AdwDateRangeEntry implements ControlValueAccessor, Validator, AdwOverridable {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwEntryStyles, __AdwEntryWrapperStyles, __AdwDateEntryStyles);
  private readonly locale = inject(LOCALE_ID);
  protected readonly presenter = inject(__ADW_OVERRIDE_PRESENTER, { optional: true });
  private readonly injector = inject(Injector);

  /** The chosen days, both ends inclusive, or null. */
  readonly value = model<AdwDateRange | null>(null);
  readonly min = input<Date | null>(null);
  readonly max = input<Date | null>(null);
  /** Days that can't be either end: whole days, both ends inclusive (decision 0051). */
  readonly unavailable = input<readonly AdwDateRange[]>([]);
  /**
   * Lets either end be an unavailable day anyway (decision 0070). Set it only
   * where overriding is allowed; the override is reported, not hidden.
   */
  readonly allowOverride = input(false, { transform: booleanAttribute });
  readonly today = input<Date | null>(null);
  readonly weekStart = input<Weekday | null>(null);
  /** Months side by side in the popover (default 2). */
  readonly months = input(2);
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
  /** Emitted when the value starts, changes or stops overriding unavailable days (null when it stops). */
  readonly overrideChange = output<AdwDateRangeOverride | null>();

  protected readonly chooseLabel = CHOOSE_DATES;
  protected readonly startLabel = START_DATE;
  protected readonly endLabel = END_DATE;
  protected readonly placeholder = computed(() => datePlaceholder(this.locale));

  private readonly field = viewChild.required<ElementRef<HTMLElement>>('field');
  private readonly startInput = viewChild.required<ElementRef<HTMLInputElement>>('startInput');
  private readonly endInput = viewChild.required<ElementRef<HTMLInputElement>>('endInput');
  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button');
  private readonly popover = viewChild.required(AdwPopover);
  private readonly calendar = viewChild.required(AdwCalendar);

  protected readonly startText = linkedSignal(() => this.format(this.value()?.start));
  protected readonly endText = linkedSignal(() => this.format(this.value()?.end));
  /** The dates last read from the text: null when empty, `invalid` when no date. */
  private readonly typed = signal<{ start: Date | null | 'invalid'; end: Date | null | 'invalid' } | null>(null);

  /** The calendar shows the value only when it is a range in order. */
  protected readonly calendarRange = computed(() => {
    const v = this.value();
    return v && dayKey(v.start) <= dayKey(v.end) ? v : null;
  });

  private readonly unavailableSet = computed(() => new __DateRangeSet(this.unavailable()));

  /** Each end's own checks, before any override. */
  private readonly endChecks = computed(() => {
    const typed = this.typed();
    const value = this.value();
    const rules = { min: this.min(), max: this.max(), unavailable: this.unavailableSet() };
    const check = (end: End): AdwDateErrors | null => {
      const t = typed ? typed[end] : (value?.[end] ?? null);
      if (t === 'invalid') return parseError(end === 'start' ? this.startText() : this.endText(), this.locale);
      return validateDate(t, rules, this.locale);
    };
    return { start: check('start'), end: check('end') };
  });

  /**
   * The ends on unavailable days, when `allowOverride` lets them be overridden:
   * only when every end's problem is an unavailable day (a day that is no
   * date, or before `min`, can't be overridden).
   */
  private readonly overridable = computed<AdwDateRangeOverride | null>(() => {
    if (!this.allowOverride()) return null;
    const { start, end } = this.endChecks();
    const only = (e: AdwDateErrors | null) => !e || (!!e.adwDateUnavailable && Object.keys(e).length === 1);
    if (!only(start) || !only(end)) return null;
    const o = { start: start?.adwDateUnavailable ?? null, end: end?.adwDateUnavailable ?? null };
    return o.start || o.end ? o : null;
  });
  /** The ends' days (times) the user confirmed, as "start/end". */
  private readonly confirmedKey = signal<string | null>(null);
  private keyOf(o: AdwDateRangeOverride): string {
    return `${o.start?.date.getTime() ?? ''}/${o.end?.date.getTime() ?? ''}`;
  }
  /** The ends that override an unavailable day, once confirmed; else null. */
  readonly override = computed<AdwDateRangeOverride | null>(() => {
    const o = this.overridable();
    return o && this.keyOf(o) === this.confirmedKey() ? o : null;
  });
  /** Whether either end overrides an unavailable day (confirmed). */
  readonly overridden = computed(() => this.override() !== null);
  readonly overrideNeeded = computed(() => {
    const o = this.overridable();
    return o && !this.overridden() ? [o.start?.message, o.end?.message].filter(Boolean).join('; ') : null;
  });
  readonly overrideMessage = computed(() => {
    const o = this.override();
    return o ? [o.start?.message, o.end?.message].filter(Boolean).join('; ') : null;
  });

  /** Confirms the override of the ends on unavailable days (with `allowOverride`). */
  confirmOverride(): void {
    const o = this.overridable();
    if (!o) return;
    this.confirmedKey.set(this.keyOf(o));
    this.onValidatorChange();
  }

  /** Takes the confirmation back: the unavailable ends are errors again. */
  cancelOverride(): void {
    if (this.confirmedKey() === null) return;
    this.confirmedKey.set(null);
    this.onValidatorChange();
  }
  protected readonly overrideId = uniqueId('adw-date-range-entry-override');
  protected readonly describedBy = computed(
    () => [this.ariaDescribedby(), this.overridden() && !this.presenter ? this.overrideId : null].filter(Boolean).join(' ') || null,
  );
  protected overrideText(o: AdwDateRangeOverride): string {
    return __overrideDescription([o.start?.message, o.end?.message].filter(Boolean).join('; '));
  }

  /** Each end's own errors: its checks, less an overridden unavailable day. */
  private readonly endErrors = computed(() => {
    const { start, end } = this.endChecks();
    const o = this.override();
    return { start: o?.start ? null : start, end: o?.end ? null : end };
  });

  /** The entry's errors, or null. */
  readonly errors = computed<AdwDateRangeErrors | null>(() => {
    const { start, end } = this.endErrors();
    if (start || end) return { ...end, ...start };
    const typed = this.typed();
    if (typed && (typed.start === null) !== (typed.end === null)) {
      const missing: End = typed.start === null ? 'start' : 'end';
      const message =
        missing === 'start'
          ? $localize`:@@adw.date-range-entry.missing-start:Enter a start date`
          : $localize`:@@adw.date-range-entry.missing-end:Enter an end date`;
      return { adwDateRangeIncomplete: { missing, message } };
    }
    const v = this.value();
    if (v && dayKey(v.end) < dayKey(v.start)) {
      return { adwDateRangeOrder: { message: $localize`:@@adw.date-range-entry.order:The end date is before the start date` } };
    }
    return null;
  });
  protected readonly isInvalid = computed(() => this.invalid() || this.errors() !== null);
  protected readonly statusClass = computed(() =>
    __statusClass(this.isInvalid(), this.overridden() ? 'warning' : this.variant()),
  );

  protected endInvalid(end: End): boolean {
    const errors = this.errors();
    if (!errors) return this.invalid();
    if (errors.adwDateRangeOrder) return true;
    if (errors.adwDateRangeIncomplete) return errors.adwDateRangeIncomplete.missing === end;
    return this.endErrors()[end] !== null;
  }

  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly calendarOpen = signal(false);

  private onChange: (value: AdwDateRange | null) => void = () => {};
  protected onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  constructor() {
    effect(() => {
      this.min();
      this.max();
      this.unavailableSet();
      this.allowOverride();
      untracked(() => this.onValidatorChange());
    });
    // Reports the override as it starts, changes or stops.
    let last = '';
    effect(() => {
      const o = this.override();
      const key = o ? `${o.start?.date.getTime() ?? ''}/${o.end?.date.getTime() ?? ''}` : '';
      if (key === last) return;
      last = key;
      untracked(() => this.overrideChange.emit(o));
    });
    afterNextRender(() => __placeUnder(this.popover(), this.field().nativeElement));
  }

  private format(date: Date | undefined): string {
    return date ? formatDate(date, this.locale) : '';
  }

  protected onInput(event: Event, end: End): void {
    const text = (event.target as HTMLInputElement).value;
    if (end === 'start') this.startText.set(text);
    else this.endText.set(text);
  }

  /** Reads both texts. The value is set when both are dates (in any order), null otherwise. */
  commit(): void {
    const read = (text: string): Date | null | 'invalid' => {
      const t = text.trim();
      return t ? (parseDate(t, this.locale) ?? 'invalid') : null;
    };
    const start = read(this.startText());
    const end = read(this.endText());
    const both = start instanceof Date && end instanceof Date;
    const next = both ? { start, end } : null;
    const texts = { start: this.startText(), end: this.endText() };
    this.setValue(next);
    // Setting the value resets the linked texts; keep what was typed unless both are dates.
    if (both) {
      this.startText.set(this.format(start));
      this.endText.set(this.format(end));
      this.typed.set(null);
    } else {
      this.startText.set(texts.start);
      this.endText.set(texts.end);
      this.typed.set(start === null && end === null ? null : { start, end });
    }
    this.onValidatorChange();
  }

  private setValue(next: AdwDateRange | null): void {
    const cur = this.value();
    const same =
      (cur === null && next === null) ||
      (!!cur && !!next && dayKey(cur.start) === dayKey(next.start) && dayKey(cur.end) === dayKey(next.end));
    if (same) return;
    this.value.set(next);
    this.onChange(next);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      this.commit();
    } else if (event.key === 'ArrowDown' && event.altKey) {
      event.preventDefault();
      this.openCalendar();
    }
  }

  protected toggleCalendar(): void {
    if (this.calendarOpen()) this.popover().hide();
    else this.openCalendar();
  }

  /** Opens the calendar on the range's start (or today) and focuses it. */
  openCalendar(): void {
    if (this.isDisabled() || this.readonly()) return;
    this.commit();
    this.popover().show(this.field().nativeElement, 'none');
    this.calendarOpen.set(true);
    afterNextRender(
      () => {
        const calendar = this.calendar();
        calendar.showDay(this.calendarRange()?.start ?? this.today() ?? new Date());
        calendar.focus();
      },
      { injector: this.injector },
    );
  }

  /** The calendar's first click: the start fills in and the end clears until it is chosen. */
  protected onRangeStart(date: Date): void {
    this.startText.set(this.format(date));
    this.endText.set('');
  }

  protected pick(range: AdwDateRange | null): void {
    this.typed.set(null);
    this.setValue(range ? { start: startOfDay(range.start), end: startOfDay(range.end) } : null);
    this.startText.set(this.format(range?.start));
    this.endText.set(this.format(range?.end));
    this.popover().hide(false);
    this.endInput().nativeElement.focus();
  }

  protected onCalendarClosed(): void {
    this.calendarOpen.set(false);
    // Closed halfway (start chosen, no end): the texts go back to the value.
    this.startText.set(this.format(this.value()?.start));
    this.endText.set(this.format(this.value()?.end));
    const doc = this.button().nativeElement.ownerDocument;
    if (doc.activeElement === doc.body || doc.activeElement === null) this.button().nativeElement.focus();
  }

  /** Focuses the start date. */
  focus(): void {
    this.startInput().nativeElement.focus();
  }

  writeValue(value: AdwDateRange | null): void {
    this.typed.set(null);
    this.value.set(value ? { start: startOfDay(value.start), end: startOfDay(value.end) } : null);
  }

  registerOnChange(fn: (value: AdwDateRange | null) => void): void {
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
