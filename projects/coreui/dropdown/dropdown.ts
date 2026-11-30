// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkdropdown.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChildren,
  effect,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
} from '@angular/forms';
import { CpuiEntry, CpuiSearchEntry } from 'commonpoint-health-coreui/entry';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiSpinner } from 'commonpoint-health-coreui/spinner';
import {
  DropdownController,
  SEARCHING,
  noMatchesLabel,
  type SingleDropdownHost,
  type DropdownPopupConfig,
  type DropdownSearchMatchMode,
} from './dropdown-base';
import { CPUI_OPTION_PARENT, CpuiOption, type CpuiOptionParent } from './option';
import { __uniqueId as uniqueId, __loadStyles, __statusClass, type StatusVariant, __trackInvalid, __CpuiValidatingValueAccessor } from 'commonpoint-health-coreui';
import { __CpuiDropdownStyles } from './dropdown-styles';
import { __CpuiButtonStyles } from 'commonpoint-health-coreui/button';
import { __CpuiEntryWrapperStyles } from 'commonpoint-health-coreui/entry';

/** Strings shared with the combo row. */
export const NONE_LABEL = $localize`:@@cpui.dropdown.none:(None)`;
export const SEARCH_PLACEHOLDER = $localize`:@@cpui.dropdown.search:Search…`;

/**
 * A button that shows one of a list of options and opens the list to change
 * it (GtkDropDown; APG Select-only Combobox).
 *
 * ```html
 * <label for="route">Route</label>
 * <cpui-dropdown buttonId="route" [(value)]="route">
 *   <cpui-option value="po">Oral</cpui-option>
 *   <cpui-option value="iv">Intravenous</cpui-option>
 * </cpui-dropdown>
 * ```
 *
 * The button keeps focus (role combobox, `aria-activedescendant`): Down / Up /
 * Home / End / Page Up / Page Down and typing move through the options, Enter,
 * Space or Tab choose, Escape closes. The popup lines up with the button's
 * start and is at least as wide (GTK). `searchEnabled` adds a search entry,
 * which then takes focus. Angular forms: `formControl` / `ngModel`.
 */
