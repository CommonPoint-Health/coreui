// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-toggle-group.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  OnInit,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChildren,
  forwardRef,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { Directionality } from '@angular/cdk/bidi';
import { FocusKeyManager } from '@angular/cdk/a11y';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, NgControl } from '@angular/forms';
import { AdwButtonContent } from 'adwaita-clinical/button';
import { AdwIcon } from 'adwaita-clinical/icon';

/**
 * One option of an `adw-toggle-group` (AdwToggle): a native `<button>` with
 * `role="radio"`. Its `name` is the group's value when it is active.
 *
 * Content is text, an `<adw-icon>` (give it an `aria-label`) or an
 * `<adw-button-content>`.
 */
@Component({
  selector: 'button[adw-toggle]',
  exportAs: 'adwToggle',
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-toggle',
    type: 'button',
    role: 'radio',
    '[attr.aria-checked]': 'checked() ? "true" : "false"',
    '[attr.tabindex]': 'group.tabStop() === this ? 0 : -1',
    '[attr.disabled]': 'isDisabled() ? "" : null',
    '[class.text-button]': 'kind() === "text"',
    '[class.image-button]': 'kind() === "image"',
    '[class.image-text-button]': 'kind() === "image-text"',
    '(click)': 'group.select(this)',
  },
})
export class AdwToggle {
  protected readonly group = inject(AdwToggleGroup);
  /** @internal */
  readonly el = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;

  /** The value this toggle stands for (AdwToggle:name). */
  readonly name = input.required<string>();
  /** Disables this toggle only (AdwToggle:enabled = false). */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Whether this toggle is the active one. */
  readonly checked = computed(() => this.group.active() === this.name());
  /** Disabled by its own input or by the group. */
  readonly isDisabled = computed(() => this.disabled() || this.group.isDisabled());

  private readonly contents = contentChildren(AdwButtonContent);
  private readonly icons = contentChildren(AdwIcon);
  protected readonly kind = computed<'text' | 'image' | 'image-text'>(() => {
    if (this.contents().length > 0) return 'image-text';
    if (this.icons().length > 0) return 'image';
    return 'text';
  });

  /** @internal */
  getLabel(): string {
    return this.el.textContent?.trim() ?? '';
  }

  /** @internal */
  focus(): void {
    this.el.focus();
  }
}

class ToggleKeyOption {
  constructor(readonly toggle: AdwToggle) {}
  get disabled(): boolean {
    return this.toggle.isDisabled();
  }
  getLabel(): string {
    return this.toggle.getLabel();
  }
  focus(): void {
    this.toggle.focus();
  }
}

/**
 * A set of mutually exclusive toggles (AdwToggleGroup), exposed as a radio
 * group (APG Radio Group). Its value is the `name` of the active toggle, or
 * null; bind it with `[(active)]` or Angular forms.
 *
 * ```html
 * <adw-toggle-group [(active)]="view" aria-label="View">
 *   <button adw-toggle name="grid" aria-label="Grid"><adw-icon name="view-grid-symbolic" /></button>
 *   <button adw-toggle name="list" aria-label="List"><adw-icon name="view-list-symbolic" /></button>
 * </adw-toggle-group>
 * ```
 *
 * Keyboard: Tab reaches the active toggle (or the first enabled one); the
 * arrow keys move to the previous / next enabled toggle and activate it,
 * mirrored in right-to-left text; Space activates the focused toggle.
 * libadwaita's arrows only move focus; this follows the APG pattern and
 * native radio buttons instead.
 *
 * Give the group a label (`aria-label` / `aria-labelledby`).
 */
