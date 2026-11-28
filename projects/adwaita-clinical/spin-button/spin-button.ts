// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkspinbutton.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  LOCALE_ID,
  OnInit,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, NgControl } from '@angular/forms';
import { AdwIcon } from 'adwaita-clinical/icon';
import { NumberText } from './number-format';
import { __statusClass, type StatusVariant } from 'adwaita-clinical';

// gtkspinbutton.c TIMEOUT_INITIAL, TIMEOUT_REPEAT
const TIMEOUT_INITIAL = 500;
const TIMEOUT_REPEAT = 50;
const EPSILON = 1e-10;

const DECREASE = $localize`:@@adw.spin-button.decrease:Decrease`;
const INCREASE = $localize`:@@adw.spin-button.increase:Increase`;

/**
 * Turns the typed text into a value (GtkSpinButton::input): a number, `null`
 * for an empty field, `NaN` when the text is not valid (it is reverted, as
 * GTK_INPUT_ERROR), or `undefined` to fall back to the default number parsing.
 */
export type SpinButtonParse = (text: string) => number | null | undefined;
/**
 * The text shown for a value (GtkSpinButton::output); `null` / `undefined`
 * falls back to the default number formatting.
 */
export type SpinButtonFormat = (value: number) => string | null | undefined;

const optionalNumber = (v: unknown): number | null =>
  v === null || v === undefined || v === '' ? null : numberAttribute(v, NaN);

/**
 * A numeric field with decrease / increase buttons (GtkSpinButton,
 * APG Spinbutton). The value is a number or null; bind it with `[(value)]`
 * or Angular forms.
 *
 * ```html
 * <label for="dose">Dose (mg)</label>
 * <adw-spin-button inputId="dose" [min]="0" [max]="500" [step]="5" [digits]="1" [formControl]="dose" />
 * ```
 *
 * Keyboard (in the text): ↑ / ↓ step, Page Up / Page Down page, Ctrl+Home /
 * Ctrl+End go to the minimum / maximum. Typed text is applied on Enter or when
 * the field loses focus: clamped to the range, snapped to `step` with
 * `snapToTicks`; text that is not a number is reverted. Numbers are formatted
 * and parsed for the app's `LOCALE_ID` with `digits` decimals; `parse` and
 * `format` replace that (GtkSpinButton's input / output signals), e.g. to show
 * minutes as "08:30". The formatted text is the field's `aria-valuetext`.
 *
 * The buttons repeat while held and are not tab stops (the arrow keys do the
 * same). Label the field with `<label for>` + `inputId`, `aria-label` or
 * `aria-labelledby` (passed to the text field, as is `aria-describedby`).
 */
