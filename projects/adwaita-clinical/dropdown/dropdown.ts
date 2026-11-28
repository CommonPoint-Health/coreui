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
  AbstractControl,
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  NgControl,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { AdwEntry, AdwSearchEntry } from 'adwaita-clinical/entry';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwSpinner } from 'adwaita-clinical/spinner';
import {
  DropdownController,
  SEARCHING,
  noMatchesLabel,
  type DropdownHost,
  type DropdownPopupConfig,
  type DropdownSearchMatchMode,
} from './dropdown-base';
import { ADW_OPTION_PARENT, AdwOption, type AdwOptionParent } from './option';
import { __uniqueId as uniqueId, __loadStyles, __statusClass, type StatusVariant } from 'adwaita-clinical';
import { __AdwDropdownStyles } from './dropdown-styles';
import { __AdwButtonStyles } from 'adwaita-clinical/button';
import { __AdwEntryWrapperStyles } from 'adwaita-clinical/entry';

/** Strings shared with the combo row. */
export const NONE_LABEL = $localize`:@@adw.dropdown.none:(None)`;
export const SEARCH_PLACEHOLDER = $localize`:@@adw.dropdown.search:Search…`;

/**
 * A button that shows one of a list of options and opens the list to change
 * it (GtkDropDown; APG Select-only Combobox).
 *
 * ```html
 * <label for="route">Route</label>
 * <adw-dropdown buttonId="route" [(value)]="route">
 *   <adw-option value="po">Oral</adw-option>
 *   <adw-option value="iv">Intravenous</adw-option>
 * </adw-dropdown>
 * ```
 *
 * The button keeps focus (role combobox, `aria-activedescendant`): Down / Up /
 * Home / End / Page Up / Page Down and typing move through the options, Enter,
 * Space or Tab choose, Escape closes. The popup lines up with the button's
 * start and is at least as wide (GTK). `enableSearch` adds a search entry,
 * which then takes focus. Angular forms: `formControl` / `ngModel`.
 */
@Component({
  selector: 'adw-dropdown',
  exportAs: 'adwDropdown',
  imports: [AdwIcon, AdwSearchEntry, AdwEntry, AdwSpinner],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwDropdown), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => AdwDropdown), multi: true },
    { provide: ADW_OPTION_PARENT, useExisting: forwardRef(() => AdwDropdown) },
  ],
  host: {
    class: 'adw-dropdown',
    '[class.flat]': 'flat()',
  },
  template: `
    @if (autocomplete()) {
      <span #field class="adw-entry-wrapper combo-entry" role="presentation" [class]="statusClass()" (click)="onFieldClick($event)">
        <input
          #input
          class="adw-entry"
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
          [placeholder]="fieldPlaceholder()"
          [value]="dropdown.text()"
          (input)="dropdown.onAutocompleteInput($event)"
          (keydown)="dropdown.onKeydown($event)"
          (blur)="onFieldBlur()"
        />
        <button
          type="button"
          class="adw-entry-icon"
          tabindex="-1"
          aria-hidden="true"
          [disabled]="controlDisabled()"
          (mousedown)="$event.preventDefault()"
          (click)="onArrowClick()"
        >
          <adw-icon name="pan-down-symbolic" />
        </button>
      </span>
    } @else {
    <button
      #button
      type="button"
      class="adw-button combo"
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
      [attr.aria-activedescendant]="isOpen() && !enableSearch() ? dropdown.activeId() : null"
      [attr.aria-invalid]="isInvalid() ? 'true' : null"
      [attr.data-ac-open]="isOpen() ? '' : null"
      [disabled]="controlDisabled()"
      (click)="onClick($event)"
      (keydown)="dropdown.onKeydown($event)"
      (blur)="isOpen() || onTouched()"
    >
      <span class="label" [class.none]="!selectedOption()" [attr.title]="buttonLabel()">{{ buttonLabel() }}</span>
      <adw-icon class="arrow" name="pan-down-symbolic" />
    </button>
    }

    <div #popup class="adw-dropdown-popup" (mousedown)="onPopupMousedown($event)">
      @if (enableSearch()) {
        <div class="dropdown-searchbar">
          <adw-search-entry (stopSearch)="dropdown.close()">
            <input
              adw-entry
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
          </adw-search-entry>
        </div>
      }
      <div class="options" role="listbox" [id]="dropdown.listId" [attr.aria-labelledby]="labelledBy()">
        <ng-content />
      </div>
      @if (autocomplete() && loading()) {
        <div class="dropdown-status" role="status"><adw-spinner [size]="16" aria-hidden="true" />{{ searchingText }}</div>
      } @else if (isOpen() && dropdown.visibleCount() === 0 && dropdown.search().trim()) {
        <div class="dropdown-status dimmed" role="status">{{ noMatches() }}</div>
      }
    </div>
  `,
})
export class AdwDropdown<T = unknown>
  implements ControlValueAccessor, Validator, AdwOptionParent, DropdownHost<T>
{
  protected readonly injector = inject(Injector);

  /** The selected option's value (GtkDropDown:selected). */
  readonly value = model<T | null>(null);
  /** Compares option values with the value (for objects). */
  readonly compareWith = input<(a: T | null, b: T | null) => boolean>((a, b) => a === b);
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows a search entry above the options (GtkDropDown:enable-search). */
  readonly enableSearch = input(false, { transform: booleanAttribute });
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
   * leaves the value null and fails validation with `adwUnmatched`.
   */
  readonly autocomplete = input(false, { transform: booleanAttribute });
  /** Autocomplete: shows a "Searching…" row, while an app loads options for the text. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Text of the row shown when no option matches. Default: `No results for "…"`. */
  readonly noMatchesText = input<string | null>(null);
  /** Autocomplete: emitted as the user types, for apps that load options themselves. */
  readonly searchChange = output<string>();

  readonly options = contentChildren(AdwOption, { descendants: true });

  protected readonly formDisabled = signal(false);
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

  private onChange: (value: T | null) => void = () => {};
  private onValidatorChange: () => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    afterNextRender(() => {
      // Looked up here, not injected: NgControl depends on this accessor.
      const control = this.injector.get(NgControl, null, { self: true, optional: true })?.control;
      if (!control) return;
      const update = () => this.controlInvalid.set(control.invalid && (control.touched || control.dirty));
      update();
      const sub = control.events.subscribe(update);
      this.injector.get(DestroyRef).onDestroy(() => sub.unsubscribe());
    });
    effect(() => {
      this.dropdown.unmatched();
      untracked(() => this.onValidatorChange());
    });
  }

  searchChanged(text: string): void {
    this.searchChange.emit(text);
  }

  validate(_control: AbstractControl): ValidationErrors | null {
    return this.dropdown.unmatched() ? { adwUnmatched: { text: this.dropdown.text().trim() } } : null;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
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

  __optionClicked(option: AdwOption): void {
    this.dropdown.__optionClicked(option);
  }

  __optionHovered(option: AdwOption): void {
    this.dropdown.__optionHovered(option);
  }

  writeValue(value: T | null): void {
    this.value.set(value);
  }

  registerOnChange(fn: (value: T | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }

  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwButtonStyles, __AdwEntryWrapperStyles, __AdwDropdownStyles);
  /** No button fill until hovered (GtkDropDown `.flat`). */
  readonly flat = input(false, { transform: booleanAttribute });
  /** Text when nothing is selected; GTK's is "(None)". */
  readonly placeholder = input<string>(NONE_LABEL);
  /** Id of the button, for `<label for>`. */
  readonly buttonId = input(uniqueId('adw-dropdown'));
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
