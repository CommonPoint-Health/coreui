// SPDX-License-Identifier: LGPL-3.0-or-later
// Not in libadwaita: modelled on Nautilus's search filter tags (decision 0059). Shape from
// libadwaita _buttons.scss `.pill`, fills and states from the button colours.
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  InjectionToken,
  Injector,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import {
  __statusClass,
  __uniqueId as uniqueId,
  type StatusVariant,
  __twoWay,
} from 'commonpoint-health-coreui';
import { CpuiIcon, type IconName } from 'commonpoint-health-coreui/icon';

/**
 * @internal What a chip asks of the widget it sits in (a chip set or a tag
 * entry): its tab stop, its selection, and what happens on removal.
 */
export interface CpuiChipHost {
  /** The tab index of the chip's focus target. */
  tabIndexOf(chip: CpuiChip): number;
  /** The role the chip takes ('radio' in a single-selection set), else null. */
  readonly selectionMode: () => 'none' | 'single' | 'multiple';
  /** Whether the host disables all its chips. */
  readonly isDisabled: () => boolean;
  /** Whether the chip is selected in the host. */
  isSelected(chip: CpuiChip): boolean;
  /** The user toggled (or, in a single set, picked) the chip. */
  toggle(chip: CpuiChip): void;
  /** The user removed the chip; called before `removed` is emitted. */
  willRemove(chip: CpuiChip): void;
  /** The chip's focus target received focus. */
  focused(chip: CpuiChip): void;
}

/** @internal */
export const CPUI_CHIP_HOST = new InjectionToken<CpuiChipHost>('CPUI_CHIP_HOST');

/**
 * The chip host of a field that shows its values as removable chips before its text (tag entry,
 * multi-combo): the remove buttons stay out of the tab order, and after a removal focus goes to
 * the next chip, or to the field after the last one. Internal.
 */
export class __CpuiFieldChipHost implements CpuiChipHost {
  readonly selectionMode = () => 'none' as const;

  constructor(
    readonly isDisabled: () => boolean,
    private readonly chips: () => readonly CpuiChip[],
    private readonly focusField: () => void,
    private readonly injector: Injector,
  ) {}

  tabIndexOf(): number {
    return -1;
  }

  isSelected(): boolean {
    return false;
  }

  toggle(): void {}

  focused(): void {}

  willRemove(chip: CpuiChip): void {
    const index = this.chips().indexOf(chip);
    afterNextRender(
      () => {
        const next = this.chips()[index];
        if (next) next.focus();
        else this.focusField();
      },
      { injector: this.injector },
    );
  }
}

/**
 * A compact pill for a value, a tag or a filter (CpuiChip).
 *
 * ```html
 * <cpui-chip>Hypertension</cpui-chip>
 * <cpui-chip removable (removed)="drop(a)">{{ a }}</cpui-chip>
 * <button cpui-chip [(selected)]="unsigned">Unsigned</button>
 * ```
 *
 * - `cpui-chip` is static text; with `removable` it gets its own 24 px remove
 *   button, labelled "Remove …", which is the chip's focus target. Delete or
 *   Backspace on it removes the chip too. The chip does not leave the DOM by
 *   itself: drop the value in `(removed)`.
 * - `button[cpui-chip]` is a toggle (`aria-pressed`); a selected chip shows a
 *   check mark as well as the accent fill, so the state is not colour only.
 *   A toggle chip cannot also be removable (no button inside a button).
 *
 * A projected `cpui-avatar` (size 20) sits before the label.
 */
@Component({
  selector: 'cpui-chip, button[cpui-chip]',
  exportAs: 'cpuiChip',
  imports: [CpuiIcon],
  template: `
    @if (leadingIcon(); as icon) {
      <cpui-icon class="chip-icon" [name]="icon" />
    }
    <ng-content select="cpui-avatar" />
    <span class="label" [id]="labelId"><ng-content /></span>
    @if (removable() && !isButton) {
      <button
        #removeButton
        type="button"
        class="remove"
        [attr.aria-labelledby]="removeId + ' ' + labelId"
        [attr.tabindex]="tabIndex()"
        [disabled]="isDisabled()"
        (click)="remove()"
        (keydown)="onRemoveKeydown($event)"
        (focus)="host?.focused(this)"
      >
        <span class="label-text" [id]="removeId" hidden>{{ removeText }}</span>
        <cpui-icon name="window-close-symbolic" />
      </button>
    }
  `,
  styleUrl: './chip.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-chip',
    '[class.removable]': 'removable() && !isButton',
    '[class.toggle]': 'isButton',
    '[class]': 'statusClass()',
    '[class.disabled]': 'isDisabled()',
    '[attr.type]': 'isButton ? "button" : null',
    '[attr.role]': 'isButton && host?.selectionMode() === "single" ? "radio" : null',
    '[attr.aria-pressed]': 'pressedAttr()',
    '[attr.aria-checked]': 'checkedAttr()',
    '[attr.tabindex]': 'isButton ? tabIndex() : null',
    '[attr.disabled]': 'isButton && isDisabled() ? "" : null',
    '[attr.aria-disabled]': '!isButton && isDisabled() ? "true" : null',
    '(click)': 'onClick()',
    '(focus)': 'isButton && host?.focused(this)',
  },
})
export class CpuiChip {
  /** @internal */
  readonly host = inject(CPUI_CHIP_HOST, { optional: true });
  /** @internal */
  readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** @internal */
  readonly isButton = this.el.localName === 'button';