@Component({
  selector: 'adw-spin-button',
  exportAs: 'adwSpinButton',
  imports: [AdwIcon, NgTemplateOutlet],
  template: `
    @if (vertical()) {
      <ng-container [ngTemplateOutlet]="up" />
    }
    <input
      #text
      class="adw-spin-button-text"
      type="text"
      [attr.inputmode]="inputModeAttr()"
      autocomplete="off"
      role="spinbutton"
      [id]="inputId()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledby()"
      [attr.aria-describedby]="ariaDescribedby()"
      [attr.aria-valuenow]="value()"
      [attr.aria-valuemin]="min()"
      [attr.aria-valuemax]="max()"
      [attr.aria-valuetext]="value() === null ? null : formatted()"
      [attr.aria-invalid]="isInvalid() ? 'true' : null"
      [disabled]="isDisabled()"
      [value]="shown()"
      [style.--ac-spin-chars]="chars()"
      (input)="draft.set(text.value)"
      (keydown)="onKeydown($event)"
      (blur)="commit(); onTouched()"
    />
    @if (!vertical()) {
      <ng-container [ngTemplateOutlet]="down" />
      <ng-container [ngTemplateOutlet]="up" />
    } @else {
      <ng-container [ngTemplateOutlet]="down" />
    }

    <ng-template #down>
      <button
        type="button"
        class="adw-spin-button-button down"
        tabindex="-1"
        [attr.aria-label]="decreaseLabel"
        [disabled]="isDisabled() || !canDecrease()"
        (pointerdown)="press($event, -1)"
        (click)="assistiveClick($event, -1)"
      >
        <adw-icon name="value-decrease-symbolic" />
      </button>
    </ng-template>
    <ng-template #up>
      <button
        type="button"
        class="adw-spin-button-button up"
        tabindex="-1"
        [attr.aria-label]="increaseLabel"
        [disabled]="isDisabled() || !canIncrease()"
        (pointerdown)="press($event, 1)"
        (click)="assistiveClick($event, 1)"
      >
        <adw-icon name="value-increase-symbolic" />
      </button>
    </ng-template>
  `,
  styleUrl: './spin-button.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwSpinButton), multi: true }],
  host: {
    class: 'adw-spin-button numeric',
    '[class.vertical]': 'vertical()',
    '[class]': 'statusClass()',
    '[class.disabled]': 'isDisabled()',
    // The labels belong to the text field, not the wrapper.
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[attr.aria-describedby]': 'null',
    '(pointerup)': 'release()',
    '(pointercancel)': 'release()',
    '(pointerleave)': 'release()',
  },
})
export class AdwSpinButton implements ControlValueAccessor, OnInit {
  private readonly locale = inject(LOCALE_ID);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  /** The value (GtkSpinButton:value); null when the field is empty. */
  readonly value = model<number | null>(null);
  /** Lowest value (GtkAdjustment:lower); null for none. */
  readonly min = input<number | null, unknown>(null, { transform: optionalNumber });
  /** Highest value (GtkAdjustment:upper); null for none. */
  readonly max = input<number | null, unknown>(null, { transform: optionalNumber });
  /** Arrow keys and buttons (GtkAdjustment:step-increment). */
  readonly step = input(1, { transform: numberAttribute });
  /** Page Up / Page Down (GtkAdjustment:page-increment); defaults to 10 steps. */
  readonly page = input<number | null, unknown>(null, { transform: optionalNumber });
  /** Decimals shown (GtkSpinButton:digits). */
  readonly digits = input(0, { transform: numberAttribute });
  /** Go round from the maximum to the minimum and back (GtkSpinButton:wrap). Needs both limits. */
  readonly wrap = input(false, { transform: booleanAttribute });
  /** Round typed values to the nearest step from the minimum (GtkSpinButton:snap-to-ticks). */
  readonly snapToTicks = input(false, { transform: booleanAttribute });
  /** Buttons above and below the text (vertical GtkSpinButton). */
  readonly vertical = input(false, { transform: booleanAttribute });
  /** Disables the field. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** `id` of the text field, for `<label for>`. */
  readonly inputId = input<string | null>(null);
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
  /** Passed to the text field. */
  readonly ariaDescribedby = input<string | null>(null, { alias: 'aria-describedby' });
  /** Custom text → value conversion (GtkSpinButton::input). Default: locale numbers. */
  readonly parse = input<SpinButtonParse | null>(null);
  /** Custom value → text conversion (GtkSpinButton::output). Default: locale numbers with `digits`. */
  readonly format = input<SpinButtonFormat | null>(null);
  /**
   * The on-screen keyboard (`inputmode`). Default: `decimal`, or `text` when
   * `parse` is set (custom text may need other characters, e.g. ":").
   */
  readonly inputMode = input<'decimal' | 'numeric' | 'text' | null>(null);
  /** Stepping went round from one limit to the other (GtkSpinButton::wrapped). */
  readonly wrapped = output<void>();

  private readonly textEl = viewChild.required<ElementRef<HTMLInputElement>>('text');
  protected readonly decreaseLabel = DECREASE;
  protected readonly increaseLabel = INCREASE;

  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  private readonly controlInvalid = signal(false);
  /**
   * Shows the control as invalid regardless of its own form control: for
   * components that wrap it, such as the switch and spin rows.
   */
  readonly invalid = input(false, { transform: booleanAttribute });
  /**
   * A status colour (decision 0068), e.g. `warning` for a value outside the
   * reference range. A failed validation shows `error` instead. Say what the
   * status means in the field's hint; colour alone does not (WCAG 1.4.1).
   */
  readonly variant = input<StatusVariant | null>(null);
  protected readonly isInvalid = computed(() => this.invalid() || this.controlInvalid());
  protected readonly statusClass = computed(() => __statusClass(this.isInvalid(), this.variant()));

  private readonly numberText = computed(() => new NumberText(this.locale, this.digits()));
  /** The text for a value: `format`, else the locale number. */
  private readonly toText = computed(() => {
    const t = this.numberText();
    const format = this.format();
    return (v: number | null): string => (v === null ? '' : (format?.(v) ?? t.toText(v)));
  });
  /** The text for the current value. */
  protected readonly formatted = computed(() => this.toText()(this.value()));
  protected readonly inputModeAttr = computed(() => this.inputMode() ?? (this.parse() ? 'text' : 'decimal'));
  /** What the field shows: the user's unapplied text, else the formatted value. */
  protected readonly draft = linkedSignal(() => this.formatted());
  protected readonly shown = computed(() => this.draft());
  /** Width in characters, from the longest formatted limit (GTK sizes the text from its range). */
  protected readonly chars = computed(() => {
    const toText = this.toText();
    const lengths = [this.min(), this.max(), this.value()].map((v) => toText(v).length);
    return Math.max(2, ...lengths);
  });

