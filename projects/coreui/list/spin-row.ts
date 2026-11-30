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
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiSpinButton, type SpinButtonFormat, type SpinButtonParse } from 'commonpoint-health-coreui/spin-button';
import { __CpuiValueActionRow, ROW_TITLE } from './action-row';
import { CPUI_LIST_ROW, ROW_ACTIVATOR } from './list-base';
import { type StatusVariant, __loadStyles, __optionalNumber, __trackInvalid } from 'commonpoint-health-coreui';
import { __CpuiActionRowStyles } from './action-row-styles';
import { __CpuiListStyles } from './list-styles';
import { __CpuiRowsStyles } from './rows-styles';

/**
 * An action row with a spin button (CpuiSpinRow): the number field is named by
 * the row's title, and a click elsewhere on the row focuses it. The spin
 * button's keys and buttons work as in `cpui-spin-button`. Works with Angular
 * forms (`number | null`) or `[(value)]`. `parse` / `format` customise the
 * text as on the spin button (CpuiSpinRow::input / ::output).
 *
 * ```html
 * <cpui-boxed-list>
 *   <cpui-spin-row title="Dose" subtitle="mg" [min]="0" [max]="500" [step]="5" [(value)]="dose" />
 * </cpui-boxed-list>
 * ```
 */
@Component({
  selector: 'cpui-spin-row',
  exportAs: 'cpuiSpinRow',
  imports: [CpuiIcon, CpuiSpinButton],
  template: `${ROW_ACTIVATOR}
    <div class="content">
      <div class="header">
        ${ROW_TITLE}
        <div class="suffixes">
          <ng-content select="[cpuiRowSuffix]" />
          <cpui-spin-button
            [value]="value()" (valueChange)="setValue($event)"
            [min]="min()" [max]="max()" [step]="step()" [page]="page()" [digits]="digits()"
            [wrap]="wrap()" [snapToTicks]="snapToTicks()"
            [parse]="parse()" [format]="format()" [inputMode]="inputMode()"
            [disabled]="isDisabled()" [readonly]="readonly()" [invalid]="invalid()" [variant]="variant()"
            [aria-labelledby]="labelId()" [aria-describedby]="descriptionId()"
            (wrapped)="wrapped.emit()" />
        </div>
      </div>
      <ng-content select="[cpuiRowBody]" />
    </div>`,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: CPUI_LIST_ROW, useExisting: forwardRef(() => CpuiSpinRow) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CpuiSpinRow), multi: true },
  ],
  host: {
    class: 'cpui-spin-row spin',
    '[class.focused]': 'editing()',
    '(focusin)': 'editing.set(true)',
    '(focusout)': 'editing.set(false); onTouched()',
  },
})
export class CpuiSpinRow extends __CpuiValueActionRow<number | null> implements OnInit {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiListStyles, __CpuiActionRowStyles, __CpuiRowsStyles);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly spin = viewChild(CpuiSpinButton, { read: ElementRef });

  /** The value (`null` when empty). */
  readonly value = model<number | null>(null);
  /** Lowest value. */
  readonly min = input<number | null, unknown>(null, { transform: __optionalNumber });
  /** Highest value. */
  readonly max = input<number | null, unknown>(null, { transform: __optionalNumber });
  /** Change per arrow key or button press. */
  readonly step = input(1, { transform: numberAttribute });
  /** Change per Page Up / Down (default 10 steps). */
  readonly page = input<number | null, unknown>(null, { transform: __optionalNumber });
  /** Decimal places shown. */
  readonly digits = input(0, { transform: numberAttribute });
  /** Wrap around at the limits. */
  readonly wrap = input(false, { transform: booleanAttribute });
  /** Round typed values to the nearest step. */
  readonly snapToTicks = input(false, { transform: booleanAttribute });
  /** The value shows and can be focused and copied, but not changed; see CpuiSpinButton `readonly`. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Custom text → value conversion (CpuiSpinRow::input); see CpuiSpinButton `parse`. */
  readonly parse = input<SpinButtonParse | null>(null);
  /** Custom value → text conversion (CpuiSpinRow::output); see CpuiSpinButton `format`. */
  readonly format = input<SpinButtonFormat | null>(null);
  /** The on-screen keyboard; see CpuiSpinButton `inputMode`. */
  readonly inputMode = input<'decimal' | 'numeric' | 'text' | null>(null);
  /** A status colour for the spin button (decision 0068); see `cpui-spin-button`. */
  readonly variant = input<StatusVariant | null>(null);
  /** The value wrapped around a limit. */
  readonly wrapped = output<void>();

  /** Focus is inside the spin button (GTK's `.focused`). */
  protected readonly editing = signal(false);
  protected readonly invalid = signal(false);

  protected override ownControl(): HTMLElement | null {
    return this.spin()?.nativeElement.querySelector('.cpui-spin-button-text') ?? null;
  }

  ngOnInit(): void {
    __trackInvalid(this.injector, this.destroyRef, this.invalid);
  }

  protected setValue(value: number | null): void {
    this.value.set(value);
    this.onChange(value);
  }

  writeValue(value: number | null): void {
    this.value.set(value ?? null);
  }
}
