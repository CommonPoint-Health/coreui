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
import { __uniqueId as uniqueId } from 'adwaita-clinical';
import { AdwCalendar, __DateRangeSet, type AdwDateRange } from 'adwaita-clinical/calendar';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwPopover } from 'adwaita-clinical/popover';
import { datePlaceholder, formatDate, parseDate, parseError, validateDate, type AdwDateErrors } from './date-format';

type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const CHOOSE_DATE = $localize`:@@adw.date-entry.choose:Choose date`;

/**
 * Lines a popover up under a field, at its start edge, without an arrow (as
 * dropdown popups), and counts clicks in the field as inside. Internal.
 */
export function __placeUnder(popover: AdwPopover, field: HTMLElement): void {
  popover.__align.set('start');
  popover.__gap.set(6);
  popover.__position.set('below');
  popover.__owner.set(field);
}

/**
 * A date typed in the locale's numeric form or chosen from a calendar
 * popover (AdwDateEntry; APG Date Picker Dialog). Value: a `Date` at local
 * midnight, or null.
 *
 * ```html
 * <adw-date-entry aria-label="Appointment date" [min]="today" [unavailable]="closedDays" [(value)]="date" />
 * ```
 *
 * Text is read when the entry is left or Enter is pressed: the locale's order
 * with any separator, or ISO. The calendar button (or Alt+Down) opens the
 * calendar with focus on the chosen day; choosing a day closes it and returns
 * to the entry, Escape closes it. `min`, `max` and `unavailable`
 * (`AdwDateRange[]`, whole days, decision 0051) are drawn in the calendar;
 * a typed date outside them is kept and made invalid. Angular forms (value and
 * validator; errors `adwDateParse`, `adwDateMin`, `adwDateMax`,
 * `adwDateUnavailable`, each with a `message`).
 */
@Component({
  selector: 'adw-date-entry',
  exportAs: 'adwDateEntry',
  imports: [AdwCalendar, AdwIcon, AdwPopover],
  template: `
    <span #field class="adw-entry-wrapper date-field" [class.error]="isInvalid()">
      <input
        #input
        class="adw-entry"
        type="text"
        autocomplete="off"
        [attr.id]="inputId()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        [attr.aria-describedby]="ariaDescribedby()"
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
    <adw-popover #popover [aria-label]="chooseLabel" [hasArrow]="false" (closed)="onCalendarClosed()">
      <adw-calendar
        [value]="value()"
        [min]="min()"
        [max]="max()"
        [unavailable]="unavailable()"
        [today]="today()"
        [weekStart]="weekStart()"
        (valueChange)="pick($event)"
      />
    </adw-popover>
  `,
  styleUrls: ['../entry/entry.scss', '../entry/entry-wrapper.scss', './date-entry.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwDateEntry), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => AdwDateEntry), multi: true },
  ],
  host: {
    class: 'adw-date-entry',
    '[class.disabled]': 'isDisabled()',
  },
})
export class AdwDateEntry implements ControlValueAccessor, Validator {
  private readonly locale = inject(LOCALE_ID);
  private readonly injector = inject(Injector);

  /** The chosen day (local midnight), or null. */
  readonly value = model<Date | null>(null);
  readonly min = input<Date | null>(null);
  readonly max = input<Date | null>(null);
  /** Days that can't be chosen: whole days, both ends inclusive (decision 0051). */
  readonly unavailable = input<readonly AdwDateRange[]>([]);
  /** Today in the facility's or patient's zone, for the calendar (see `adw-calendar`). */
  readonly today = input<Date | null>(null);
  /** First day of the week in the calendar, 0 = Sunday; by default the locale's. */
  readonly weekStart = input<Weekday | null>(null);
  /** By default the locale's pattern ("MM/DD/YYYY"). */
  readonly placeholder = input<string | null>(null);
  readonly inputId = input<string>(uniqueId('adw-date-entry'));
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Draws the entry as invalid whatever its own checks say (an app's own rule). */
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
  readonly ariaDescribedby = input<string | null>(null, { alias: 'aria-describedby' });

  protected readonly chooseLabel = CHOOSE_DATE;
  protected readonly defaultPlaceholder = computed(() => datePlaceholder(this.locale));

  private readonly field = viewChild.required<ElementRef<HTMLElement>>('field');
  private readonly inputEl = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button');
  private readonly popover = viewChild.required(AdwPopover);
  private readonly calendar = viewChild.required(AdwCalendar);

  /** The text in the entry; follows the value, and holds what is typed until it is read. */
  protected readonly text = linkedSignal(() => {
    const v = this.value();
    return v ? formatDate(v, this.locale) : '';
  });
  /** The text last read was no date. */
  private readonly unparsed = signal<string | null>(null);

  private readonly unavailableSet = computed(() => new __DateRangeSet(this.unavailable()));
  /** The entry's errors (text that is no date, min, max, unavailable), or null. */
  readonly errors = computed<AdwDateErrors | null>(() => {
    const unparsed = this.unparsed();
    if (unparsed !== null) return parseError(unparsed, this.locale);
    return validateDate(this.value(), { min: this.min(), max: this.max(), unavailable: this.unavailableSet() }, this.locale);
  });
  protected readonly isInvalid = computed(() => this.invalid() || this.errors() !== null);

  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly calendarOpen = signal(false);

  private onChange: (value: Date | null) => void = () => {};
  protected onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  constructor() {
    effect(() => {
      this.min();
      this.max();
      this.unavailableSet();
      untracked(() => this.onValidatorChange());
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

  /** Opens the calendar on the chosen day (or the typed one, or today) and focuses it. */
  openCalendar(): void {
    if (this.isDisabled() || this.readonly()) return;
    this.commit();
    this.popover().show(this.field().nativeElement, 'none');
    this.calendarOpen.set(true);
    afterNextRender(
      () => {
        const calendar = this.calendar();
        calendar.showDay(this.value() ?? this.today() ?? new Date());
        calendar.focus();
      },
      { injector: this.injector },
    );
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
