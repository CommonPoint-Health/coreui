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
import { AdwIcon } from 'adwaita-clinical/icon';
import { __AdwDisabledLink, __loadStyles, __trackInvalid, __twoWay } from 'adwaita-clinical';
import { AdwButtonContent } from './button-content';
import { __AdwButtonStyles } from './button-styles';

/** Button appearance (Terra emphasis → `suggested`, CLAUDE.md §2). */
export type ButtonVariant = 'default' | 'suggested' | 'destructive';

/**
 * Inputs, classes and states shared by AdwButton and AdwToggleButton.
 * Internal; not exported.
 */
@Directive({
  host: {
    class: 'adw-button',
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
export abstract class AdwButtonBase {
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

  private readonly contents = contentChildren(AdwButtonContent);
  private readonly icons = contentChildren(AdwIcon);

  /** GTK picks the style class from the child widget (gtkbutton.c gtk_button_set_child). */
  protected readonly kind = computed<'text' | 'image' | 'image-text'>(() => {
    if (this.contents().length > 0) return 'image-text';
    if (this.icons().length > 0) return 'image';
    return 'text';
  });

  constructor() {
    // Disabled anchors are blocked by the shared __AdwDisabledLink directive.
  }
}

/**
 * The ControlValueAccessor plumbing of __AdwValueAccessor, for the buttons that are form
 * controls (toggle and colour buttons); they already extend AdwButtonBase, so they cannot extend it. Internal.
 */
@Directive()
export abstract class __AdwValueButton<T> extends AdwButtonBase implements ControlValueAccessor {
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
 * <button adw-button variant="suggested">Save</button>
 * <button adw-button flat aria-label="Search"><adw-icon name="system-search-symbolic" /></button>
 * <a adw-button href="/help"><adw-button-content iconName="help-about-symbolic" label="Help" /></a>
 * ```
 *
 * The libadwaita style classes (`.suggested-action`, `.flat`, `.pill` …) are
 * set from inputs and stay usable as styling hooks. Icon-only buttons need an
 * `aria-label`.
 */
@Component({
  selector: 'button[adw-button], a[adw-button]',
  exportAs: 'adwButton',
  hostDirectives: [__AdwDisabledLink],
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdwButton extends AdwButtonBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwButtonStyles);
}

/**
 * A button that stays pressed (GtkToggleButton), exposed as `aria-pressed`.
 * Works with Angular forms (boolean value) or `[(active)]`.
 *
 * ```html
 * <button adw-toggle-button [(active)]="bold" aria-label="Bold">
 *   <adw-icon name="format-text-bold-symbolic" />
 * </button>
 * ```
 *
 * The label must not change with the state (APG Button: toggle).
 */
@Component({
  selector: 'button[adw-toggle-button]',
  exportAs: 'adwToggleButton',
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwToggleButton), multi: true }],
  host: {
    class: 'toggle',
    '[attr.aria-pressed]': 'activeState() ? "true" : "false"',
    '[attr.aria-invalid]': 'invalid() ? "true" : null',
    '(click)': 'toggle()',
    '(blur)': 'onTouched()',
  },
})
export class AdwToggleButton extends __AdwValueButton<boolean> implements OnInit {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwButtonStyles);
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