@Component({
  selector: 'adw-toggle-group',
  exportAs: 'adwToggleGroup',
  template: '<ng-content />',
  styleUrl: './toggle-group.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwToggleGroup), multi: true }],
  host: {
    class: 'adw-toggle-group',
    role: 'radiogroup',
    '[class.vertical]': 'vertical()',
    '[class.homogeneous]': 'homogeneous()',
    '[class.flat]': 'flat()',
    '[class.round]': 'round()',
    '[class.osd]': 'osd()',
    '[class.disabled]': 'isDisabled()',
    '[attr.aria-orientation]': 'vertical() ? "vertical" : null',
    '[attr.aria-disabled]': 'isDisabled() ? "true" : null',
    '[attr.aria-invalid]': 'invalid() ? "true" : null',
    '(keydown)': 'onKeydown($event)',
    '(focusout)': 'onFocusout($event)',
  },
})
export class AdwToggleGroup implements ControlValueAccessor, OnInit {
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dir = inject(Directionality, { optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** Name of the active toggle, or null (AdwToggleGroup:active-name). */
  readonly active = model<string | null>(null);
  /** Lay the toggles out vertically (GtkOrientable). */
  readonly vertical = input(false, { transform: booleanAttribute });
  /** Give every toggle the same size (AdwToggleGroup:homogeneous). */
  readonly homogeneous = input(false, { transform: booleanAttribute });
  /** No background; the active toggle uses the selection colour (`.flat`). */
  readonly flat = input(false, { transform: booleanAttribute });
  /** Fully rounded (`.round`). */
  readonly round = input(false, { transform: booleanAttribute });
  /** For use over content such as images (`.osd`). */
  readonly osd = input(false, { transform: booleanAttribute });
  /** Disables every toggle. */
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly formDisabled = signal(false);
  /** @internal */
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly invalid = signal(false);

  private readonly toggles = contentChildren(AdwToggle, { descendants: true });
  private keyManager: FocusKeyManager<ToggleKeyOption> | null = null;
  private keyOptions: ToggleKeyOption[] = [];

  /** @internal The toggle that is in the tab order: the active one, else the first enabled. */
  readonly tabStop = computed<AdwToggle | undefined>(() => {
    const enabled = this.toggles().filter((t) => !t.isDisabled());
    return enabled.find((t) => t.checked()) ?? enabled[0];
  });

  private onChange: (value: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  ngOnInit(): void {
    this.keyOptions = [...this.toggles()].map((toggle) => new ToggleKeyOption(toggle));
    this.keyManager = new FocusKeyManager<ToggleKeyOption>(this.keyOptions)
      .withWrap()
      .withHomeAndEnd()
      .withTypeAhead()
      .skipPredicate((option) => option.disabled);
    // Looked up here, not injected: NgControl depends on this accessor.
    const control = this.injector.get(NgControl, null, { self: true, optional: true })?.control;
    if (!control) return;
    const update = () => this.invalid.set(control.invalid && (control.touched || control.dirty));
    update();
    const sub = control.events.subscribe(update);
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }

  /** @internal Makes `toggle` active, as a click does. */
  select(toggle: AdwToggle): void {
    if (toggle.isDisabled() || toggle.checked()) return;
    this.active.set(toggle.name());
    this.onChange(toggle.name());
  }

  protected onKeydown(event: KeyboardEvent): void {
    const manager = this.keyManager;
    if (!manager) return;
    const rtl = this.dir?.value === 'rtl';
    manager
      .withVerticalOrientation(true)
      .withHorizontalOrientation(rtl ? 'rtl' : 'ltr');
    const currentToggle = this.toggles().find((toggle) => toggle.el === event.target);
    if (!currentToggle) return;
    const current = this.keyOptions.find((option) => option.toggle === currentToggle);
    if (!current) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.select(current.toggle);
      return;
    }
    manager.setActiveItem(current);
    manager.onKeydown(event);
    const next = manager.activeItem;
    if (next) this.select(next.toggle);
  }

  protected onFocusout(event: FocusEvent): void {
    if (!this.host.contains(event.relatedTarget as Node | null)) this.onTouched();
  }

  writeValue(value: string | null): void {
    this.active.set(value ?? null);
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}
