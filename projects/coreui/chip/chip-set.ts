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
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { CPUI_CHIP_HOST, CpuiChip, type CpuiChipHost } from './chip';
import { __trackInvalid, __CpuiValueAccessor } from 'commonpoint-health-coreui';

/** How the chips of a set are chosen. */
export type ChipSetSelectionMode = 'none' | 'single' | 'multiple';

class ChipKeyOption implements FocusableOption {
  constructor(readonly chip: CpuiChip) {}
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
 * A wrapping group of chips with a single tab stop (CpuiChipSet).
 *
 * ```html
 * <cpui-chip-set selectionMode="multiple" [(value)]="filters" aria-label="Filters">
 *   <button cpui-chip value="today">Today</button>
 *   <button cpui-chip value="unsigned">Unsigned</button>
 * </cpui-chip-set>
 * ```
 *
 * - `selectionMode="multiple"`: a toolbar of toggle chips (`aria-pressed`). The
 *   value is an array of the chosen chips' values; Space toggles.
 * - `selectionMode="single"`: a radio group (APG Radio Group). The value is the
 *   chosen chip's value or null; the arrow keys move and select.
 * - `selectionMode="none"` (default): a group of static or removable chips. Tab
 *   reaches the remove buttons once; after a removal, focus moves to the next
 *   chip (or the previous one at the end).
 *
 * Tab reaches the set once; the arrow keys (mirrored in right-to-left text),
 * Home and End move between chips and wrap. A chip's value is its `value`
 * input, else its label. Give the set a label (`aria-label` / `aria-labelledby`).
 * Works with Angular forms.
 */
@Component({
  selector: 'cpui-chip-set',
  exportAs: 'cpuiChipSet',
  template: '<ng-content />',
  styleUrl: './chip-set.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CpuiChipSet), multi: true },
    { provide: CPUI_CHIP_HOST, useExisting: forwardRef(() => CpuiChipSet) },
  ],
  host: {
    class: 'cpui-chip-set',
    '[attr.role]': 'role()',
    '[attr.aria-disabled]': 'isDisabled() ? "true" : null',
    '[attr.aria-invalid]': 'invalid() ? "true" : null',
    '(keydown)': 'onKeydown($event)',
    '(focusout)': 'onFocusout($event)',
  },
})
export class CpuiChipSet extends __CpuiValueAccessor<unknown> implements CpuiChipHost, OnInit {
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dir = inject(Directionality);
  private readonly hostEl = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** How chips are chosen (default 'none'). */
  readonly selectionMode = input<ChipSetSelectionMode>('none');
  /** The chosen value: an array for 'multiple', one value or null for 'single'. */
  readonly value = model<unknown>(null);
  /** Disables every chip. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** @internal */
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly invalid = signal(false);

  private readonly chips = contentChildren(CpuiChip, { descendants: true });
  /** The chip that last had focus. */
  private readonly active = signal<CpuiChip | null>(null);

  protected readonly role = computed(() => {
    switch (this.selectionMode()) {
      case 'single':
        return 'radiogroup';
      case 'multiple':
        return 'toolbar';
      default:
        return 'group';
    }
  });

  private readonly tabStop = computed<CpuiChip | undefined>(() => {
    const focusable = this.chips().filter((chip) => chip.focusable());
    if (this.selectionMode() === 'single') {
      const chosen = focusable.find((chip) => chip.isSelected());
      if (chosen) return chosen;
    }
    const active = this.active();
    return (active && focusable.includes(active) ? active : undefined) ?? focusable[0];
  });


  ngOnInit(): void {
    __trackInvalid(this.injector, this.destroyRef, this.invalid);
  }

  /** @internal */
  tabIndexOf(chip: CpuiChip): number {
    return chip === this.tabStop() ? 0 : -1;
  }

  /** @internal */
  isSelected(chip: CpuiChip): boolean {
    const value = this.value();
    const key = chip.key();
    if (this.selectionMode() === 'multiple') return Array.isArray(value) && value.includes(key);
    return value === key && value !== null;
  }

  /** @internal */
  toggle(chip: CpuiChip): void {
    if (chip.isDisabled()) return;
    const key = chip.key();
    let next: unknown;
    if (this.selectionMode() === 'multiple') {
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
  willRemove(chip: CpuiChip): void {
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
  focused(chip: CpuiChip): void {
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
      .withHorizontalOrientation(this.dir.value);
    manager.setActiveItem(chips.indexOf(current));
    manager.onKeydown(event);
    const next = manager.activeItem?.chip;
    if (!next || next === current) return;
    this.active.set(next);
    if (this.selectionMode() === 'single') this.toggle(next);
  }

  protected onFocusout(event: FocusEvent): void {
    if (!this.hostEl.contains(event.relatedTarget as Node | null)) this.onTouched();
  }

  writeValue(value: unknown): void {
    this.value.set(value ?? (this.selectionMode() === 'multiple' ? [] : null));
  }
}
