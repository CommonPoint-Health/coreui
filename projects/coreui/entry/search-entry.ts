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
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { DOCUMENT } from '@angular/common';
import { CpuiEntryIcon, CpuiEntryWrapperBase } from './entry-wrapper';
import { __CpuiEntryWrapperStyles } from './entry-wrapper-styles';
import { __loadStyles, __isApplePlatform, __isPrimaryModifier } from 'commonpoint-health-coreui';

// Terra's string (Terra.searchField.clear), so its translations apply.
const CLEAR = $localize`:@@cpui.search-entry.clear:Clear`;

/**
 * A search entry (GtkSearchEntry) around your `<input cpui-entry type="search">`:
 * a search icon, a clear button while there is text, Escape to clear, and a
 * debounced `searchChanged` output for search-as-you-type.
 *
 * ```html
 * <cpui-search-entry (searchChanged)="find($event)">
 *   <input cpui-entry type="search" aria-label="Search patients" />
 * </cpui-search-entry>
 * ```
 *
 * The clear button is not a tab stop (Escape does the same); `searchChanged`
 * fires `searchDelay` ms (150, GTK's default) after the last change, and at
 * once when the text is cleared. `stopSearch` fires on Escape
 * (GtkSearchEntry::stop-search), e.g. to close a search bar. `nextMatch` and
 * `previousMatch` fire on Ctrl+G and Shift+Ctrl+G (⌘G and Shift+⌘G on Apple
 * systems), for moving between results. `searchStarted` fires when an
 * `cpui-search-bar`'s key capture starts a search by typing into the entry.
 */
@Component({
  selector: 'cpui-search-entry',
  exportAs: 'cpuiSearchEntry',
  imports: [CpuiIcon, CpuiEntryIcon],
  template: `
    <cpui-icon class="cpui-entry-search-icon" name="system-search-symbolic" />
    <ng-content />
    @if (hasText()) {
      <button cpuiEntryIcon class="cpui-entry-clear" tabindex="-1" [attr.aria-label]="clearLabel" [attr.title]="clearLabel" (click)="clear()">
        <cpui-icon name="edit-clear-symbolic" />
      </button>
    }
    <ng-content select="[cpuiEntryEnd]" />
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'search',
    '(input)': 'onInput($event)',
    '(keydown.escape)': 'onEscape($event)',
    '(keydown)': 'onKeydown($event)',
    '(cpui-search-started)': 'onSearchStarted($event)',
  },
})
export class CpuiSearchEntry extends CpuiEntryWrapperBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiEntryWrapperStyles);
  /** Milliseconds from the last change to `searchChanged` (GtkSearchEntry:search-delay). */
  readonly searchDelay = input(150, { transform: numberAttribute });
  /** The text, after `searchDelay` (GtkSearchEntry::search-changed). */
  readonly searchChanged = output<string>();
  /** Escape was pressed (GtkSearchEntry::stop-search). */
  readonly stopSearch = output<void>();
  /** Ctrl+G, ⌘G on Apple systems (GtkSearchEntry::next-match): go to the next result. */
  readonly nextMatch = output<void>();
  /** Shift+Ctrl+G, Shift+⌘G on Apple systems (GtkSearchEntry::previous-match). */
  readonly previousMatch = output<void>();
  /** A search bar's key capture started a search in this entry (GtkSearchEntry::search-started). */
  readonly searchStarted = output<void>();

  protected readonly clearLabel = CLEAR;
  protected readonly hasText = computed(() => (this.entry()?.value() ?? '').length > 0);
  private timer: ReturnType<typeof setTimeout> | undefined;
  private lastText = '';
  // gtksearchentry.c binds <Control>g / <Shift><Control>g, and <Meta> on macOS (the primary modifier).
  private readonly apple = __isApplePlatform(inject(DOCUMENT).defaultView?.navigator);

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
    // Before clearing, so a handler still sees whether a search was running (the shortcuts dialog
    // closes on Escape only when there is none, as adw-shortcuts-dialog.c does).
    this.stopSearch.emit();
    if (this.hasText()) this.clear();
  }

  // gtk: gtksearchentry.c next-match / previous-match key bindings (class_init).
  protected onKeydown(event: KeyboardEvent): void {
    if (event.target !== this.entry()?.el || event.altKey || event.key.toLowerCase() !== 'g') return;
    if (!__isPrimaryModifier(event, this.apple)) return;
    event.preventDefault();
    if (event.shiftKey) this.previousMatch.emit();
    else this.nextMatch.emit();
  }

  // gtk: gtksearchentry.c input_intercepted_cb – the search bar's capture typed into the entry.
  protected onSearchStarted(event: Event): void {
    if (event.target === this.entry()?.el) this.searchStarted.emit();
  }
}
