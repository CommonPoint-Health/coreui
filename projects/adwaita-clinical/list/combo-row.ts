// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-combo-row.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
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
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  AdwOption,
  type DropdownSearchMatchMode,
  __ADW_OPTION_PARENT,
  __DropdownController,
  type __SingleDropdownHost,
  type __DropdownPopupConfig,
  __SEARCH_PLACEHOLDER,
} from 'adwaita-clinical/dropdown';
import { AdwEntry, AdwSearchEntry } from 'adwaita-clinical/entry';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwActionRowBase } from './action-row';
import { ADW_LIST_ROW } from './list-base';
import { __statusClass, type StatusVariant, __loadStyles, __trackInvalid } from 'adwaita-clinical';
import { __AdwActionRowStyles } from './action-row-styles';
import { __AdwComboRowStyles } from './combo-row-styles';
import { __AdwListStyles } from './list-styles';
import { __AdwDropdownStyles } from 'adwaita-clinical/dropdown';

/**
 * An action row that shows one of a list of options and opens the list to
 * change it (AdwComboRow).
 *
 * ```html
 * <adw-boxed-list>
 *   <adw-combo-row title="Route" [(value)]="route">
 *     <adw-option value="po">Oral</adw-option>
 *     <adw-option value="iv">Intravenous</adw-option>
 *   </adw-combo-row>
 * </adw-boxed-list>
 * ```
 *
 * The row is a combobox named by its title: a click, Enter, Space or Alt+Down
 * opens the list (a popover pointing at the arrow); Up / Down move between
 * rows, as in GTK, until it is open. In the list: arrows, Home / End, Page Up
 * / Down and typing move, Enter / Space / Tab choose, Escape closes. The
 * selected option shows at the end of the row, or as the subtitle with
 * `useSubtitle`. `searchEnabled` adds a search entry. Angular forms or
 * `[(value)]`.
 */
