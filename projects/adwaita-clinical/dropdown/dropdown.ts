// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkdropdown.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  forwardRef,
  input,
  viewChild,
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { AdwEntry, AdwSearchEntry } from 'adwaita-clinical/entry';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwDropdownBase, type DropdownPopupConfig } from './dropdown-base';
import { ADW_OPTION_PARENT } from './option';
import { __uniqueId as uniqueId } from 'adwaita-clinical';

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
  imports: [AdwIcon, AdwSearchEntry, AdwEntry],
  styleUrls: ['../button/button.scss', './dropdown.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwDropdown), multi: true },
    { provide: ADW_OPTION_PARENT, useExisting: forwardRef(() => AdwDropdown) },
  ],
  host: {
    class: 'adw-dropdown',
    '[class.flat]': 'flat()',
  },
  template: `
    <button
      #button
      type="button"
      class="adw-button combo"
      role="combobox"
      aria-haspopup="listbox"
      [class.flat]="flat()"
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

    <div #popup class="adw-dropdown-popup">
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
    </div>
  `,
})
export class AdwDropdown<T = unknown> extends AdwDropdownBase<T> {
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
  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button');
  private readonly popupEl = viewChild.required<ElementRef<HTMLElement>>('popup');

  protected readonly buttonLabel = computed(() => this.selectedOption()?.displayLabel() ?? this.placeholder());
  /** The listbox is named like the button: by its label, or the button itself. */
  protected readonly labelledBy = computed(() => this.ariaLabelledby() ?? this.buttonId());

  trigger(): HTMLElement | undefined {
    return this.button().nativeElement;
  }

  anchor(): HTMLElement | undefined {
    return this.button().nativeElement;
  }

  popup(): HTMLElement | undefined {
    return this.popupEl().nativeElement;
  }

  /** Focuses the button. */
  focus(): void {
    this.button().nativeElement.focus();
  }

  protected onClick(event: Event): void {
    // Keyboard clicks are handled on keydown.
    if ((event as MouseEvent).detail === 0) return;
    this.dropdown.toggle();
  }
}
