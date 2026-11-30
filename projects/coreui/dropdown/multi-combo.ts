// SPDX-License-Identifier: LGPL-3.0-or-later
// Not in libadwaita (decision 0060): the dropdown's autocomplete field with a multi-select list and the
// chosen values as chips. Behaviour from gtkdropdown.c through DropdownController; APG Combobox.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  OnInit,
  ViewEncapsulation,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChildren,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { Directionality } from '@angular/cdk/bidi';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { __observeResize, __uniqueId as uniqueId, __statusClass, type StatusVariant, __loadStyles, __trackInvalid, __CpuiValueAccessor } from 'commonpoint-health-coreui';
import { CpuiChip, __CPUI_CHIP_HOST, __CpuiFieldChipHost } from 'commonpoint-health-coreui/chip';
import { CpuiIcon, type IconName } from 'commonpoint-health-coreui/icon';
import { CpuiSpinner } from 'commonpoint-health-coreui/spinner';
import {
  DropdownController,
  SEARCHING,
  noMatchesLabel,
  type MultipleDropdownHost,
  type DropdownPopupConfig,
  type DropdownSearchMatchMode,
} from './dropdown-base';
import { CPUI_OPTION_PARENT, CpuiOption, type CpuiOptionParent } from './option';
import { __CpuiDropdownStyles } from './dropdown-styles';
import { __CpuiEntryWrapperStyles } from 'commonpoint-health-coreui/entry';

/**
 * A text field that filters a list of options, where several can be chosen
 * (CpuiMultiCombo; APG Combobox with a multi-select listbox). The chosen
 * values show as removable chips before the text. Bind `[(value)]` (an
 * array) or Angular forms.
 *
 * ```html
 * <label for="team">Care team</label>
 * <cpui-multi-combo inputId="team" [(value)]="team">
 *   <cpui-option value="kim">Dr. Kim</cpui-option>
 *   <cpui-option value="osei">Dr. Osei</cpui-option>
 * </cpui-multi-combo>
 * ```
 *
 * Typing filters (and marks the match); Down / Up move, Enter or a click
 * toggles the active option and keeps the list open; choosing one clears the
 * typed text. Escape closes, then clears the text. Backspace in an empty field removes the last chip; the left
 * arrow (right in right-to-left text) at the start of the field moves into the
 * chips, where Delete or Backspace removes one. While the control does not
 * have focus, chips beyond two lines collapse into a "+n" chip. An option's
 * `iconName` is shown on its chip too.
 */
