// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtksearchentry.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ViewEncapsulation,
  computed,
  inject,
  input,
  numberAttribute,
  output,
} from '@angular/core';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwEntryIcon, AdwEntryWrapperBase } from './entry-wrapper';

// Terra's string (Terra.searchField.clear), so its translations apply.
const CLEAR = $localize`:@@adw.search-entry.clear:Clear`;

/**
 * A search entry (GtkSearchEntry) around your `<input adw-entry type="search">`:
 * a search icon, a clear button while there is text, Escape to clear, and a
 * debounced `searchChanged` output for search-as-you-type.
 *
 * ```html
 * <adw-search-entry (searchChanged)="find($event)">
 *   <input adw-entry type="search" aria-label="Search patients" />
 * </adw-search-entry>
 * ```
 *
 * The clear button is not a tab stop (Escape does the same); `searchChanged`
 * fires `searchDelay` ms (150, GTK's default) after the last change, and at
 * once when the text is cleared. `stopSearch` fires on Escape
 * (GtkSearchEntry::stop-search), e.g. to close a search bar.
 */
@Component({
  selector: 'adw-search-entry',
  exportAs: 'adwSearchEntry',
  imports: [AdwIcon, AdwEntryIcon],
  template: `
    <adw-icon class="adw-entry-search-icon" name="system-search-symbolic" />
    <ng-content />
    @if (hasText()) {
      <button adwEntryIcon class="adw-entry-clear" tabindex="-1" [attr.aria-label]="clearLabel" [attr.title]="clearLabel" (click)="clear()">
        <adw-icon name="edit-clear-symbolic" />
      </button>
    }
    <ng-content select="[adwEntryEnd]" />
  `,
  styleUrl: './entry-wrapper.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'search',
    '(input)': 'onInput($event)',
    '(keydown.escape)': 'onEscape($event)',
  },
})
export class AdwSearchEntry extends AdwEntryWrapperBase {
  /** Milliseconds from the last change to `searchChanged` (GtkSearchEntry:search-delay). */
  readonly searchDelay = input(150, { transform: numberAttribute });
  /** The text, after `searchDelay` (GtkSearchEntry::search-changed). */
  readonly searchChanged = output<string>();
  /** Escape was pressed (GtkSearchEntry::stop-search). */
  readonly stopSearch = output<void>();

  protected readonly clearLabel = CLEAR;
  protected readonly hasText = computed(() => (this.entry()?.value() ?? '').length > 0);
  private timer: ReturnType<typeof setTimeout> | undefined;
  private lastText = '';

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** Clears the text, as the clear button does, and focuses the entry. */
  clear(): void {
    const el = this.entry()?.el;
    if (!el) return;
    el.value = '';
    // Let Angular forms and listeners see the change.
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.focus();
  }

  protected onInput(event: Event): void {
    const el = this.entry()?.el;
    if (!el || event.target !== el) return;
    const value = el.value;
    if (value === this.lastText) return;
    this.lastText = value;
    clearTimeout(this.timer);
    if (value === '') {
      this.searchChanged.emit('');
    } else {
      this.timer = setTimeout(() => this.searchChanged.emit(value), this.searchDelay());
    }
  }

  protected onEscape(event: Event): void {
    if (event.target !== this.entry()?.el) return;
    event.preventDefault();
    if (this.hasText()) this.clear();
    this.stopSearch.emit();
  }
}
