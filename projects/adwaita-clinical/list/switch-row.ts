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
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwSwitch } from 'adwaita-clinical/switch';
import { AdwActionRowBase, ROW_TITLE } from './action-row';
import { ADW_LIST_ROW, AdwActivatableWidget, ROW_ACTIVATOR } from './list-base';
import { __AdwActionRowStyles } from './action-row-styles';
import { __AdwListStyles } from './list-styles';
import { __loadStyles, __trackInvalid, __twoWay } from 'adwaita-clinical';

/**
 * An action row with a switch (AdwSwitchRow). A click anywhere on the row
 * toggles it; the switch is the keyboard stop, named by the title and
 * described by the subtitle. Works with Angular forms (boolean) or `[(active)]`.
 *
 * ```html
 * <adw-boxed-list>
 *   <adw-switch-row title="Notify on critical results" [(active)]="notify" />
 * </adw-boxed-list>
 * ```
 */
@Component({
  selector: 'adw-switch-row',
  exportAs: 'adwSwitchRow',
  imports: [AdwIcon, AdwSwitch, AdwActivatableWidget],
  template: `${ROW_ACTIVATOR}
    <div class="content">
      <div class="header">
        ${ROW_TITLE}
        <div class="suffixes">
          <ng-content select="[adwRowSuffix]" />
          <button adw-switch adwActivatableWidget
                  [active]="activeState()" (activeChange)="setActive($event)"
                  [disabled]="isDisabled()" [invalid]="invalid()"></button>
        </div>
      </div>
      <ng-content select="[adwRowBody]" />
    </div>`,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: ADW_LIST_ROW, useExisting: forwardRef(() => AdwSwitchRow) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwSwitchRow), multi: true },
  ],
  host: {
    class: 'adw-switch-row',
    '(focusout)': 'onTouched()',
  },
})
export class AdwSwitchRow extends AdwActionRowBase implements ControlValueAccessor, OnInit {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwListStyles, __AdwActionRowStyles);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  protected override readonly ownWidget = viewChild(AdwActivatableWidget);

  /** Whether the switch is on (AdwSwitchRow:active). */
  readonly active = input(false, { transform: booleanAttribute });
  readonly activeChange = output<boolean>();
  /** Current `active`: follows the input; `set()` changes it from code and emits `activeChange`. */
  readonly activeState = __twoWay(this.active, this.activeChange);
  /** The bound form control is invalid and has been touched or changed. */
  protected readonly invalid = signal(false);

  private onChange: (value: boolean) => void = () => {};
  protected onTouched: () => void = () => {};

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

  registerOnChange(fn: (value: boolean) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}