  protected readonly canIncrease = computed(() => {
    const v = this.value(), max = this.max();
    return this.wrap() || max === null || v === null || max - v > EPSILON;
  });
  protected readonly canDecrease = computed(() => {
    const v = this.value(), min = this.min();
    return this.wrap() || min === null || v === null || v - min > EPSILON;
  });

  private onChange: (value: number | null) => void = () => {};
  protected onTouched: () => void = () => {};
  private timer: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.release());
    // Looked up here, not injected: NgControl depends on this accessor.
    const control = this.injector.get(NgControl, null, { self: true, optional: true })?.control;
    if (!control) return;
    const update = () => this.controlInvalid.set(control.invalid && (control.touched || control.dirty));
    update();
    const sub = control.events.subscribe(update);
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }

  /** Steps by `count` steps (negative to decrease), as the buttons and arrow keys do. */
  spin(count: number): void {
    if (this.isDisabled()) return;
    this.commit();
    this.stepBy(count * this.step());
  }

  /** Applies the typed text (gtk_spin_button_update): parse, clamp, snap. */
  commit(): void {
    const text = this.textEl().nativeElement.value;
    const custom = this.parse()?.(text);
    const parsed = custom !== undefined ? custom : this.numberText().parse(text);
    if (parsed === null) {
      this.setValue(null);
    } else if (Number.isNaN(parsed)) {
      this.draft.set(this.formatted()); // not a number: revert
    } else {
      this.setValue(this.snap(this.clamp(parsed)));
    }
    this.draft.set(this.formatted());
    // The model may be unchanged (e.g. 5 typed as "5.0"): show the canonical text.
    this.textEl().nativeElement.value = this.formatted();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const page = this.page() ?? this.step() * 10;
    let delta: number | null = null;
    let target: number | null = null;
    switch (event.key) {
      case 'ArrowUp':
        delta = this.step();
        break;
      case 'ArrowDown':
        delta = -this.step();
        break;
      case 'PageUp':
        if (event.ctrlKey) target = this.max();
        else delta = page;
        break;
      case 'PageDown':
        if (event.ctrlKey) target = this.min();
        else delta = -page;
        break;
      case 'Home':
        if (event.ctrlKey) target = this.min();
        break;
      case 'End':
        if (event.ctrlKey) target = this.max();
        break;
      case 'Enter':
        this.commit();
        return;
      default:
        return;
    }
    if (delta === null && target === null) return;
    event.preventDefault();
    this.commit();
    if (target !== null) this.setValue(target);
    else if (delta !== null) this.stepBy(delta);
  }

  /** Pointer press on a button: step now, then repeat while held. */
  protected press(event: PointerEvent, direction: 1 | -1): void {
    if (event.button !== 0) return;
    event.preventDefault(); // keep the focus where it is, as GTK does
    this.release();
    this.spin(direction);
    const repeat = (delay: number) => {
      this.timer = setTimeout(() => {
        const can = direction > 0 ? this.canIncrease() : this.canDecrease();
        if (!can) return;
        this.spin(direction);
        repeat(TIMEOUT_REPEAT);
      }, delay);
    };
    repeat(TIMEOUT_INITIAL);
  }

  protected release(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
  }

  /** A click without a pointer press (assistive technology, `element.click()`). */
  protected assistiveClick(event: MouseEvent, direction: 1 | -1): void {
    if (event.detail === 0) this.spin(direction);
  }

  private stepBy(delta: number): void {
    const min = this.min(), max = this.max();
    const current = this.value() ?? this.clamp(0);
    let next = current + delta;
    // gtk_spin_button_real_spin: wrap only from the limit itself, else stop at it.
    if (this.wrap() && min !== null && max !== null) {
      if (delta > 0 && next > max + EPSILON) {
        next = Math.abs(current - max) < EPSILON ? min : max;
        if (next === min) this.wrapped.emit();
      } else if (delta < 0 && next < min - EPSILON) {
        next = Math.abs(current - min) < EPSILON ? max : min;
        if (next === max) this.wrapped.emit();
      }
    }
    this.setValue(this.clamp(this.round(next)));
  }

  private setValue(value: number | null): void {
    if (value === this.value()) return;
    this.value.set(value);
    this.onChange(value);
  }

  private clamp(v: number): number {
    const min = this.min(), max = this.max();
    if (min !== null && v < min) return min;
    if (max !== null && v > max) return max;
    return v;
  }

  private snap(v: number): number {
    if (!this.snapToTicks()) return this.round(v);
    const base = this.min() ?? 0, step = this.step();
    return this.clamp(this.round(base + Math.round((v - base) / step) * step));
  }

  /** Rounds to `digits` decimals so stepping does not accumulate float error. */
  private round(v: number): number {
    const f = 10 ** this.digits();
    return Math.round(v * f) / f;
  }

  writeValue(value: number | null): void {
    this.value.set(value ?? null);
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
}
