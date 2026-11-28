// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GNOME Calendar's time selector (gcal-time-selector.c) and GTK's
// GtkSpinButton (gtkspinbutton.c) (GPL-3.0-or-later / LGPL-2.1-or-later): no code is
// taken from GNOME Calendar. Decision 0064.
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
  numberAttribute,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import {
  AbstractControl,
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { Directionality } from '@angular/cdk/bidi';
import { __uniqueId as uniqueId, __statusClass, type StatusVariant, __overrideDescription, ADW_OVERRIDABLE, __ADW_OVERRIDE_PRESENTER, type AdwOverridable, __loadStyles, __optionalNumber } from 'adwaita-clinical';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwPopover } from 'adwaita-clinical/popover';
import {
  DAY_MINUTES,
  __TimeRangeSet,
  formatTime,
  formatTimeRange,
  uses12Hour,
  wrapMinutes,
  type AdwTimeRange,
} from './time-range';
import { __AdwTimeEntryStyles } from './time-entry-styles';
import { __AdwEntryWrapperStyles } from 'adwaita-clinical/entry';
import { hasModifierKey } from '@angular/cdk/keycodes';

/** A segment of the time: hours, minutes or the day period (AM / PM). */
export type TimeSegment = 'hour' | 'minute' | 'period';

/** Whether the clock has 12 or 24 hours; `auto` follows the locale (Intl). */
export type TimeHourCycle = 'auto' | '12' | '24';

interface Part {
  type: TimeSegment | 'literal';
  text: string;
}

/** The errors this entry reports, each with a message for people. */
export interface AdwTimeErrors {
  adwTimeUnavailable?: { range: AdwTimeRange; message: string };
  adwTimeMin?: { min: number; message: string };
  adwTimeMax?: { max: number; message: string };
}

/**
 * An unavailable time the user chose anyway, in an entry with `allowOverride`
 * (decision 0070): the unavailable range that holds it, and the message that
 * would otherwise have been the error.
 */
export type AdwTimeOverride = NonNullable<AdwTimeErrors['adwTimeUnavailable']>;

/** Checks a time against min, max and unavailable ranges; null when it is fine (or empty). */
export function validateTime(
  value: number | null,
  rules: { min?: number | null; max?: number | null; unavailable?: __TimeRangeSet },
  locale: string,
  hour12?: boolean,
): AdwTimeErrors | null {
  if (value === null) return null;
  const { min, max, unavailable } = rules;
  if (min !== null && min !== undefined && value < min) {
    const time = formatTime(min, locale, hour12);
    return { adwTimeMin: { min, message: $localize`:@@adw.time-entry.min:Choose a time at or after ${time}:TIME:` } };
  }
  if (max !== null && max !== undefined && value > max) {
    const time = formatTime(max, locale, hour12);
    return { adwTimeMax: { max, message: $localize`:@@adw.time-entry.max:Choose a time at or before ${time}:TIME:` } };
  }
  const range = unavailable?.find(value);
  if (range) {
    const text = formatTimeRange(range, locale, hour12);
    const reason = range.reason;
    const message = reason
      ? $localize`:@@adw.time-entry.unavailable-reason:${text}:RANGE: is unavailable; ${reason}:REASON:`
      : $localize`:@@adw.time-entry.unavailable:${text}:RANGE: is unavailable`;
    return { adwTimeUnavailable: { range, message } };
  }
  return null;
}

/** The digit a key gives (ASCII, Arabic-Indic and Eastern Arabic-Indic digits), or null. */
function digitOf(key: string): number | null {
  if (key.length !== 1) return null;
  const c = key.charCodeAt(0);
  if (c >= 0x30 && c <= 0x39) return c - 0x30;
  if (c >= 0x660 && c <= 0x669) return c - 0x660;
  if (c >= 0x6f0 && c <= 0x6f9) return c - 0x6f0;
  return null;
}

const HOURS = $localize`:@@adw.time-entry.hours:Hours`;
const MINUTES = $localize`:@@adw.time-entry.minutes:Minutes`;
const PERIOD = $localize`:@@adw.time-entry.period:AM/PM`;
const EMPTY = $localize`:@@adw.time-entry.empty:Empty`;
const CHOOSE = $localize`:@@adw.time-entry.choose:Choose time`;
const TIMES = $localize`:@@adw.time-entry.times:Times`;

