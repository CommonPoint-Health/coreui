// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GNOME Calendar's date selector (gcal-date-selector.c: an entry with a
// calendar popover) and the APG Date Picker Dialog; no code is taken from GNOME Calendar.
// Decision 0065.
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
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
} from '@angular/forms';
import { startOfDay } from 'date-fns';
import { CPUI_OVERRIDABLE, __CPUI_OVERRIDE_PRESENTER, __overrideDescription, __statusClass, __uniqueId as uniqueId, type CpuiOverridable, type StatusVariant, __loadStyles, __CpuiValidatingValueAccessor } from 'commonpoint-health-coreui';
import { CpuiCalendar, __DateRangeSet, type CpuiDateRange } from 'commonpoint-health-coreui/calendar';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiPopover } from 'commonpoint-health-coreui/popover';
import { datePlaceholder, formatDate, parseDate, parseError, validateDate, type CpuiDateOverride, type CpuiDateErrors } from './date-format';
import { __CpuiDateEntryStyles } from './date-entry-styles';
import { __CpuiEntryStyles, __CpuiEntryWrapperStyles } from 'commonpoint-health-coreui/entry';

type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const CHOOSE_DATE = $localize`:@@cpui.date-entry.choose:Choose date`;

/**
 * Lines a popover up under a field, centred on it, without an arrow, and
 * counts clicks in the field as inside. Centred rather than start-aligned (as
 * dropdown popups are): the calendar is often wider than the field, and a
 * start-aligned one hangs off to the end side. Internal.
 */
export function __placeUnder(popover: CpuiPopover, field: HTMLElement): void {
  popover.__align.set('center');
  popover.__gap.set(6);
  popover.__position.set('below');
  popover.__owner.set(field);
}

/** In a date field, Enter reads the typed text and Alt+Down opens the calendar (APG Date Picker Dialog). Internal. */
export function __dateFieldKeydown(event: KeyboardEvent, commit: () => void, openCalendar: () => void): void {
  if (event.key === 'Enter') {
    commit();
  } else if (event.key === 'ArrowDown' && event.altKey) {
    event.preventDefault();
    openCalendar();
  }
}

/** Shows the calendar popover under the field and, once rendered, moves the calendar to `day()` and focuses it. Internal. */
export function __showCalendar(
  popover: CpuiPopover,
  field: HTMLElement,
  calendar: () => CpuiCalendar,
  day: () => Date,
  injector: Injector,
): void {
  popover.show(field, 'none');
  afterNextRender(
    () => {
      const c = calendar();
      c.showDay(day());
      c.focus();
    },
    { injector },
  );
}

/**
 * A date typed in the locale's numeric form or chosen from a calendar
 * popover (CpuiDateEntry; APG Date Picker Dialog). Value: a `Date` at local
 * midnight, or null.
 *
 * ```html
 * <cpui-date-entry aria-label="Appointment date" [min]="today" [unavailable]="closedDays" [(value)]="date" />
 * ```
 *
 * Text is read when the entry is left or Enter is pressed: the locale's order
 * with any separator, or ISO. The calendar button (or Alt+Down) opens the
 * calendar with focus on the chosen day; choosing a day closes it and returns
 * to the entry, Escape closes it. `min`, `max` and `unavailable`
 * (`CpuiDateRange[]`, whole days, decision 0051) are drawn in the calendar;
 * a typed date outside them is kept and made invalid. Angular forms (value and
 * validator; errors `cpuiDateParse`, `cpuiDateMin`, `cpuiDateMax`,
 * `cpuiDateUnavailable`, each with a `message`).
 *
 * With `allowOverride` (decision 0070) an unavailable day can be typed or
 * chosen in the calendar anyway. It is an error first; in an
 * `cpui-form-field` the message offers an "Override" link (outside one, call
 * `confirmOverride()`). Once confirmed, the error goes, the entry turns
 * `warning` (yellow) and the field says it is being overridden;
 * `override()` / `(overrideChanged)` give the day, its range and reason, so the
 * app can send the override along with the value. Choosing another day needs a
 * new confirmation. `min` and `max` stay hard limits.
 *
 * ```html
 * <cpui-form-field label="Appointment">
 *   <cpui-date-entry allowOverride [unavailable]="closedDays" [formControl]="date"
 *                   (overrideChanged)="dateOverride.set($event)" />
 * </cpui-form-field>
 * ```
 */
