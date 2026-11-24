// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkswitch.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injector,
  OnInit,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, NgControl } from '@angular/forms';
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
 * high contrast and forced colors. An invalid form control (touched or
 * changed) sets `aria-invalid`.
 *
 * Delayed state (GtkSwitch:state): when turning the switch on or off starts
 * something that takes time, such as saving a setting to a server, bind
 * `state` to what has taken effect and set it when the work is done. The
 * slider (and `aria-checked`) follows `active` at once; the trough colour
 * follows `state`. `stateSet` fires with the requested state whenever the user
 * moves the switch.
 *
 * ```html
 * <button adw-switch aria-label="Share with care team"
 *         [(active)]="share" [state]="saved()" (stateSet)="save($event)"></button>
 * ```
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
    '[attr.data-ac-state]': 'shownState() ? "on" : "off"',
    '[attr.disabled]': 'isDisabled() ? "" : null',
    '[attr.aria-invalid]': 'isInvalid() ? "true" : null',
    '(click)': 'toggle()',
    '(blur)': 'onTouched()',
  },
})
export class AdwSwitch implements ControlValueAccessor, OnInit {
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  /** Whether the switch is on (GtkSwitch:active). */
  readonly active = model(false);
  /**
   * The state that has taken effect (GtkSwitch:state), shown by the trough
   * colour. Leave it unset to follow `active`, as GTK's default ::state-set
   * handler does; bind it for a delayed state change.
   */
  readonly state = input<boolean | undefined, unknown>(undefined, {
    transform: (v: unknown) => (v == null ? undefined : booleanAttribute(v)),
  });
  /**
   * Emitted with the requested state when the user moves the switch
   * (GtkSwitch::state-set). Unlike GTK, not emitted when `active` is set from
   * code or forms: they already know the value.
   */
  readonly stateSet = output<boolean>();
  protected readonly shownState = computed(() => this.state() ?? this.active());

  /** Disables the switch. */
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  /** The bound form control is invalid and has been touched or changed. */
  private readonly controlInvalid = signal(false);
  /**
   * Shows the control as invalid regardless of its own form control: for
   * components that wrap it, such as the switch and spin rows.
   */
  readonly invalid = input(false, { transform: booleanAttribute });
  protected readonly isInvalid = computed(() => this.invalid() || this.controlInvalid());

  private onChange: (value: boolean) => void = () => {};
  protected onTouched: () => void = () => {};

  ngOnInit(): void {
    // Looked up here, not injected: NgControl depends on this accessor.
    const control = this.injector.get(NgControl, null, { self: true, optional: true })?.control;
    if (!control) return;
    const update = () => this.controlInvalid.set(control.invalid && (control.touched || control.dirty));
    update();
    const sub = control.events.subscribe(update);
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }

  /** Flips the state, as a click does. */
  toggle(): void {
    if (this.isDisabled()) return;
    const next = !this.active();
    this.active.set(next);
    this.onChange(next);
    this.stateSet.emit(next);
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
