// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkbutton.c and gtk/gtktogglebutton.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChildren,
  forwardRef,
  inject,
  input,
  signal,
  DestroyRef,
  Injector,
  type OnInit,
  output,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { __CpuiDisabledLink, __loadStyles, __trackInvalid, __twoWay } from 'commonpoint-health-coreui';
import { CpuiButtonContent } from './button-content';
import { __CpuiButtonStyles } from './button-styles';

/** Button appearance (Terra emphasis → `suggested`, CLAUDE.md §2). */
export type ButtonVariant = 'default' | 'suggested' | 'destructive';

/**
 * Inputs, classes and states shared by CpuiButton and CpuiToggleButton.
 * Internal; not exported.
 */
@Directive({
  host: {
    class: 'cpui-button',
    '[class.suggested-action]': 'variant() === "suggested"',
    '[class.destructive-action]': 'variant() === "destructive"',
    '[class.flat]': 'flat()',
    '[class.pill]': 'pill()',
    '[class.circular]': 'circular()',
    '[class.raised]': 'raised()',
    '[class.osd]': 'osd()',
    '[class.opaque]': 'opaque()',
    '[class.text-button]': 'kind() === "text"',
    '[class.image-button]': 'kind() === "image"',
    '[class.image-text-button]': 'kind() === "image-text"',
    // Native <button>: real disabled. <a>: aria-disabled, out of the tab order.
    '[attr.disabled]': 'isNative && isDisabled() ? "" : null',
    '[attr.aria-disabled]': '!isNative && isDisabled() ? "true" : null',
    '[attr.tabindex]': '!isNative && isDisabled() ? "-1" : null',
    '[attr.type]': 'isNative ? (type() ?? "button") : null',
  },
})
export abstract class CpuiButtonBase {
  protected readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** True on <button>; false on <a>. */
  protected readonly isNative = this.el.tagName === 'BUTTON';

  /** `suggested` (GTK `.suggested-action`), `destructive` (`.destructive-action`) or `default`. */
  readonly variant = input<ButtonVariant>('default');
  /** No background until hovered (`.flat`). */
  readonly flat = input(false, { transform: booleanAttribute });
  /** Large, fully rounded call-to-action button (`.pill`). */
  readonly pill = input(false, { transform: booleanAttribute });
  /** Round icon button (`.circular`). */
  readonly circular = input(false, { transform: booleanAttribute });
  /** Keep the button's background inside flat containers such as toolbars (`.raised`). */
  readonly raised = input(false, { transform: booleanAttribute });
  /** Translucent dark button for use over content such as images (`.osd`). */
  readonly osd = input(false, { transform: booleanAttribute });
  /** Solid background in the window colour (`.opaque`). */
  readonly opaque = input(false, { transform: booleanAttribute });
  /** Disables the button. On `<a>` this sets `aria-disabled` and blocks activation. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The native button type; defaults to `button` (not `submit`). Ignored on `<a>`. */
  readonly type = input<'button' | 'submit' | 'reset' | undefined>(undefined);

  /** Disabled by the input or, for form controls, by Angular forms. */
  protected readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  private readonly contents = contentChildren(CpuiButtonContent);
  private readonly icons = contentChildren(CpuiIcon);

  /** GTK picks the style class from the child widget (gtkbutton.c gtk_button_set_child). */
  protected readonly kind = computed<'text' | 'image' | 'image-text'>(() => {
    if (this.contents().length > 0) return 'image-text';
    if (this.icons().length > 0) return 'image';
    return 'text';
  });

  constructor() {
    // Disabled anchors are blocked by the shared __CpuiDisabledLink directive.
  }
}

/**
 * The ControlValueAccessor plumbing of __CpuiValueAccessor, for the buttons that are form
 * controls (toggle and colour buttons); they already extend CpuiButtonBase, so they cannot extend it. Internal.
 */
@Directive()
export abstract class __CpuiValueButton<T> extends CpuiButtonBase implements ControlValueAccessor {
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

/**
 * A push button with libadwaita's look, on a native `<button>` or `<a>`.
 *
 * ```html
 * <button cpui-button variant="suggested">Save</button>
 * <button cpui-button flat aria-label="Search"><cpui-icon name="system-search-symbolic" /></button>
 * <a cpui-button href="/help"><cpui-button-content iconName="help-about-symbolic" label="Help" /></a>
 * ```
 *
 * The libadwaita style classes (`.suggested-action`, `.flat`, `.pill` …) are
 * set from inputs and stay usable as styling hooks. Icon-only buttons need an
 * `aria-label`.
 */
@Component({
  selector: 'button[cpui-button], a[cpui-button]',
  exportAs: 'cpuiButton',
  hostDirectives: [__CpuiDisabledLink],
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CpuiButton extends CpuiButtonBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiButtonStyles);
}

/**
 * A button that stays pressed (GtkToggleButton), exposed as `aria-pressed`.
 * Works with Angular forms (boolean value) or `[(active)]`.
 *
 * ```html
 * <button cpui-toggle-button [(active)]="bold" aria-label="Bold">
 *   <cpui-icon name="format-text-bold-symbolic" />
 * </button>
 * ```
 *
 * The label must not change with the state (APG Button: toggle).
 */
@Component({
  selector: 'button[cpui-toggle-button]',
  exportAs: 'cpuiToggleButton',
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CpuiToggleButton), multi: true }],
  host: {
    class: 'toggle',
    '[attr.aria-pressed]': 'activeState() ? "true" : "false"',
    '[attr.aria-invalid]': 'invalid() ? "true" : null',
    '(click)': 'toggle()',
    '(blur)': 'onTouched()',
  },
})
export class CpuiToggleButton extends __CpuiValueButton<boolean> implements OnInit {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiButtonStyles);
  /** Whether the button is pressed (GtkToggleButton:active). */
  readonly active = input(false, { transform: booleanAttribute });
  readonly activeChange = output<boolean>();
  /** Current `active`: follows the input; `set()` changes it from code and emits `activeChange`. */
  readonly activeState = __twoWay(this.active, this.activeChange);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  /** The bound form control is invalid and has been touched or changed. */
  protected readonly invalid = signal(false);

  ngOnInit(): void {
    __trackInvalid(this.injector, this.destroyRef, this.invalid);
  }

  /** Flips the state, as a click does. */
  toggle(): void {
    if (this.isDisabled()) return;
    const next = !this.activeState();
    this.activeState.set(next);
    this.onChange(next);
  }

  writeValue(value: boolean | null): void {
    this.activeState.set(!!value);
  }
}
