// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtksearchbar.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  effect,
  inject,
  input,
  untracked,
  viewChild,
  output,
} from '@angular/core';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { __CpuiToolbarViewStyles } from './toolbar-view-styles';
import { __loadStyles, __isEditable, __isTypeToSearchKey, __twoWay } from 'commonpoint-health-coreui';
import { __CpuiToolbarsStyles } from 'commonpoint-health-coreui/header-bar';

const CLOSE = $localize`:@@cpui.search-bar.close:Close Search`;

/**
 * A bar that slides in to hold a search entry (GtkSearchBar; role search).
 * Usually a top bar of an `cpui-toolbar-view`, toggled by a search button in
 * the header bar.
 *
 * ```html
 * <button cpui-toggle-button cpuiHeaderBarEnd [(active)]="searching" aria-label="Search">…</button>
 * …
 * <cpui-search-bar cpuiTopBar [(searchModeEnabled)]="searching" [keyCaptureWidget]="page">
 *   <cpui-search-entry><input cpui-entry type="search" aria-label="Search orders" /></cpui-search-entry>
 * </cpui-search-bar>
 * ```
 *
 * Opening it focuses the first text field inside; closing clears that field
 * and returns focus to where it was. Escape closes it. With a
 * `keyCaptureWidget`, typing a character there opens the search and types
 * it into the field. `showCloseButton` adds a close button at the end.
 */
@Component({
  selector: 'cpui-search-bar',
  exportAs: 'cpuiSearchBar',
  imports: [CpuiButton, CpuiIcon],
  template: `
    <div class="revealer" #revealer [class.revealed]="searchModeEnabledState()" [attr.inert]="searchModeEnabledState() ? null : ''">
      <div class="revealer-child">
        <div class="box" data-cpui-toolbar>
          <div class="center"><ng-content /></div>
          @if (showCloseButton()) {
            <button cpui-button flat class="close" [attr.aria-label]="closeLabel" [attr.title]="closeLabel"
                    (click)="searchModeEnabledState.set(false)">
              <cpui-icon name="window-close-symbolic" />
            </button>
          }
        </div>
      </div>
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-search-bar',
    role: 'search',
    '[attr.aria-hidden]': 'searchModeEnabledState() ? null : "true"',
    '(keydown.escape)': 'onEscape($event)',
  },
})
export class CpuiSearchBar {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiToolbarsStyles, __CpuiToolbarViewStyles);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  protected readonly closeLabel = CLOSE;

  /** Whether the bar is shown (GtkSearchBar:search-mode-enabled). */
  readonly searchModeEnabled = input(false, { transform: booleanAttribute });
  readonly searchModeEnabledChange = output<boolean>();
  /** Current `searchModeEnabled`: follows the input; `set()` changes it from code and emits `searchModeEnabledChange`. */
  readonly searchModeEnabledState = __twoWay(this.searchModeEnabled, this.searchModeEnabledChange);
  /** Show a close button at the end (GtkSearchBar:show-close-button). */
  readonly showCloseButton = input(false, { transform: booleanAttribute });
  /** Typing a character in this element opens the search (GtkSearchBar:key-capture-widget). */
  readonly keyCaptureWidget = input<HTMLElement | null>(null);

  private readonly revealer = viewChild.required<ElementRef<HTMLElement>>('revealer');
  /** Where focus was when the search opened, to return it on close. */
  private returnFocus: HTMLElement | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);

    // Remember the focus before opening; on close, clear the field and give focus back.
    let wasOpen = false;
    effect(() => {
      const open = this.searchModeEnabledState();
      untracked(() => {
        if (open && !wasOpen) {
          const active = this.document.activeElement as HTMLElement | null;
          if (!this.returnFocus && active && !this.host.contains(active)) this.returnFocus = active;
        } else if (!open && wasOpen) {
          this.clearEntry();
          const active = this.document.activeElement;
          if (active && this.host.contains(active)) this.returnFocus?.focus();
          this.returnFocus = null;
        }
        wasOpen = open;
      });
    });

    // Focus the field once the bar is shown (gtk_search_bar_set_search_mode grabs the entry's focus).
    // Not on the first render: a bar that starts open does not take the page's focus.
    let firstRender = true;
    afterRenderEffect(() => {
      const open = this.searchModeEnabledState();
      if (firstRender) {
        firstRender = false;
        return;
      }
      if (!open) return;
      const entry = this.entry();
      const active = this.document.activeElement;
      if (entry && !(active && this.host.contains(active))) entry.focus();
    });

    // Key capture (gtk_search_bar_set_key_capture_widget).
    let captured: HTMLElement | null = null;
    const onKeydown = (event: KeyboardEvent) => this.onCapturedKey(event);
    afterRenderEffect(() => {
      const widget = this.keyCaptureWidget();
      if (widget === captured) return;
      captured?.removeEventListener('keydown', onKeydown);
      widget?.addEventListener('keydown', onKeydown);
      captured = widget;
    });
    destroyRef.onDestroy(() => captured?.removeEventListener('keydown', onKeydown));
  }

  protected onEscape(event: Event): void {
    if (!this.searchModeEnabledState()) return;
    event.preventDefault();
    this.searchModeEnabledState.set(false);
  }

  /** A printable key outside a text field opens the search; the character goes into the field. */
  private onCapturedKey(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.isComposing) return;
    if (!__isTypeToSearchKey(event)) return;
    const target = event.target as HTMLElement | null;
    if (target && (this.host.contains(target) || __isEditable(target))) return;
    const entry = this.entry();
    if (!entry) return;
    if (!this.searchModeEnabledState()) {
      const active = this.document.activeElement as HTMLElement | null;
      this.returnFocus = active && !this.host.contains(active) ? active : null;
      this.searchModeEnabledState.set(true);
      // Not inert any more before the field takes focus (Angular removes it on the next render too).
      this.revealer().nativeElement.removeAttribute('inert');
    }
    // GTK forwards the key event to the entry (gtk_event_controller_key_forward): type it there.
    event.preventDefault();
    entry.focus();
    // GtkSearchEntry::search-started (input_intercepted_cb): cpui-search-entry listens for this.
    entry.dispatchEvent(new CustomEvent('cpui-search-started', { bubbles: true }));
    const end = entry.selectionEnd ?? entry.value.length;
    entry.setRangeText(event.key, entry.selectionStart ?? end, end, 'end');
    entry.dispatchEvent(new Event('input', { bubbles: true }));
  }

  /** The first text field in the bar (gtk_search_bar_connect_entry). */
  private entry(): HTMLInputElement | HTMLTextAreaElement | null {
    return this.host.querySelector<HTMLInputElement | HTMLTextAreaElement>(
      '.center input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"], [type="reset"], [type="hidden"]), .center textarea',
    );
  }

  /** GTK empties the entry when the search mode ends; an input event tells forms and the search entry. */
  private clearEntry(): void {
    const entry = this.entry();
    if (!entry || entry.value === '') return;
    entry.value = '';
    entry.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