/**
 * A time of day typed in hour, minute and AM / PM segments (APG Spinbutton
 * for each), or picked from a list (decision 0064). The value is minutes since
 * midnight, or null when empty.
 *
 * ```html
 * <adw-time-entry aria-label="Start time" [step]="15" [unavailable]="[{ start: 720, end: 780 }]" [(value)]="start" />
 * ```
 *
 * Each segment is a tab stop: Up / Down step it (minutes by `step`, carrying
 * into the hour), Home / End go to its ends, digits type it and move on,
 * A / P set the period, Backspace clears it; Left / Right move between
 * segments (mirrored in RTL). 12- or 24-hour, the segment order and the
 * digits come from the locale (Intl); `hourCycle` overrides the clock. The
 * clock button opens a list of times every `listStep` minutes. `min`, `max`
 * and `unavailable` (end-exclusive ranges that may wrap past midnight,
 * decision 0051) make a value invalid rather than changing it; unavailable
 * times stay in the list, disabled, and reachable by arrows. Angular forms
 * (value and validator, errors `adwTimeMin`, `adwTimeMax`,
 * `adwTimeUnavailable`, each with a `message`).
 *
 * With `allowOverride` (decision 0070) an unavailable time can be typed or
 * picked from the list anyway. It is an error first; in an `adw-form-field`
 * the message offers an "Override" link (outside one, call
 * `confirmOverride()`). Once confirmed, the error goes, the entry turns
 * `warning` (yellow), and `override()` / `(overrideChange)` give its range and
 * reason, so the app can send the override along with the value. Another
 * time needs a new confirmation. `min` and `max` stay hard limits.
 */