@Component({
  selector: 'cpui-dropdown',
  exportAs: 'cpuiDropdown',
  imports: [CpuiIcon, CpuiSearchEntry, CpuiEntry, CpuiSpinner],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CpuiDropdown), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => CpuiDropdown), multi: true },
    { provide: CPUI_OPTION_PARENT, useExisting: forwardRef(() => CpuiDropdown) },
  ],
  host: {
    class: 'cpui-dropdown',
    '[class.flat]': 'flat()',
  },
  template: `
    @if (autocomplete()) {
      <span #field class="cpui-entry-wrapper combo-entry" role="presentation" [class]="statusClass()" (click)="onFieldClick($event)">
        <input
          #input
          class="cpui-entry"
          type="text"
          role="combobox"
          aria-autocomplete="list"
          autocomplete="off"
          [attr.id]="buttonId()"
          [attr.aria-label]="ariaLabel()"
          [attr.aria-labelledby]="ariaLabelledby()"
          [attr.aria-describedby]="ariaDescribedby()"
          [attr.aria-expanded]="isOpen()"
          [attr.aria-controls]="dropdown.listId"
          [attr.aria-activedescendant]="isOpen() ? dropdown.activeId() : null"
          [attr.aria-invalid]="isInvalid() ? 'true' : null"
          [disabled]="controlDisabled()"
          [readOnly]="readonly()"
          [placeholder]="fieldPlaceholder()"
          [value]="dropdown.text()"
          (input)="dropdown.onAutocompleteInput($event)"
          (keydown)="dropdown.onKeydown($event)"
          (blur)="onFieldBlur()"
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
      </span>
    } @else {
    <button
      #button
      type="button"
      class="cpui-button combo"
      role="combobox"
      aria-haspopup="listbox"
      [class.flat]="flat()"
      [class]="statusClass()"
      [attr.id]="buttonId()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledby()"
      [attr.aria-describedby]="ariaDescribedby()"
      [attr.aria-expanded]="isOpen()"
      [attr.aria-controls]="dropdown.listId"
      [attr.aria-activedescendant]="isOpen() && !searchEnabled() ? dropdown.activeId() : null"
      [attr.aria-invalid]="isInvalid() ? 'true' : null"
      [attr.data-cpui-open]="isOpen() ? '' : null"
      [attr.aria-readonly]="readonly() ? 'true' : null"
      [disabled]="controlDisabled()"
      (click)="onClick($event)"
      (keydown)="dropdown.onKeydown($event)"
      (blur)="isOpen() || onTouched()"
    >
      <span class="label" [class.none]="!selectedOption()" [attr.title]="buttonLabel()">{{ buttonLabel() }}</span>
      <cpui-icon class="arrow" name="pan-down-symbolic" />
    </button>
    }

    <div #popup class="cpui-dropdown-popup" (mousedown)="onPopupMousedown($event)">
      @if (searchEnabled()) {
        <div class="dropdown-searchbar">
          <cpui-search-entry (stopSearch)="dropdown.close()">
            <input
              cpui-entry
              type="search"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded="true"
              [attr.aria-label]="searchPlaceholder"
              [attr.aria-controls]="dropdown.listId"
              [attr.aria-activedescendant]="dropdown.activeId()"
              [placeholder]="searchPlaceholder"
              (input)="dropdown.onSearchInput($event)"
              (keydown)="dropdown.onKeydown($event)"
            />
          </cpui-search-entry>
        </div>
      }
      <div class="options" role="listbox" [id]="dropdown.listId" [attr.aria-labelledby]="labelledBy()">
        <ng-content />
      </div>
      @if (autocomplete() && loading()) {
        <div class="dropdown-status" role="status"><cpui-spinner [size]="16" aria-hidden="true" />{{ searchingText }}</div>
      } @else if (isOpen() && dropdown.visibleCount() === 0 && dropdown.search().trim()) {
        <div class="dropdown-status dimmed" role="status">{{ noMatches() }}</div>
      }
    </div>
  `,
})
export class CpuiDropdown<T = unknown> extends __CpuiValidatingValueAccessor<T | null> implements CpuiOptionParent, SingleDropdownHost<T> {
  protected readonly injector = inject(Injector);

  /** The selected option's value (GtkDropDown:selected). */
  readonly value = model<T | null>(null);
  /** Compares option values with the value (for objects). */
  readonly compareWith = input<(a: T | null, b: T | null) => boolean>((a, b) => a === b);
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The value shows and can be focused, but the user cannot change it: the list stays closed. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Shows a search entry above the options (GtkDropDown:enable-search). */
  readonly searchEnabled = input(false, { transform: booleanAttribute });
  readonly searchMatchMode = input<DropdownSearchMatchMode>('prefix');
  /** Shows the control as invalid regardless of its form control. */
  readonly invalid = input(false, { transform: booleanAttribute });
  /**
   * A status colour (decision 0068), e.g. `warning` for a value outside the
   * reference range. A failed validation shows `error` instead. Say what the
   * status means in the field's hint; colour alone does not (WCAG 1.4.1).
   */
  readonly variant = input<StatusVariant | null>(null);
  /**
   * Makes the control a text field that filters the options as you type (APG
   * Combobox with list autocomplete; decision 0053). Text that names no option
   * leaves the value null and fails validation with `cpuiUnmatched`.
   */
  readonly autocomplete = input(false, { transform: booleanAttribute });
  /** Autocomplete: shows a "Searching…" row, while an app loads options for the text. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Text of the row shown when no option matches. Default: `No results for "…"`. */
  readonly noMatchesText = input<string | null>(null);
  /** Autocomplete: emitted as the user types, for apps that load options themselves. */
  readonly searchChanged = output<string>();

  readonly options = contentChildren(CpuiOption, { descendants: true });

  readonly controlDisabled = computed(() => this.disabled() || this.formDisabled());
  private readonly controlInvalid = signal(false);
  protected readonly isInvalid = computed(
    () => this.invalid() || this.controlInvalid() || this.dropdown.unmatched(),
  );
  protected readonly statusClass = computed(() => __statusClass(this.isInvalid(), this.variant()));

