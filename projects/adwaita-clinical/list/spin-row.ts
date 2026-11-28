// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-spin-row.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  OnInit,
  ViewEncapsulation,
  booleanAttribute,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwSpinButton, type SpinButtonFormat, type SpinButtonParse } from 'adwaita-clinical/spin-button';
import { AdwActionRowBase, ROW_TITLE } from './action-row';
import { ADW_LIST_ROW, ROW_ACTIVATOR, trackInvalid } from './list-base';
import { type StatusVariant, __loadStyles } from 'adwaita-clinical';
import { __AdwActionRowStyles } from './action-row-styles';
import { __AdwListStyles } from './list-styles';
import { __AdwRowsStyles } from './rows-styles';

function optionalNumber(value: unknown): number | null {
  return value === null || value === undefined || value === '' ? null : numberAttribute(value);
}

/**
 * An action row with a spin button (AdwSpinRow): the number field is named by
 * the row's title, and a click elsewhere on the row focuses it. The spin
 * button's keys and buttons work as in `adw-spin-button`. Works with Angular
 * forms (`number | null`) or `[(value)]`. `parse` / `format` customise the
 * text as on the spin button (AdwSpinRow::input / ::output).
 *
 * ```html
 * <adw-boxed-list>
 *   <adw-spin-row title="Dose" subtitle="mg" [min]="0" [max]="500" [step]="5" [(value)]="dose" />
 * </adw-boxed-list>
 * ```
 */
@Component({
  selector: 'adw-spin-row',
  exportAs: 'adwSpinRow',
  imports: [AdwIcon, AdwSpinButton],
  template: `${ROW_ACTIVATOR}
    <div class="content">
      <div class="header">
        ${ROW_TITLE}
        <div class="suffixes">
          <ng-content select="[adwRowSuffix]" />
          <adw-spin-button
            [value]="value()" (valueChange)="setValue($event)"
            [min]="min()" [max]="max()" [step]="step()" [page]="page()" [digits]="digits()"
            [wrap]="wrap()" [snapToTicks]="snapToTicks()"
            [parse]="parse()" [format]="format()" [inputMode]="inputMode()"
            [disabled]="isDisabled()" [invalid]="invalid()" [variant]="variant()"
            [aria-labelledby]="labelId()" [aria-describedby]="descriptionId()"
            (wrapped)="wrapped.emit()" />
        </div>
      </div>
      <ng-content select="[adwRowBody]" />
    </div>`,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: ADW_LIST_ROW, useExisting: forwardRef(() => AdwSpinRow) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwSpinRow), multi: true },
  ],
  host: {
    class: 'adw-spin-row spin',
    '[class.focused]': 'editing()',
    '(focusin)': 'editing.set(true)',
    '(focusout)': 'editing.set(false); onTouched()',
  },
})
export class AdwSpinRow extends AdwActionRowBase implements ControlValueAccessor, OnInit {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwListStyles, __AdwActionRowStyles, __AdwRowsStyles);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly spin = viewChild(AdwSpinButton, { read: ElementRef });

  /** The value (`null` when empty). */
  readonly value = model<number | null>(null);
  /** Lowest value. */
  readonly min = input<number | null, unknown>(null, { transform: optionalNumber });
  /** Highest value. */
  readonly max = input<number | null, unknown>(null, { transform: optionalNumber });
  /** Change per arrow key or button press. */
  readonly step = input(1, { transform: numberAttribute });
  /** Change per Page Up / Down (default 10 steps). */
  readonly page = input<number | null, unknown>(null, { transform: optionalNumber });
  /** Decimal places shown. */
  readonly digits = input(0, { transform: numberAttribute });
  /** Wrap around at the limits. */
  readonly wrap = input(false, { transform: booleanAttribute });
  /** Round typed values to the nearest step. */
  readonly snapToTicks = input(false, { transform: booleanAttribute });
  /** Custom text → value conversion (AdwSpinRow::input); see AdwSpinButton `parse`. */
  readonly parse = input<SpinButtonParse | null>(null);
  /** Custom value → text conversion (AdwSpinRow::output); see AdwSpinButton `format`. */
  readonly format = input<SpinButtonFormat | null>(null);
  /** The on-screen keyboard; see AdwSpinButton `inputMode`. */
  readonly inputMode = input<'decimal' | 'numeric' | 'text' | null>(null);
  /** A status colour for the spin button (decision 0068); see `adw-spin-button`. */
  readonly variant = input<StatusVariant | null>(null);
  /** The value wrapped around a limit. */
  readonly wrapped = output<void>();

  /** Focus is inside the spin button (GTK's `.focused`). */
  protected readonly editing = signal(false);
  protected readonly invalid = signal(false);

  private onChange: (value: number | null) => void = () => {};
  protected onTouched: () => void = () => {};

  protected override ownControl(): HTMLElement | null {
    return this.spin()?.nativeElement.querySelector('.adw-spin-button-text') ?? null;
  }

  ngOnInit(): void {
    trackInvalid(this.injector, this.destroyRef, this.invalid);
  }

  protected setValue(value: number | null): void {
    this.value.set(value);
    this.onChange(value);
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
