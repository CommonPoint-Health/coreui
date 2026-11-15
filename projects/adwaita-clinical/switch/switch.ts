// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkswitch.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  forwardRef,
  input,
  model,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { AdwIcon } from 'adwaita-clinical/icon';

/**
 * An on/off switch (GtkSwitch) on a native `<button>` with `role="switch"`
 * (APG Switch). Space and Enter toggle it, as does a click anywhere on it.
 * Works with Angular forms (boolean value) or `[(active)]`.
 *
 * ```html
 * <label for="wifi">Wi-Fi</label>
 * <button adw-switch id="wifi" [(active)]="wifi"></button>
 * ```
 *
 * Give it an accessible name: a `<label for>`, `aria-label` or
 * `aria-labelledby`. The on/off shapes inside (GTK's status shapes) show in
 * high contrast and forced colors.
 */
@Component({
  selector: 'button[adw-switch]',
  exportAs: 'adwSwitch',
  imports: [AdwIcon],
  template: `
    <span class="adw-switch-image" data-state="on"><adw-icon name="switch-on-symbolic" /></span>
    <span class="adw-switch-image" data-state="off"><adw-icon name="switch-off-symbolic" /></span>
    <span class="adw-switch-slider"></span>
  `,
  styleUrl: './switch.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwSwitch), multi: true }],
  host: {
    class: 'adw-switch',
    role: 'switch',
    type: 'button',
    '[attr.aria-checked]': 'active() ? "true" : "false"',
    '[attr.disabled]': 'isDisabled() ? "" : null',
    '(click)': 'toggle()',
    '(blur)': 'onTouched()',
  },
})
export class AdwSwitch implements ControlValueAccessor {
  /** Whether the switch is on (GtkSwitch:active). */
  readonly active = model(false);
  /** Disables the switch. */
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  private onChange: (value: boolean) => void = () => {};
  protected onTouched: () => void = () => {};

  /** Flips the state, as a click does. */
  toggle(): void {
    if (this.isDisabled()) return;
    const next = !this.active();
    this.active.set(next);
    this.onChange(next);
  }

  writeValue(value: boolean | null): void {
    this.active.set(!!value);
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