@Component({
  selector: 'cpui-multi-combo',
  exportAs: 'cpuiMultiCombo',
  imports: [CpuiChip, CpuiIcon, CpuiSpinner],
  template: `
    <div
      #field
      class="cpui-entry-wrapper multi-combo-field"
      role="presentation"
      [class]="statusClass()"
      [class.collapsed]="collapsed()"
      [class.idle]="!focusWithin() && values().length > 0"
      (click)="onFieldClick($event)"
      (keydown)="onChipKeydown($event)"
      (focusin)="focusWithin.set(true)"
      (focusout)="onFocusout($event)"
    >
      @for (v of values(); track $index) {
        <cpui-chip [removable]="!readonly()" [iconName]="iconOf(v)" (removed)="dropdown.deselect(v)">{{ labelOf(v) }}</cpui-chip>
      }
      <span #more class="cpui-chip more" hidden></span>
      <input
        #input
        class="cpui-entry"
        type="text"
        role="combobox"
        aria-autocomplete="list"
        autocomplete="off"
        [id]="inputId()"
        [placeholder]="values().length ? '' : placeholder()"
        [disabled]="controlDisabled()"
        [readOnly]="readonly()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        [attr.aria-describedby]="ariaDescribedby()"
        [attr.aria-expanded]="isOpen()"
        [attr.aria-controls]="dropdown.listId"
        [attr.aria-activedescendant]="isOpen() ? dropdown.activeId() : null"
        [attr.aria-invalid]="isInvalid() ? 'true' : null"
        [value]="dropdown.text()"
        (input)="dropdown.onAutocompleteInput($event)"
        (keydown)="onInputKeydown($event)"
        (blur)="onInputBlur()"
      />
      <button
        type="button"
        class="cpui-entry-icon"
        tabindex="-1"
        aria-hidden="true"
        [disabled]="controlDisabled() || readonly()"
        (mousedown)="$event.preventDefault()"
        (click)="onArrowClick()"
      >
        <cpui-icon name="pan-down-symbolic" />
      </button>
    </div>

    <div #popup class="cpui-dropdown-popup" (mousedown)="$event.preventDefault()">
      <div
        class="options"
        role="listbox"
        aria-multiselectable="true"
        [id]="dropdown.listId"
        [attr.aria-labelledby]="ariaLabelledby()"
        [attr.aria-label]="ariaLabelledby() ? null : ariaLabel()"
      >
        <ng-content />
      </div>
      @if (loading()) {
        <div class="dropdown-status" role="status"><cpui-spinner [size]="16" aria-hidden="true" />{{ searchingText }}</div>
      } @else if (isOpen() && dropdown.visibleCount() === 0 && dropdown.search().trim()) {
        <div class="dropdown-status dimmed" role="status">{{ noMatches() }}</div>
      }
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CpuiMultiCombo), multi: true },
    { provide: CPUI_OPTION_PARENT, useExisting: forwardRef(() => CpuiMultiCombo) },
    { provide: __CPUI_CHIP_HOST, useFactory: () => inject(CpuiMultiCombo).__chipHost },
  ],
  host: { class: 'cpui-multi-combo' },
})
export class CpuiMultiCombo<T = unknown> extends __CpuiValueAccessor<T[]> implements OnInit, CpuiOptionParent, MultipleDropdownHost<T> {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiEntryWrapperStyles, __CpuiDropdownStyles);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dir = inject(Directionality);

  /** The chosen values. */
  readonly value = model<T[]>([]);
  /** Compares option values with the chosen ones (for objects). */
  readonly compareWith = input<(a: T | null, b: T | null) => boolean>((a, b) => a === b);
  readonly searchMatchMode = input<DropdownSearchMatchMode>('prefix');
  readonly placeholder = input('');
  /** Id of the text field, for `<label for>`. */
  readonly inputId = input(uniqueId('cpui-multi-combo'));
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
  readonly ariaDescribedby = input<string | null>(null, { alias: 'aria-describedby' });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The value shows and can be focused, but the user cannot change it: the list stays closed and chips cannot be removed. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Shows the control as invalid regardless of its form control. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /**
   * A status colour (decision 0068), e.g. `warning` for a value outside the
   * reference range. A failed validation shows `error` instead. Say what the
   * status means in the field's hint; colour alone does not (WCAG 1.4.1).
   */
  readonly variant = input<StatusVariant | null>(null);
  /** Shows a "Searching…" row, while an app loads options for the text. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Text of the row shown when no option matches. Default: `No results for "…"`. */
  readonly noMatchesText = input<string | null>(null);
  /** Emitted as the user types, for apps that load options themselves. */
  readonly searchChanged = output<string>();

  readonly options = contentChildren(CpuiOption, { descendants: true });
  readonly popupConfig: DropdownPopupConfig = { align: 'start', hasArrow: false, gap: 6 };
  readonly autocomplete = signal(true).asReadonly();
  readonly multiple = true;
  readonly searchEnabled = signal(false).asReadonly();

  readonly controlDisabled = computed(() => this.disabled() || this.formDisabled());
  private readonly controlInvalid = signal(false);
  protected readonly isInvalid = computed(() => this.invalid() || this.controlInvalid());
  protected readonly statusClass = computed(() => __statusClass(this.isInvalid(), this.variant()));

  protected readonly dropdown = new DropdownController<T>(this);
  readonly isOpen = this.dropdown.isOpen;
  protected readonly values = computed(() => this.value());

  protected readonly searchingText = SEARCHING;
  protected readonly noMatches = computed(() => this.noMatchesText() ?? noMatchesLabel(this.dropdown.search()));

  /** Whether focus is inside the control (chips never collapse then). */
  protected readonly focusWithin = signal(false);
  /** How many chips are folded into "+n". */
  private readonly hiddenCount = signal(0);
  protected readonly collapsed = computed(() => this.hiddenCount() > 0);

  private readonly fieldEl = viewChild.required<ElementRef<HTMLElement>>('field');
  private readonly inputEl = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly moreEl = viewChild.required<ElementRef<HTMLElement>>('more');
  private readonly popupEl = viewChild.required<ElementRef<HTMLElement>>('popup');
  private readonly chips = viewChildren(CpuiChip);
  /** @internal */
  readonly __chipHost = new __CpuiFieldChipHost(() => this.controlDisabled(), () => this.chips(), () => this.focus(), this.injector);
  /** Labels of chosen values whose options have gone (async sources). */
  private readonly labels = new Map<unknown, string>();
  private readonly icons = new Map<unknown, IconName | null>();


  constructor() {
    super();
    // Fold chips past the second line into "+n" while the control lacks focus.
    afterRenderEffect(() => {
      const chips = this.chips();
      const focused = this.focusWithin();
      this.values();
      this.fold(chips, focused);
    });
    // Labels and fonts arrive after the first render, and widths change: fold again on resize.
    afterNextRender(() => {
      __observeResize(
        this.fieldEl().nativeElement,
        () => this.fold(this.chips(), this.focusWithin()),
        this.destroyRef,
        { skipHidden: true },
      );
    });
  }

  ngOnInit(): void {
    __trackInvalid(this.injector, this.destroyRef, this.controlInvalid);
  }

  /** The label of a chosen value: its option's, else the last one seen. */
  protected labelOf(value: T): string {
    const compare = this.compareWith();
    const option = this.options().find((o) => compare(o.value() as T, value));
    if (option) {
      const label = option.displayLabel();
      this.labels.set(value, label);
      return label;
    }
    return this.labels.get(value) ?? String(value);
  }

  /** The icon of a chosen value's chip: its option's `iconName`, else the last one seen. */
  protected iconOf(value: T): IconName | null {
    const compare = this.compareWith();
    const option = this.options().find((o) => compare(o.value() as T, value));
    if (option) {
      const icon = option.iconName();
      this.icons.set(value, icon);
      return icon;
    }
    return this.icons.get(value) ?? null;
  }

  /** Opens the list. */
  open(): void {
    this.dropdown.open('first');
  }

  /** Closes the list. */
  close(): void {
    this.dropdown.close();
  }

  /** Moves focus to the text field. */
  focus(): void {
    this.inputEl().nativeElement.focus();
  }

  trigger(): HTMLElement | undefined {
    return this.inputEl().nativeElement;
  }

  anchor(): HTMLElement | undefined {
    return this.fieldEl().nativeElement;
  }

  popup(): HTMLElement | undefined {
    return this.popupEl().nativeElement;
  }

  changed(value: T[]): void {
    this.onChange(value);
  }

  touched(): void {}

  searchTextChanged(text: string): void {
    this.searchChanged.emit(text);
  }

  __optionClicked(option: CpuiOption): void {
    this.dropdown.__optionClicked(option);
  }

  __optionHovered(option: CpuiOption): void {
    this.dropdown.__optionHovered(option);
  }

  protected onFieldClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.focus();
  }

  protected onArrowClick(): void {
    this.focus();
    this.dropdown.toggle();
  }

  protected onInputKeydown(event: KeyboardEvent): void {
    const field = this.inputEl().nativeElement;
    const back = this.dir.value === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    if (event.key === back && field.selectionStart === 0 && field.selectionEnd === 0 && this.chips().length) {
      event.preventDefault();
      this.dropdown.close(false);
      this.chips().at(-1)?.focus();
      return;
    }
    this.dropdown.onKeydown(event);
  }

  protected onChipKeydown(event: KeyboardEvent): void {
    const chips = this.chips();
    const index = chips.findIndex((chip) => chip.focusTarget() === event.target);
    if (index < 0) return;
    const rtl = this.dir.value === 'rtl';
    const step = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1 }[event.key as 'ArrowLeft'];
    if (!step) return;
    event.preventDefault();
    const next = chips[index + step];
    if (next) next.focus();
    else if (step > 0) this.focus();
  }

  protected onInputBlur(): void {
    // Presses in the list keep focus in the field, so a blur means focus left the field.
    this.dropdown.close(false);
    this.dropdown.commitText();
  }

  protected onFocusout(event: FocusEvent): void {
    if (this.fieldEl().nativeElement.contains(event.relatedTarget as Node | null)) return;
    this.focusWithin.set(false);
    this.onTouched();
  }

  /**
   * Hides the chips that start below the second line and shows "+n" in their
   * place, taking back chips until "+n" fits on the second line too.
   */
  private fold(chips: readonly CpuiChip[], focused: boolean): void {
    // DOM work, not bindings: each step has to be measured before the next.
    const more = this.moreEl().nativeElement;
    for (const chip of chips) chip.el.hidden = false;
    more.hidden = true;
    let hidden = 0;
    if (!focused && chips.length > 1) {
      const top = chips[0].el.offsetTop;
      const line = chips[0].el.offsetHeight;
      // Second-line chips start about one line (plus the gap) below the first; third-line ones two.
      const beyond = (el: HTMLElement) => el.offsetTop > top + line * 1.75;
      let first = chips.findIndex((chip) => beyond(chip.el));
      if (first > 0) {
        const show = () => {
          const rest = this.values().slice(first);
          more.textContent = `+${rest.length}`;
          more.title = rest.map((v) => this.labelOf(v)).join(', ');
          more.setAttribute('aria-label', $localize`:@@cpui.multi-combo.more:${rest.length}:COUNT: more: ${more.title}:NAMES:`);
        };
        for (const chip of chips.slice(first)) chip.el.hidden = true;
        more.hidden = false;
        show();
        // The arrow comes last; it has to stay on the second line too.
        const arrow = this.fieldEl().nativeElement.querySelector<HTMLElement>(':scope > .cpui-entry-icon');
        while (first > 1 && (beyond(more) || (arrow && beyond(arrow)))) {
          first--;
          chips[first].el.hidden = true;
          show();
        }
        hidden = chips.length - first;
      }
    }
    if (hidden !== this.hiddenCount()) this.hiddenCount.set(hidden);
  }

  writeValue(value: T[] | null): void {
    this.value.set(value ?? []);
  }
}
