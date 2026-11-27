// SPDX-License-Identifier: LGPL-3.0-or-later
// Not in libadwaita (decision 0059): a wrapping group of chips with one tab stop.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  OnInit,
  ViewEncapsulation,
  afterNextRender,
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
import { FocusKeyManager, type FocusableOption } from '@angular/cdk/a11y';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, NgControl } from '@angular/forms';
import { ADW_CHIP_HOST, AdwChip, type AdwChipHost } from './chip';

/** How the chips of a set are chosen. */
export type ChipSetSelection = 'none' | 'single' | 'multiple';

class ChipKeyOption implements FocusableOption {
  constructor(readonly chip: AdwChip) {}
  get disabled(): boolean {
    return !this.chip.focusable();
  }
  getLabel(): string {
    return this.chip.label();
  }
  focus(): void {
    this.chip.focus();
  }
}

/**
 * A wrapping group of chips with a single tab stop (AdwChipSet).
 *
 * ```html
 * <adw-chip-set selection="multiple" [(value)]="filters" aria-label="Filters">
 *   <button adw-chip value="today">Today</button>
 *   <button adw-chip value="unsigned">Unsigned</button>
 * </adw-chip-set>
 * ```
 *
 * - `selection="multiple"`: a toolbar of toggle chips (`aria-pressed`). The
 *   value is an array of the chosen chips' values; Space toggles.
 * - `selection="single"`: a radio group (APG Radio Group). The value is the
 *   chosen chip's value or null; the arrow keys move and select.
 * - `selection="none"` (default): a group of static or removable chips. Tab
 *   reaches the remove buttons once; after a removal, focus moves to the next
 *   chip (or the previous one at the end).
 *
 * Tab reaches the set once; the arrow keys (mirrored in right-to-left text),
 * Home and End move between chips and wrap. A chip's value is its `value`
 * input, else its label. Give the set a label (`aria-label` / `aria-labelledby`).
 * Works with Angular forms.
 */
@Component({
  selector: 'adw-chip-set',
  exportAs: 'adwChipSet',
  template: '<ng-content />',
  styleUrl: './chip-set.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwChipSet), multi: true },
    { provide: ADW_CHIP_HOST, useExisting: forwardRef(() => AdwChipSet) },
  ],
  host: {
    class: 'adw-chip-set',
    '[attr.role]': 'role()',
    '[attr.aria-disabled]': 'isDisabled() ? "true" : null',
    '[attr.aria-invalid]': 'invalid() ? "true" : null',
    '(keydown)': 'onKeydown($event)',
    '(focusout)': 'onFocusout($event)',
  },
})
export class AdwChipSet implements AdwChipHost, ControlValueAccessor, OnInit {
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dir = inject(Directionality, { optional: true });
  private readonly hostEl = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** How chips are chosen (default 'none'). */
  readonly selection = input<ChipSetSelection>('none');
  /** The chosen value: an array for 'multiple', one value or null for 'single'. */
  readonly value = model<unknown>(null);
  /** Disables every chip. */
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly formDisabled = signal(false);
  /** @internal */
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly invalid = signal(false);

  private readonly chips = contentChildren(AdwChip, { descendants: true });
  /** The chip that last had focus. */
  private readonly active = signal<AdwChip | null>(null);

  protected readonly role = computed(() => {
    switch (this.selection()) {
      case 'single':
        return 'radiogroup';
      case 'multiple':
        return 'toolbar';
      default:
        return 'group';
    }
  });

  private readonly tabStop = computed<AdwChip | undefined>(() => {
    const focusable = this.chips().filter((chip) => chip.focusable());
    if (this.selection() === 'single') {
      const chosen = focusable.find((chip) => chip.isSelected());
      if (chosen) return chosen;
    }
    const active = this.active();
    return (active && focusable.includes(active) ? active : undefined) ?? focusable[0];
  });

  private onChange: (value: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  ngOnInit(): void {
    // Looked up here, not injected: NgControl depends on this accessor.
    const control = this.injector.get(NgControl, null, { self: true, optional: true })?.control;
    if (!control) return;
    const update = () => this.invalid.set(control.invalid && (control.touched || control.dirty));
    update();
    const sub = control.events.subscribe(update);
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }

  /** @internal */
  tabIndexOf(chip: AdwChip): number {
    return chip === this.tabStop() ? 0 : -1;
  }

  /** @internal */
  isSelected(chip: AdwChip): boolean {
    const value = this.value();
    const key = chip.key();
    if (this.selection() === 'multiple') return Array.isArray(value) && value.includes(key);
    return value === key && value !== null;
  }

  /** @internal */
  toggle(chip: AdwChip): void {
    if (chip.isDisabled()) return;
    const key = chip.key();
    let next: unknown;
    if (this.selection() === 'multiple') {
      const current = Array.isArray(this.value()) ? (this.value() as unknown[]) : [];
      next = current.includes(key) ? current.filter((v) => v !== key) : [...current, key];
    } else {
      if (this.value() === key) return;
      next = key;
    }
    this.value.set(next);
    this.onChange(next);
  }

  /** @internal Keeps focus in the set when a focused chip goes away. */
  willRemove(chip: AdwChip): void {
    const target = chip.focusTarget();
    if (!target || !target.contains(this.hostEl.ownerDocument.activeElement)) return;
    const index = this.chips()
      .filter((c) => c.focusable())
      .indexOf(chip);
    afterNextRender(
      () => {
        const rest = this.chips().filter((c) => c.focusable());
        const next = rest[Math.min(index, rest.length - 1)];
        if (next) {
          this.active.set(next);
          next.focus();
        }
      },
      { injector: this.injector },
    );
  }

  /** @internal */
  focused(chip: AdwChip): void {
    this.active.set(chip);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const chips = this.chips();
    const current = chips.find((chip) => chip.focusTarget() === event.target);
    if (!current) return;
    const options = chips.map((chip) => new ChipKeyOption(chip));
    const manager = new FocusKeyManager(options)
      .withWrap()
      .withHomeAndEnd()
      .withVerticalOrientation(true)
      .withHorizontalOrientation(this.dir?.value === 'rtl' ? 'rtl' : 'ltr');
    manager.setActiveItem(chips.indexOf(current));
    manager.onKeydown(event);
    const next = manager.activeItem?.chip;
    if (!next || next === current) return;
    this.active.set(next);
    if (this.selection() === 'single') this.toggle(next);
  }

  protected onFocusout(event: FocusEvent): void {
    if (!this.hostEl.contains(event.relatedTarget as Node | null)) this.onTouched();
  }

  writeValue(value: unknown): void {
    this.value.set(value ?? (this.selection() === 'multiple' ? [] : null));
  }

  registerOnChange(fn: (value: unknown) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}