@Component({
  selector: 'adw-time-entry',
  exportAs: 'adwTimeEntry',
  imports: [AdwIcon, AdwPopover],
  template: `
    <span
      #field
      class="adw-entry-wrapper time-field"
      role="group"
      data-ac-field-target
      [class]="statusClass()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledby()"
      [attr.aria-describedby]="describedBy()"
      [attr.aria-invalid]="isInvalid() ? 'true' : null"
      (click)="onFieldClick($event)"
    >
      <span class="segments" [class.empty]="isEmpty()">
        @for (part of parts(); track $index) {
          @if (part.type === 'literal') {
            <span class="literal" aria-hidden="true">{{ part.text }}</span>
          } @else {
            <span
              #segment
              class="segment"
              role="spinbutton"
              [attr.data-segment]="part.type"
              [attr.tabindex]="isDisabled() ? -1 : 0"
              [attr.aria-label]="segmentLabel(part.type)"
              [attr.aria-valuemin]="segmentMin(part.type)"
              [attr.aria-valuemax]="segmentMax(part.type)"
              [attr.aria-valuenow]="segmentNow(part.type)"
              [attr.aria-valuetext]="segmentValueText(part.type)"
              [attr.aria-disabled]="isDisabled() ? 'true' : null"
              [attr.aria-readonly]="readonly() ? 'true' : null"
              (keydown)="onSegmentKeydown($event, part.type)"
              (blur)="onSegmentBlur()"
              >{{ segmentText(part.type) }}</span
            >
          }
        }
      </span>
      @if (showList()) {
        <button
          #listButton
          type="button"
          class="adw-entry-icon"
          aria-haspopup="listbox"
          [attr.aria-label]="chooseLabel"
          [attr.aria-expanded]="listOpen()"
          [attr.aria-controls]="listOpen() ? listId : null"
          [disabled]="isDisabled() || readonly()"
          (click)="toggleList()"
        >
          <adw-icon name="clock-symbolic" />
        </button>
      } @else {
        <adw-icon name="clock-symbolic" />
      }
    </span>
    <adw-popover #popover [role]="null" [hasArrow]="false" (closed)="onListClosed()">
      <div
        #list
        class="adw-time-list"
        role="listbox"
        tabindex="0"
        [id]="listId"
        [attr.aria-label]="timesLabel"
        [attr.aria-activedescendant]="activeOptionId()"
        (keydown)="onListKeydown($event)"
      >
        @for (option of options(); track option.minutes) {
          <div
            class="adw-time-option"
            role="option"
            [id]="listId + '-' + option.minutes"
            [class.active]="option.minutes === active()"
            [class.unavailable]="option.unavailable"
            [attr.aria-selected]="option.minutes === value()"
            [attr.aria-disabled]="option.unavailable && !allowOverride() ? 'true' : null"
            (mousedown)="$event.preventDefault()"
            (click)="pick(option.minutes)"
          >
            {{ option.label }}
            @if (option.unavailable && allowOverride()) {
              <span class="visually-hidden">{{ unavailableOption }}</span>
            }
          </div>
        }
      </div>
    </adw-popover>
    @if (override(); as o) {
      @if (!presenter) {
        <span class="visually-hidden" [id]="overrideId">{{ overrideText(o.message) }}</span>
      }
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwTimeEntry), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => AdwTimeEntry), multi: true },
    { provide: ADW_OVERRIDABLE, useExisting: forwardRef(() => AdwTimeEntry) },
  ],
  host: {
    class: 'adw-time-entry',
    '[class.disabled]': 'isDisabled()',
    '[class.overridden]': 'overridden()',
  },
})
export class AdwTimeEntry implements ControlValueAccessor, Validator, AdwOverridable {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwEntryWrapperStyles, __AdwTimeEntryStyles);
  private readonly locale = inject(LOCALE_ID);
  protected readonly presenter = inject(__ADW_OVERRIDE_PRESENTER, { optional: true });
  private readonly dir = inject(Directionality, { optional: true });
  private readonly injector = inject(Injector);

  /** Minutes since midnight (0–1439), or null when empty. */
  readonly value = model<number | null>(null);
  /** Minutes the Up / Down keys step the minutes by (and the list's least step). */
  readonly step = input(1, { transform: numberAttribute });
  /** Minutes between the times in the list; by default `step`, at least 15. */
  readonly listStep = input<number | null, unknown>(null, {
    transform: __optionalNumber,
  });
  /** Earliest valid time, in minutes since midnight. */
  readonly min = input<number | null>(null);
  /** Latest valid time, in minutes since midnight. */
  readonly max = input<number | null>(null);
  /** Times that can't be chosen: end-exclusive ranges that may wrap past midnight (decision 0051). */
  readonly unavailable = input<readonly AdwTimeRange[]>([]);
  /**
   * Lets the user choose an unavailable time anyway (decision 0070). Set it
   * only where overriding is allowed; the override is reported, not hidden.
   */
  readonly allowOverride = input(false, { transform: booleanAttribute });
  /** 12- or 24-hour clock; `auto` (default) follows the locale. */
  readonly hourCycle = input<TimeHourCycle>('auto');
  /** The clock button with a list of times. */
  readonly showList = input(true, { transform: booleanAttribute });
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
  /** Emitted when the value starts or stops overriding an unavailable time (null when it stops). */
  readonly overrideChange = output<AdwTimeOverride | null>();

  protected readonly chooseLabel = CHOOSE;
  protected readonly unavailableOption = $localize`:@@adw.time-entry.unavailable-option:, unavailable`;
  protected readonly timesLabel = TIMES;
  protected readonly listId = uniqueId('adw-time-list');

  private readonly field = viewChild.required<ElementRef<HTMLElement>>('field');
  private readonly segments = viewChildren<ElementRef<HTMLElement>>('segment');
  private readonly popover = viewChild.required(AdwPopover);
  private readonly listEl = viewChild.required<ElementRef<HTMLElement>>('list');
  private readonly listButton = viewChild<ElementRef<HTMLElement>>('listButton');

  /** Whether the clock has 12 hours. */
  readonly hour12 = computed(() => {
    const cycle = this.hourCycle();
    return cycle === 'auto' ? uses12Hour(this.locale) : cycle === '12';
  });

  /** The hour typed so far (0–23), kept while the minutes are still empty. */
  private readonly hour = linkedSignal<number | null>(() => {
    const v = this.value();
    return v === null ? null : Math.floor(wrapMinutes(v) / 60);
  });
  private readonly minute = linkedSignal<number | null>(() => {
    const v = this.value();
    return v === null ? null : wrapMinutes(v) % 60;
  });
  /** The period chosen before the hour is typed (12-hour clock). */
  private readonly pendingPm = signal(false);
  private readonly pm = computed(() => {
    const h = this.hour();
    return h === null ? this.pendingPm() : h >= 12;
  });

  private readonly digits = computed(
    () => new Intl.NumberFormat(this.locale, { minimumIntegerDigits: 2, useGrouping: false }),
  );
  private readonly periods = computed(() => {
    const fmt = new Intl.DateTimeFormat(this.locale, { hour: 'numeric', hour12: true });
    const text = (h: number) =>
      fmt.formatToParts(new Date(2000, 0, 1, h)).find((p) => p.type === 'dayPeriod')?.value ?? (h < 12 ? 'AM' : 'PM');
    return { am: text(9), pm: text(21) };
  });

  /** The segments and separators in the locale's order (Intl). */
  protected readonly parts = computed<Part[]>(() => {
    const fmt = new Intl.DateTimeFormat(this.locale, { hour: 'numeric', minute: '2-digit', hour12: this.hour12() });
    const out: Part[] = [];
    for (const p of fmt.formatToParts(new Date(2000, 0, 1, 9, 5))) {
      if (p.type === 'hour') out.push({ type: 'hour', text: '' });
      else if (p.type === 'minute') out.push({ type: 'minute', text: '' });
      else if (p.type === 'dayPeriod') out.push({ type: 'period', text: '' });
      else if (p.type === 'literal') out.push({ type: 'literal', text: p.value });
    }
    // Separators at the ends are dropped (the entry pads them).
    while (out[0]?.type === 'literal') out.shift();
    while (out.at(-1)?.type === 'literal') out.pop();
    return out;
  });

  private readonly segmentOrder = computed(() =>
    this.parts()
      .filter((p) => p.type !== 'literal')
      .map((p) => p.type as TimeSegment),
  );

  private readonly unavailableSet = computed(() => new __TimeRangeSet(this.unavailable()));
  /** Every check on the value, before any override. */
  private readonly checks = computed<AdwTimeErrors | null>(() =>
    validateTime(
      this.value(),
      { min: this.min(), max: this.max(), unavailable: this.unavailableSet() },
      this.locale,
      this.hour12(),
    ),
  );
  /** The unavailable time the value is, when `allowOverride` lets it be overridden. */
  private readonly overridable = computed<AdwTimeOverride | null>(() =>
    this.allowOverride() ? (this.checks()?.adwTimeUnavailable ?? null) : null,
  );
  /** The time whose override the user confirmed, or null. */
  private readonly confirmedTime = signal<number | null>(null);
  /** The unavailable time the value overrides, once confirmed; else null. */
  readonly override = computed<AdwTimeOverride | null>(() => {
    const o = this.overridable();
    return o && this.value() === this.confirmedTime() ? o : null;
  });
  /** Whether the value overrides an unavailable time (confirmed). */
  readonly overridden = computed(() => this.override() !== null);
  readonly overrideNeeded = computed(() => (this.overridden() ? null : (this.overridable()?.message ?? null)));
  readonly overrideMessage = computed(() => this.override()?.message ?? null);
  /** The value's errors (min, max, unavailable unless overridden), or null. */
  readonly errors = computed<AdwTimeErrors | null>(() => (this.overridden() ? null : this.checks()));
  protected readonly isInvalid = computed(() => this.invalid() || this.errors() !== null);
  protected readonly statusClass = computed(() =>
    __statusClass(this.isInvalid(), this.overridden() ? 'warning' : this.variant()),
  );
  protected readonly overrideId = uniqueId('adw-time-entry-override');
  protected readonly overrideText = __overrideDescription;
  protected readonly describedBy = computed(
    () => [this.ariaDescribedby(), this.overridden() && !this.presenter ? this.overrideId : null].filter(Boolean).join(' ') || null,
  );

  /** Confirms the override of the unavailable time the value is (with `allowOverride`). */
  confirmOverride(): void {
    if (!this.overridable()) return;
    this.confirmedTime.set(this.value());
    this.onValidatorChange();
  }

  /** Takes the confirmation back: the unavailable time is an error again. */
  cancelOverride(): void {
    if (this.confirmedTime() === null) return;
    this.confirmedTime.set(null);
    this.onValidatorChange();
  }
  protected readonly isEmpty = computed(() => this.hour() === null && this.minute() === null);

  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  /** Digits typed so far, and the segment they were typed into. */
  private buffer = '';
  private bufferSegment: TimeSegment | null = null;
  private onChange: (value: number | null) => void = () => {};
  private onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  // ----------------------------------------------------------------- list

  protected readonly listOpen = signal(false);
  /** The option with the list's focus (aria-activedescendant). */
  protected readonly active = signal<number | null>(null);
  protected readonly activeOptionId = computed(() => {
    const a = this.active();
    return this.listOpen() && a !== null ? `${this.listId}-${a}` : null;
  });
  protected readonly options = computed(() => {
    const step = Math.max(1, this.listStep() ?? Math.max(15, this.step()));
    const min = this.min() ?? 0;
    const max = this.max() ?? DAY_MINUTES - 1;
    const set = this.unavailableSet();
    const out: { minutes: number; label: string; unavailable: boolean }[] = [];
    for (let m = Math.ceil(min / step) * step; m <= max && m < DAY_MINUTES; m += step) {
      out.push({ minutes: m, label: formatTime(m, this.locale, this.hour12()), unavailable: set.has(m) });
    }
    return out;
  });

  constructor() {
    // Forms re-run the validator when the rules change.
    effect(() => {
      this.min();
      this.max();
      this.unavailableSet();
      this.allowOverride();
      untracked(() => this.onValidatorChange());
    });
    // Reports the override as it starts, changes or stops.
    let last: AdwTimeOverride | null = null;
    effect(() => {
      const o = this.override();
      if (o?.range === last?.range && o?.message === last?.message) return;
      last = o;
      untracked(() => this.overrideChange.emit(o));
    });
    afterNextRender(() => {
      const popover = this.popover();
      popover.__align.set('start');
      popover.__gap.set(6);
      popover.__position.set('below');
      popover.__owner.set(this.field().nativeElement);
    });
  }

  // ------------------------------------------------------------- segments

  protected segmentLabel(type: TimeSegment): string {
    return type === 'hour' ? HOURS : type === 'minute' ? MINUTES : PERIOD;
  }

  protected segmentMin(type: TimeSegment): number {
    return type === 'hour' ? (this.hour12() ? 1 : 0) : 0;
  }

  protected segmentMax(type: TimeSegment): number {
    return type === 'hour' ? (this.hour12() ? 12 : 23) : type === 'minute' ? 59 : 1;
  }

  protected segmentNow(type: TimeSegment): number | null {
    if (type === 'hour') {
      const h = this.hour();
      return h === null ? null : this.hour12() ? h % 12 || 12 : h;
    }
    if (type === 'minute') return this.minute();
    return this.hour() === null ? null : this.pm() ? 1 : 0;
  }

  protected segmentText(type: TimeSegment): string {
    if (type === 'period') {
      if (this.hour() === null && !this.periodChosen()) return '--';
      return this.pm() ? this.periods().pm : this.periods().am;
    }
    const n = this.segmentNow(type);
    return n === null ? '--' : this.digits().format(n);
  }

  protected segmentValueText(type: TimeSegment): string {
    const text = this.segmentText(type);
    return text === '--' ? EMPTY : text;
  }

  /** Whether the period was set while the hour is still empty. */
  private readonly periodChosen = signal(false);

  protected onSegmentKeydown(event: KeyboardEvent, type: TimeSegment): void {
    if (this.isDisabled()) return;
    const rtl = this.dir?.value === 'rtl';
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowRight': {
        event.preventDefault();
        const forward = (event.key === 'ArrowRight') !== rtl;
        this.focusSegment(type, forward ? 1 : -1);
        return;
      }
      case 'ArrowUp':
      case 'ArrowDown':
      case 'PageUp':
      case 'PageDown':
      case 'Home':
      case 'End':
        event.preventDefault();
        if (this.readonly()) return;
        if (event.altKey && event.key === 'ArrowDown') {
          this.openList();
          return;
        }
        this.buffer = '';
        this.stepSegment(type, event.key);
        return;
      case 'Backspace':
      case 'Delete':
        event.preventDefault();
        if (this.readonly()) return;
        this.buffer = '';
        this.clearSegment(type);
        return;
    }
    if (this.readonly() || hasModifierKey(event, 'ctrlKey', 'metaKey', 'altKey')) return;
    const digit = digitOf(event.key);
    if (digit !== null && type !== 'period') {
      event.preventDefault();
      this.typeDigit(type, digit);
      return;
    }
    if (type === 'period' && event.key.length === 1) {
      const k = event.key.toLocaleLowerCase(this.locale);
      const { am, pm } = this.periods();
      const isAm = k === 'a' || k === am.charAt(0).toLocaleLowerCase(this.locale);
      const isPm = k === 'p' || k === pm.charAt(0).toLocaleLowerCase(this.locale);
      if (isAm !== isPm) {
        event.preventDefault();
        this.setPm(isPm);
      }
    }
  }

  protected onSegmentBlur(): void {
    this.buffer = '';
    this.onTouched();
  }

  /** Steps a segment with Up / Down (PageUp / PageDown: hours by 1 from minutes too) or goes to an end. */
  private stepSegment(type: TimeSegment, key: string): void {
    const up = key === 'ArrowUp' || key === 'PageUp';
    if (type === 'period') {
      if (key === 'Home') this.setPm(false);
      else if (key === 'End') this.setPm(true);
      else this.setPm(!this.pm());
      return;
    }
    const h = this.hour();
    const m = this.minute();
    const step = Math.max(1, this.step());
    if (type === 'hour') {
      // The segment's ends: 1 and 12 of the same period on a 12-hour clock, 0 and 23 otherwise.
      const offset = this.pm() ? 12 : 0;
      const first = this.hour12() ? 1 + offset : 0;
      const last = this.hour12() ? offset : 23; // "12" is hour 0 (AM) or 12 (PM)
      if (key === 'Home') this.setHour(first);
      else if (key === 'End') this.setHour(last);
      else if (h === null) this.setHour(up ? first : last);
      else this.setHour((h + (up ? 1 : -1) + 24) % 24);
      return;
    }
    if (key === 'Home') return this.setMinute(0);
    if (key === 'End') return this.setMinute(60 - step >= 0 ? Math.floor(59 / step) * step : 0);
    if (m === null) return this.setMinute(up ? 0 : Math.floor(59 / step) * step);
    // Snap to the step, carrying into the hour (gcal-time-selector.c wraps the time).
    const snapped = up ? Math.floor(m / step) * step + step : Math.ceil(m / step) * step - step;
    if (h === null) {
      this.setMinute(((snapped % 60) + 60) % 60);
      return;
    }
    const total = wrapMinutes(h * 60 + snapped);
    this.set(Math.floor(total / 60), total % 60);
  }

  private typeDigit(type: TimeSegment, digit: number): void {
    if (this.bufferSegment !== type) this.buffer = '';
    this.bufferSegment = type;
    this.buffer = (this.buffer + digit).slice(-2);
    const n = Number(this.buffer);
    const twelve = this.hour12();
    const max = type === 'hour' ? (twelve ? 12 : 23) : 59;
    if (type === 'hour') {
      if (twelve ? n >= 1 && n <= 12 : n <= 23) this.setHour(twelve ? (n % 12) + (this.pm() ? 12 : 0) : n);
    } else if (n <= 59) {
      this.setMinute(n);
    }
    // Done when two digits are typed or no second digit could follow.
    if (this.buffer.length === 2 || n * 10 > max) {
      this.buffer = '';
      this.focusSegment(type, 1);
    }
  }

  private clearSegment(type: TimeSegment): void {
    if (type === 'period') {
      this.periodChosen.set(false);
      this.pendingPm.set(false);
      if (this.hour() !== null && this.hour()! >= 12) this.setHour(this.hour()! - 12);
      return;
    }
    if (type === 'hour') this.set(null, this.minute());
    else this.set(this.hour(), null);
  }

  private setPm(pm: boolean): void {
    this.periodChosen.set(true);
    const h = this.hour();
    if (h === null) {
      this.pendingPm.set(pm);
      return;
    }
    if (pm !== h >= 12) this.setHour((h + 12) % 24);
  }

  private setHour(h: number): void {
    this.set(h, this.minute() ?? 0);
  }

  private setMinute(m: number): void {
    this.set(this.hour(), m);
  }

  /** Sets the segments; the value follows when both are set, else it is null. */
  private set(hour: number | null, minute: number | null): void {
    const next = hour !== null && minute !== null ? hour * 60 + minute : null;
    if (next !== this.value()) {
      this.value.set(next);
      this.onChange(next);
    }
    // After the value: setting it resets the linked segments.
    this.hour.set(hour);
    this.minute.set(minute);
  }

  private focusSegment(from: TimeSegment, delta: number): void {
    const order = this.segmentOrder();
    const next = order[order.indexOf(from) + delta];
    if (!next) return;
    this.segments()
      .find((s) => s.nativeElement.dataset['segment'] === next)
      ?.nativeElement.focus();
  }

  /** Focuses the first segment. */
  focus(): void {
    this.segments()[0]?.nativeElement.focus();
  }

  protected onFieldClick(event: MouseEvent): void {
    if (this.isDisabled()) return;
    const target = event.target as HTMLElement;
    if (target.closest('.segment, button')) return;
    this.focus();
  }

  // ----------------------------------------------------------------- list

  protected toggleList(): void {
    if (this.listOpen()) this.popover().hide();
    else this.openList();
  }

  /** Opens the list of times, with the chosen (or nearest) time active. */
  openList(): void {
    if (this.isDisabled() || this.readonly() || !this.showList()) return;
    const options = this.options();
    const v = this.value();
    const near = v === null ? null : options.reduce<number | null>(
      (best, o) => (best === null || Math.abs(o.minutes - v) < Math.abs(best - v) ? o.minutes : best),
      null,
    );
    this.active.set(near ?? options[0]?.minutes ?? null);
    this.popover().show(this.field().nativeElement, 'none');
    this.listOpen.set(true);
    afterNextRender(
      () => {
        this.listEl().nativeElement.focus();
        this.scrollActive();
      },
      { injector: this.injector },
    );
  }

  protected onListClosed(): void {
    this.listOpen.set(false);
  }

  protected onListKeydown(event: KeyboardEvent): void {
    const options = this.options();
    const i = options.findIndex((o) => o.minutes === this.active());
    let next = i;
    switch (event.key) {
      case 'ArrowDown': next = Math.min(options.length - 1, i + 1); break;
      case 'ArrowUp': next = Math.max(0, i - 1); break;
      case 'PageDown': next = Math.min(options.length - 1, i + 4); break;
      case 'PageUp': next = Math.max(0, i - 4); break;
      case 'Home': next = 0; break;
      case 'End': next = options.length - 1; break;
      case 'Enter':
      case ' ': {
        event.preventDefault();
        const a = this.active();
        if (a !== null) this.pick(a);
        return;
      }
      default:
        return;
    }
    // Unavailable times are passed through, not skipped (decision 0051).
    event.preventDefault();
    this.active.set(options[next]?.minutes ?? null);
    this.scrollActive();
  }

  /** Chooses a time from the list (not an unavailable one, unless overrides are allowed) and closes it. */
  protected pick(minutes: number): void {
    if (this.unavailableSet().has(minutes) && !this.allowOverride()) return;
    this.set(Math.floor(minutes / 60), minutes % 60);
    this.onTouched();
    this.popover().hide(false);
    this.listButton()?.nativeElement.focus();
  }

  private scrollActive(): void {
    afterNextRender(
      () => this.listEl().nativeElement.querySelector('.adw-time-option.active')?.scrollIntoView?.({ block: 'nearest' }),
      { injector: this.injector },
    );
  }

  // ---------------------------------------------------------------- forms

  writeValue(value: number | null): void {
    this.value.set(value === null || value === undefined ? null : wrapMinutes(value));
  }

  registerOnChange(fn: (value: number | null) => void): void {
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