  /** The value the chip stands for in an `cpui-chip-set`; defaults to its label. */
  readonly value = input<unknown>(undefined);
  /** Adds a remove button (`cpui-chip` only). */
  readonly removable = input(false, { transform: booleanAttribute });
  /** Whether a toggle chip is on. In a chip set, the set's value decides. */
  readonly selected = input(false, { transform: booleanAttribute });
  readonly selectedChange = output<boolean>();
  /** Current `selected`: follows the input; `set()` changes it from code and emits `selectedChange`. */
  readonly selectedState = __twoWay(this.selected, this.selectedChange);
  /** Shows the error colours, for a value that failed validation. Wins over `variant`. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /**
   * A status colour (decision 0068): the chip is tinted with it, and a
   * selected toggle chip takes its fill. Pair it with an icon or wording that
   * carries the meaning; colour alone does not (WCAG 1.4.1).
   */
  readonly variant = input<StatusVariant | null>(null);
  /** Disables the chip (its remove button, or the toggle). */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** A leading icon. Decorative: the label carries the meaning. */
  readonly iconName = input<IconName | null>(null);

  /** Emitted when the user removes the chip. */
  readonly removed = output<void>();

  private readonly removeButton = viewChild<ElementRef<HTMLButtonElement>>('removeButton');

  protected readonly labelId = uniqueId('cpui-chip-label');
  protected readonly removeId = uniqueId('cpui-chip-remove');
  protected readonly removeText = $localize`:@@cpui.chip.remove:Remove`;

  /** Disabled by its own input or by the chip set / tag entry. */
  readonly isDisabled = computed(() => this.disabled() || !!this.host?.isDisabled());

  /** Whether the chip is on (from the chip set when it is in one). */
  readonly isSelected = computed(() => {
    if (!this.isButton) return false;
    const host = this.host;
    // `booleanAttribute` lets the bare `selected` attribute switch a chip on.
    return host && host.selectionMode() !== 'none' ? host.isSelected(this) : booleanAttribute(this.selectedState());
  });

  protected readonly leadingIcon = computed<IconName | null>(() =>
    this.isSelected() ? 'object-select-symbolic' : this.iconName(),
  );
  protected readonly statusClass = computed(() => __statusClass(this.invalid(), this.variant()));
  protected readonly tabIndex = computed(() => (this.host ? this.host.tabIndexOf(this) : 0));
  protected readonly pressedAttr = computed(() =>
    this.isButton && this.host?.selectionMode() !== 'single' ? String(this.isSelected()) : null,
  );
  protected readonly checkedAttr = computed(() =>
    this.isButton && this.host?.selectionMode() === 'single' ? String(this.isSelected()) : null,
  );

  /** @internal The chip's value in a set: `value`, else its label. */
  key(): unknown {
    const value = this.value();
    return value === undefined ? this.label() : value;
  }

  /** The chip's label text. */
  label(): string {
    return this.el.querySelector(':scope > .label')?.textContent?.trim() ?? '';
  }

  /** @internal The element that takes focus: the toggle itself or the remove button. */
  focusTarget(): HTMLElement | null {
    if (this.isButton) return this.el;
    return this.removeButton()?.nativeElement ?? null;
  }

  /** @internal Whether keyboard focus can land on the chip. */
  focusable(): boolean {
    return !this.isDisabled() && this.focusTarget() !== null;
  }

  /** Moves focus to the chip's focus target. */
  focus(): void {
    this.focusTarget()?.focus();
  }

  /** Removes the chip, as its remove button does. */
  remove(): void {
    if (this.isDisabled() || !this.removable()) return;
    this.host?.willRemove(this);
    this.removed.emit();
  }

  protected onClick(): void {
    if (!this.isButton || this.isDisabled()) return;
    if (this.host && this.host.selectionMode() !== 'none') {
      this.host.toggle(this);
    } else {
      this.selectedState.set(!booleanAttribute(this.selectedState()));
    }
  }

  protected onRemoveKeydown(event: KeyboardEvent): void {
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      this.remove();
    }
  }
}
