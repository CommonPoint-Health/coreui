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
  output,
  signal,
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { __trackInvalid, __CpuiValueAccessor, __twoWay } from 'commonpoint-health-coreui';

/**
 * An on/off switch (GtkSwitch) on a native `<button>` with `role="switch"`
 * (APG Switch). Space and Enter toggle it, as does a click anywhere on it.
 * Works with Angular forms (boolean value) or `[(active)]`.
 *
 * ```html
 * <label for="wifi">Wi-Fi</label>
 * <button cpui-switch id="wifi" [(active)]="wifi"></button>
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
 * <button cpui-switch aria-label="Share with care team"
 *         [(active)]="share" [state]="saved()" (stateSet)="save($event)"></button>
 * ```
 */
@Component({
  selector: 'button[cpui-switch]',
  exportAs: 'cpuiSwitch',
  imports: [CpuiIcon],
  template: `
    <span class="cpui-switch-image" data-cpui-state="on"><cpui-icon name="switch-on-symbolic" /></span>
    <span class="cpui-switch-image" data-cpui-state="off"><cpui-icon name="switch-off-symbolic" /></span>
    <span class="cpui-switch-slider"></span>
  `,
  styleUrl: './switch.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CpuiSwitch), multi: true }],
  host: {
    class: 'cpui-switch',
    role: 'switch',
    type: 'button',
    '[attr.aria-checked]': 'activeState() ? "true" : "false"',
    '[attr.data-cpui-state]': 'shownState() ? "on" : "off"',
    '[attr.disabled]': 'isDisabled() ? "" : null',
    '[attr.aria-invalid]': 'isInvalid() ? "true" : null',
    '(click)': 'toggle()',
    '(blur)': 'onTouched()',
  },
})
export class CpuiSwitch extends __CpuiValueAccessor<boolean> implements OnInit {
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  /** Whether the switch is on (GtkSwitch:active). */
  readonly active = input(false, { transform: booleanAttribute });
  readonly activeChange = output<boolean>();
  /** Current `active`: follows the input; `set()` changes it from code and emits `activeChange`. */
  readonly activeState = __twoWay(this.active, this.activeChange);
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
  protected readonly shownState = computed(() => this.state() ?? this.activeState());

  /** Disables the switch. */
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  /** The bound form control is invalid and has been touched or changed. */
  private readonly controlInvalid = signal(false);
  /**
   * Shows the control as invalid regardless of its own form control: for
   * components that wrap it, such as the switch and spin rows.
   */
  readonly invalid = input(false, { transform: booleanAttribute });
  protected readonly isInvalid = computed(() => this.invalid() || this.controlInvalid());


  ngOnInit(): void {
    __trackInvalid(this.injector, this.destroyRef, this.controlInvalid);
  }

  /** Flips the state, as a click does. */
  toggle(): void {
    if (this.isDisabled()) return;
    const next = !this.activeState();
    this.activeState.set(next);
    this.onChange(next);
    this.stateSet.emit(next);
  }

  writeValue(value: boolean | null): void {
    this.activeState.set(!!value);
  }
}