@Component({
  selector: 'adw-combo-row',
  exportAs: 'adwComboRow',
  imports: [AdwIcon, AdwSearchEntry, AdwEntry],
  template: `
    <button
      #trigger
      type="button"
      class="adw-row-activator"
      role="combobox"
      aria-haspopup="listbox"
      [disabled]="isDisabled()"
      [attr.aria-labelledby]="labelId()"
      [attr.aria-describedby]="descriptionId()"
      [attr.aria-expanded]="dropdown.isOpen()"
      [attr.aria-controls]="dropdown.listId"
      [attr.aria-activedescendant]="dropdown.isOpen() && !searchEnabled() ? dropdown.activeId() : null"
      [attr.aria-invalid]="isInvalid() ? 'true' : null"
      (click)="onTriggerClick()"
      (keydown)="onKeydown($event)"
    >
      <span class="visually-hidden">{{ selectedLabel() }}</span>
    </button>
    <div class="content">
      <div class="header">
        <div class="prefixes"><ng-content select="[adwRowPrefix]" /></div>
        @if (iconName(); as icon) {
          <adw-icon class="icon" [name]="icon" />
        }
        <div class="title">
          @if (title()) {
            <span class="title" [class.clamped]="titleLines() > 0"
                  [style.-webkit-line-clamp]="titleLines() || null"
                  [attr.title]="titleLines() > 0 ? title() : null" [id]="titleId">{{ title() }}</span>
          }
          @if (shownSubtitle()) {
            <span class="subtitle" [class.clamped]="subtitleLines() > 0"
                  [style.-webkit-line-clamp]="subtitleLines() || null"
                  [attr.title]="subtitleLines() > 0 ? shownSubtitle() : null" [id]="subtitleId">{{ shownSubtitle() }}</span>
          }
        </div>
        <div class="suffixes">
          <ng-content select="[adwRowSuffix]" />
          @if (!useSubtitle() && selectedLabel()) {
            <span class="current" [class]="statusClass()" aria-hidden="true" [attr.title]="selectedLabel()">{{ selectedLabel() }}</span>
          }
          <div #arrow class="arrow-box" [hidden]="options().length < 2">
            <adw-icon class="dropdown-arrow" name="pan-down-symbolic" />
          </div>
        </div>
      </div>
      <ng-content select="[adwRowBody]" />
    </div>

    <div #popup class="adw-dropdown-popup combo">
      @if (searchEnabled()) {
        <div class="dropdown-searchbar combo-searchbar">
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
      <div class="options" role="listbox" [id]="dropdown.listId" [attr.aria-labelledby]="labelId()">
        <ng-content select="adw-option, adw-option-section" />
      </div>
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: ADW_LIST_ROW, useExisting: forwardRef(() => AdwComboRow) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwComboRow), multi: true },
    { provide: __ADW_OPTION_PARENT, useExisting: forwardRef(() => AdwComboRow) },
  ],
  host: {
    class: 'adw-combo-row combo',
    '[class.has-open-popup]': 'dropdown.isOpen()',
  },
})
export class AdwComboRow<T = unknown>
  extends AdwActionRowBase
  implements ControlValueAccessor, OnInit, __SingleDropdownHost<T>
{
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwListStyles, __AdwActionRowStyles, __AdwDropdownStyles, __AdwComboRowStyles);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  /** The whole row opens the list (activatable while it has options to choose from). */
  protected override readonly alwaysActivatable = true;

  /** The selected option's value (AdwComboRow:selected). */
  readonly value = model<T | null>(null);
  /** Compares option values with the value (for objects). */
  readonly compareWith = input<(a: T | null, b: T | null) => boolean>((a, b) => a === b);
  /** Shows the selected option as the subtitle instead of at the end (AdwComboRow:use-subtitle). */
  readonly useSubtitle = input(false, { transform: booleanAttribute });
  /** Shows a search entry above the options (AdwComboRow:enable-search). */
  readonly searchEnabled = input(false, { transform: booleanAttribute });
  readonly searchMatchMode = input<DropdownSearchMatchMode>('prefix');
  /**
   * A status colour (decision 0068), e.g. `warning` for a value outside the
   * reference range. A failed validation shows `error` instead. Say what the
   * status means in the field's hint; colour alone does not (WCAG 1.4.1).
   */
  readonly variant = input<StatusVariant | null>(null);

  readonly options = contentChildren(AdwOption, { descendants: true });
  readonly popupConfig: __DropdownPopupConfig = { align: 'center', hasArrow: true, gap: 0 };
  readonly controlDisabled = computed(() => this.isDisabled() || this.options().length < 2);

  private readonly triggerEl = viewChild.required<ElementRef<HTMLElement>>('trigger');
  private readonly arrowEl = viewChild.required<ElementRef<HTMLElement>>('arrow');
  private readonly popupEl = viewChild.required<ElementRef<HTMLElement>>('popup');

  protected readonly dropdown = new __DropdownController<T>(this);
  protected readonly searchPlaceholder = __SEARCH_PLACEHOLDER;
  protected readonly selectedLabel = computed(() => this.dropdown.selectedOption()?.displayLabel() ?? '');
  protected readonly shownSubtitle = computed(() => (this.useSubtitle() ? this.selectedLabel() : this.subtitle()));
  protected readonly invalid = signal(false);
  protected readonly isInvalid = this.invalid.asReadonly();
  protected readonly statusClass = computed(() => __statusClass(this.isInvalid(), this.variant()));

  private onChange: (value: T | null) => void = () => {};
  private onTouched: () => void = () => {};

  ngOnInit(): void {
    __trackInvalid(this.injector, this.destroyRef, this.invalid);
  }

  override descriptionId(): string | null {
    return this.shownSubtitle() ? this.subtitleId : null;
  }

  /** Opens the list, as activating the row does (adw_combo_row_activate). */
  override activate(): void {
    this.dropdown.open();
  }

  trigger(): HTMLElement | undefined {
    return this.triggerEl().nativeElement;
  }

  anchor(): HTMLElement | undefined {
    return this.arrowEl().nativeElement;
  }

  popup(): HTMLElement | undefined {
    return this.popupEl().nativeElement;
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

  protected onTriggerClick(): void {
    this.dropdown.toggle();
  }

  /** Closed: Up / Down stay with the list (GTK row navigation); Alt+Down, Enter and Space open. */
  protected onKeydown(event: KeyboardEvent): void {
    const rowKeys = ['ArrowUp', 'ArrowDown', 'Home', 'End'];
    if (!this.dropdown.isOpen() && rowKeys.includes(event.key) && !(event.altKey && event.key === 'ArrowDown')) return;
    if (!this.dropdown.isOpen() && event.altKey && event.key === 'ArrowDown') {
      event.preventDefault();
      this.dropdown.open();
      return;
    }
    if (!this.dropdown.isOpen() && event.key.length === 1 && event.key !== ' ') return; // no typeahead while closed
    this.dropdown.onKeydown(event);
    // Keys the open list used must not move between rows too.
    if (this.dropdown.isOpen() || event.defaultPrevented) event.stopPropagation();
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
}
