// SPDX-License-Identifier: LGPL-3.0-or-later
import { Signal, signal } from '@angular/core';
import { AbstractControl, ControlValueAccessor, ValidationErrors, Validator } from '@angular/forms';

/**
 * The ControlValueAccessor plumbing every form control repeats: the registered callbacks and the
 * disabled state that forms set. Our own code because Angular forms leave it to each control.
 * Controls that already extend a widget base use the same plumbing on that base:
 * `__CpuiValueActionRow` (list), `__CpuiValueButton` (button) and `CpuiEntryRowBase` (list); a
 * generic mixin would need an `any[]` constructor type. Internal shared foundation.
 */
export abstract class __CpuiValueAccessor<T> implements ControlValueAccessor {
  /** Disabled through the forms API (`control.disable()`). */
  protected readonly formDisabled = signal(false);
  protected onChange: (value: T) => void = () => {};
  protected onTouched: () => void = () => {};

  abstract writeValue(value: T | null): void;

  registerOnChange(fn: (value: T) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}

/** A value accessor that also validates: its `errors` are the control's validation errors. Internal shared foundation. */
export abstract class __CpuiValidatingValueAccessor<T> extends __CpuiValueAccessor<T> implements Validator {
  protected onValidatorChange: () => void = () => {};

  protected abstract readonly errors: Signal<object | null>;

  validate(_control: AbstractControl): ValidationErrors | null {
    return this.errors() as ValidationErrors | null;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }
}