  protected readonly dropdown = new DropdownController<T>(this);
  /** The option holding the value. */
  readonly selectedOption = this.dropdown.selectedOption;
  /** Whether the popup is open. */
  readonly isOpen = this.dropdown.isOpen;
  /** The row text when nothing matches. */
  protected readonly noMatches = computed(
    () => this.noMatchesText() ?? noMatchesLabel(this.dropdown.search()),
  );
  protected readonly searchingText = SEARCHING;


  protected readonly errors = computed(() =>
    this.dropdown.unmatched() ? { cpuiUnmatched: { text: this.dropdown.text().trim() } } : null,
  );

  constructor() {
    super();
    afterNextRender(() => __trackInvalid(this.injector, this.injector.get(DestroyRef), this.controlInvalid));
    effect(() => {
      this.dropdown.unmatched();
      untracked(() => this.onValidatorChange());
    });
  }

  searchTextChanged(text: string): void {
    this.searchChanged.emit(text);
  }

  /** Opens the list. */
  open(focus: 'selected' | 'first' | 'last' = 'selected'): void {
    this.dropdown.open(focus);
  }

  /** Closes the list. */
  close(): void {
    this.dropdown.close();
  }

  changed(value: T | null): void {
    this.onChange(value);
  }

  touched(): void {
    this.onTouched();
  }

  __optionClicked(option: CpuiOption): void {
    this.dropdown.__optionClicked(option);
  }

  __optionHovered(option: CpuiOption): void {
    this.dropdown.__optionHovered(option);
  }

  writeValue(value: T | null): void {
    this.value.set(value);
  }

  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiButtonStyles, __CpuiEntryWrapperStyles, __CpuiDropdownStyles);
  /** No button fill until hovered (GtkDropDown `.flat`). */
  readonly flat = input(false, { transform: booleanAttribute });
  /** Text when nothing is selected; GTK's is "(None)". */
  readonly placeholder = input<string>(NONE_LABEL);
  /** Id of the button, for `<label for>`. */
  readonly buttonId = input(uniqueId('cpui-dropdown'));
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
  readonly ariaDescribedby = input<string | null>(null, { alias: 'aria-describedby' });

  protected readonly searchPlaceholder = SEARCH_PLACEHOLDER;
  readonly popupConfig: DropdownPopupConfig = { align: 'start', hasArrow: false, gap: 6 };
  private readonly button = viewChild<ElementRef<HTMLButtonElement>>('button');
  private readonly field = viewChild<ElementRef<HTMLElement>>('field');
  private readonly input = viewChild<ElementRef<HTMLInputElement>>('input');
  private readonly popupEl = viewChild.required<ElementRef<HTMLElement>>('popup');

  /** The text field's placeholder: GTK's "(None)" is a button label, not a hint. */
  protected readonly fieldPlaceholder = computed(() => (this.placeholder() === NONE_LABEL ? '' : this.placeholder()));
  protected readonly buttonLabel = computed(() => this.selectedOption()?.displayLabel() ?? this.placeholder());
  /** The listbox is named like the button: by its label, or the button itself. */
  protected readonly labelledBy = computed(() => this.ariaLabelledby() ?? this.buttonId());

  trigger(): HTMLElement | undefined {
    return (this.input() ?? this.button())?.nativeElement;
  }

  anchor(): HTMLElement | undefined {
    return (this.field() ?? this.button())?.nativeElement;
  }

  popup(): HTMLElement | undefined {
    return this.popupEl().nativeElement;
  }

  /** Focuses the button (or the text field). */
  focus(): void {
    this.trigger()?.focus();
  }

  protected onFieldClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.input()?.nativeElement.focus();
  }

  protected onArrowClick(): void {
    this.input()?.nativeElement.focus();
    this.dropdown.toggle();
  }

  protected onFieldBlur(): void {
    // Presses in the list keep focus in the field, so a blur means focus left the control.
    this.dropdown.close(false);
    this.dropdown.commitText();
  }

  /** Autocomplete: a press in the list must not take focus from the field. */
  protected onPopupMousedown(event: MouseEvent): void {
    if (this.autocomplete()) event.preventDefault();
  }

  protected onClick(event: Event): void {
    // Keyboard clicks are handled on keydown.
    if ((event as MouseEvent).detail === 0) return;
    this.dropdown.toggle();
  }
}
