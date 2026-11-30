// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-switch-row.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injector,
  OnInit,
  ViewEncapsulation,
  forwardRef,
  inject,
  signal,
  viewChild,
  booleanAttribute,
  input,
  output,
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiSwitch } from 'commonpoint-health-coreui/switch';
import { __CpuiValueActionRow, ROW_TITLE } from './action-row';
import { CPUI_LIST_ROW, CpuiActivatableWidget, ROW_ACTIVATOR } from './list-base';
import { __CpuiActionRowStyles } from './action-row-styles';
import { __CpuiListStyles } from './list-styles';
import { __loadStyles, __trackInvalid, __twoWay } from 'commonpoint-health-coreui';

/**
 * An action row with a switch (CpuiSwitchRow). A click anywhere on the row
 * toggles it; the switch is the keyboard stop, named by the title and
 * described by the subtitle. Works with Angular forms (boolean) or `[(active)]`.
 *
 * ```html
 * <cpui-boxed-list>
 *   <cpui-switch-row title="Notify on critical results" [(active)]="notify" />
 * </cpui-boxed-list>
 * ```
 */
@Component({
  selector: 'cpui-switch-row',
  exportAs: 'cpuiSwitchRow',
  imports: [CpuiIcon, CpuiSwitch, CpuiActivatableWidget],
  template: `${ROW_ACTIVATOR}
    <div class="content">
      <div class="header">
        ${ROW_TITLE}
        <div class="suffixes">
          <ng-content select="[cpuiRowSuffix]" />
          <button cpui-switch cpuiActivatableWidget
                  [active]="activeState()" (activeChange)="setActive($event)"
                  [disabled]="isDisabled()" [invalid]="invalid()"></button>
        </div>
      </div>
      <ng-content select="[cpuiRowBody]" />
    </div>`,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: CPUI_LIST_ROW, useExisting: forwardRef(() => CpuiSwitchRow) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CpuiSwitchRow), multi: true },
  ],
  host: {
    class: 'cpui-switch-row',
    '(focusout)': 'onTouched()',
  },
})
export class CpuiSwitchRow extends __CpuiValueActionRow<boolean> implements OnInit {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiListStyles, __CpuiActionRowStyles);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  protected override readonly ownWidget = viewChild(CpuiActivatableWidget);

  /** Whether the switch is on (CpuiSwitchRow:active). */
  readonly active = input(false, { transform: booleanAttribute });
  readonly activeChange = output<boolean>();
  /** Current `active`: follows the input; `set()` changes it from code and emits `activeChange`. */
  readonly activeState = __twoWay(this.active, this.activeChange);
  /** The bound form control is invalid and has been touched or changed. */
  protected readonly invalid = signal(false);

  ngOnInit(): void {
    __trackInvalid(this.injector, this.destroyRef, this.invalid);
  }

  protected setActive(value: boolean): void {
    this.activeState.set(value);
    this.onChange(value);
  }

  writeValue(value: boolean | null): void {
    this.activeState.set(!!value);
  }
}