@Component({
  selector: 'cpui-date-entry',
  exportAs: 'cpuiDateEntry',
  imports: [CpuiCalendar, CpuiIcon, CpuiPopover],
  template: `
    <span #field class="cpui-entry-wrapper date-field" [class]="statusClass()">
      <input
        #input
        class="cpui-entry"
        type="text"
        autocomplete="off"
        [attr.id]="inputId()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        [attr.aria-describedby]="describedBy()"
        [attr.aria-invalid]="isInvalid() ? 'true' : null"
        [disabled]="isDisabled()"
        [readOnly]="readonly()"
        [placeholder]="placeholder() ?? defaultPlaceholder()"
        [value]="text()"
        (input)="onInput($event)"
        (change)="commit()"
        (keydown)="onKeydown($event)"
        (blur)="onTouched()"
      />
      <button
        #button
        type="button"
        class="cpui-entry-icon"
        aria-haspopup="dialog"
        [attr.aria-label]="chooseLabel"
        [attr.aria-expanded]="calendarOpen()"
        [disabled]="isDisabled() || readonly()"
        (click)="toggleCalendar()"
      >
        <cpui-icon name="calendar-symbolic" />
      </button>
    </span>
    @if (override(); as o) {
      @if (!presenter) {
        <span class="visually-hidden" [id]="overrideId">{{ overrideText(o.message) }}</span>
      }
    }
    <cpui-popover #popover [aria-label]="chooseLabel" [hasArrow]="false" (closed)="onCalendarClosed()">
      <cpui-calendar
        [value]="value()"
        [min]="min()"
        [max]="max()"
        [unavailable]="unavailable()"
        [allowUnavailable]="allowOverride()"
        [today]="today()"
        [weekStart]="weekStart()"
        (valueChange)="pick($event)"
      />
    </cpui-popover>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CpuiDateEntry), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => CpuiDateEntry), multi: true },
    { provide: CPUI_OVERRIDABLE, useExisting: forwardRef(() => CpuiDateEntry) },
  ],
  host: {
    class: 'cpui-date-entry',
    '[class.disabled]': 'isDisabled()',
    '[class.overridden]': 'overridden()',
  },
})
export class CpuiDateEntry extends __CpuiValidatingValueAccessor<Date | null> implements CpuiOverridable {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiEntryStyles, __CpuiEntryWrapperStyles, __CpuiDateEntryStyles);
  private readonly locale = inject(LOCALE_ID);
  protected readonly presenter = inject(__CPUI_OVERRIDE_PRESENTER, { optional: true });
  private readonly injector = inject(Injector);

  /** The chosen day (local midnight), or null. */
  readonly value = model<Date | null>(null);
  readonly min = input<Date | null>(null);
  readonly max = input<Date | null>(null);
  /** Days that can't be chosen: whole days, both ends inclusive (decision 0051). */
  readonly unavailable = input<readonly CpuiDateRange[]>([]);
  /**
   * Lets the user choose an unavailable day anyway (decision 0070). Set it
   * only where overriding is allowed; the override is reported, not hidden.
   */
  readonly allowOverride = input(false, { transform: booleanAttribute });
  /** Today in the facility's or patient's zone, for the calendar (see `cpui-calendar`). */
  readonly today = input<Date | null>(null);
  /** First day of the week in the calendar, 0 = Sunday; by default the locale's. */
  readonly weekStart = input<Weekday | null>(null);
  /** By default the locale's pattern ("MM/DD/YYYY"). */
  readonly placeholder = input<string | null>(null);
  readonly inputId = input<string>(uniqueId('cpui-date-entry'));
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Draws the entry as invalid whatever its own checks say (an app's own rule). */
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
  /** Emitted when the value starts or stops overriding an unavailable day (null when it stops). */
  readonly overrideChanged = output<CpuiDateOverride | null>();

  protected readonly chooseLabel = CHOOSE_DATE;
  protected readonly defaultPlaceholder = computed(() => datePlaceholder(this.locale));

  private readonly field = viewChild.required<ElementRef<HTMLElement>>('field');
  private readonly inputEl = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button');
  private readonly popover = viewChild.required(CpuiPopover);
  private readonly calendar = viewChild.required(CpuiCalendar);

  /** The text in the entry; follows the value, and holds what is typed until it is read. */
  protected readonly text = linkedSignal(() => {
    const v = this.value();
    return v ? formatDate(v, this.locale) : '';
  });
  /** The text last read was no date. */
  private readonly unparsed = signal<string | null>(null);

  private readonly unavailableSet = computed(() => new __DateRangeSet(this.unavailable()));
  /** Every check on the text and value, before any override. */
  private readonly checks = computed<CpuiDateErrors | null>(() => {
    const unparsed = this.unparsed();
    if (unparsed !== null) return parseError(unparsed, this.locale);
    return validateDate(this.value(), { min: this.min(), max: this.max(), unavailable: this.unavailableSet() }, this.locale);
  });
  /** The unavailable day the value is on, when `allowOverride` lets it be overridden. */
  private readonly overridable = computed<CpuiDateOverride | null>(() =>
    this.allowOverride() ? (this.checks()?.cpuiDateUnavailable ?? null) : null,
  );
  /** The day (its time) whose override the user confirmed, or null. */
  private readonly confirmedDay = signal<number | null>(null);
  /** The unavailable day the value overrides, once confirmed; else null. */
  readonly override = computed<CpuiDateOverride | null>(() => {
    const o = this.overridable();
    return o && o.date.getTime() === this.confirmedDay() ? o : null;
  });
  /** Whether the value overrides an unavailable day (confirmed). */
  readonly overridden = computed(() => this.override() !== null);
  readonly overrideNeeded = computed(() => (this.overridden() ? null : (this.overridable()?.message ?? null)));
  readonly overrideMessage = computed(() => this.override()?.message ?? null);
  /** The entry's errors (text that is no date, min, max, unavailable unless overridden), or null. */
  readonly errors = computed<CpuiDateErrors | null>(() => (this.overridden() ? null : this.checks()));
  protected readonly isInvalid = computed(() => this.invalid() || this.errors() !== null);
  protected readonly statusClass = computed(() =>
    __statusClass(this.isInvalid(), this.overridden() ? 'warning' : this.variant()),
  );
  protected readonly overrideId = uniqueId('cpui-date-entry-override');
  protected readonly overrideText = __overrideDescription;
  protected readonly describedBy = computed(
    () => [this.ariaDescribedby(), this.overridden() && !this.presenter ? this.overrideId : null].filter(Boolean).join(' ') || null,
  );

  /** Confirms the override of the unavailable day the value is on (with `allowOverride`). */
  confirmOverride(): void {
    const o = this.overridable();
    if (!o) return;
    this.confirmedDay.set(o.date.getTime());
    this.onValidatorChange();
  }

  /** Takes the confirmation back: the unavailable day is an error again. */
  cancelOverride(): void {
    if (this.confirmedDay() === null) return;
    this.confirmedDay.set(null);
    this.onValidatorChange();
  }

  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly calendarOpen = signal(false);


  constructor() {
    super();
    effect(() => {
      this.min();
      this.max();
      this.unavailableSet();
      this.allowOverride();
      untracked(() => this.onValidatorChange());
    });
    // Reports the override as it starts, changes or stops.
    let last: CpuiDateOverride | null = null;
    effect(() => {
      const o = this.override();
      if (o?.date.getTime() === last?.date.getTime() && o?.range === last?.range) return;
      last = o;
      untracked(() => this.overrideChanged.emit(o));
    });
    afterNextRender(() => __placeUnder(this.popover(), this.field().nativeElement));
  }

  protected onInput(event: Event): void {
    this.text.set((event.target as HTMLInputElement).value);
  }

  /** Reads the typed text: empty clears, a date sets the value, anything else is kept and invalid. */
  commit(): void {
    const text = this.text().trim();
    if (!text) {
      this.unparsed.set(null);
      this.setValue(null);
      return;
    }
    const date = parseDate(text, this.locale);
    if (!date) {
      this.unparsed.set(text);
      this.setValue(null, false);
      this.onValidatorChange();
      return;
    }
    this.unparsed.set(null);
    this.setValue(date);
    this.text.set(formatDate(date, this.locale));
  }

  private setValue(date: Date | null, reformat = true): void {
    const changed = (date?.getTime() ?? null) !== (this.value()?.getTime() ?? null);
    const text = this.text();
    if (changed) {
      this.value.set(date);
      this.onChange(date);
    }
    // Setting the value resets the linked text; keep what was typed when it is no date.
    if (!reformat) this.text.set(text);
  }

  protected onKeydown(event: KeyboardEvent): void {
    __dateFieldKeydown(event, () => this.commit(), () => this.openCalendar());
  }

  protected toggleCalendar(): void {
    if (this.calendarOpen()) this.popover().hide();
    else this.openCalendar();
  }

  /** Opens the calendar on the chosen day (or the typed one, or today) and focuses it. */
  openCalendar(): void {
    if (this.isDisabled() || this.readonly()) return;
    this.commit();
    const day = () => this.value() ?? this.today() ?? new Date();
    __showCalendar(this.popover(), this.field().nativeElement, () => this.calendar(), day, this.injector);
    this.calendarOpen.set(true);
  }

  protected pick(date: Date | null): void {
    this.unparsed.set(null);
    this.setValue(date ? startOfDay(date) : null);
    this.popover().hide(false);
    this.inputEl().nativeElement.focus();
  }

  protected onCalendarClosed(): void {
    this.calendarOpen.set(false);
    // Escape or a click outside: focus goes back to the button when it was inside the calendar.
    const doc = this.button().nativeElement.ownerDocument;
    if (doc.activeElement === doc.body || doc.activeElement === null) this.button().nativeElement.focus();
  }

  /** Focuses the text. */
  focus(): void {
    this.inputEl().nativeElement.focus();
  }

  writeValue(value: Date | null): void {
    this.unparsed.set(null);
    this.value.set(value ? startOfDay(value) : null);
  }
}
