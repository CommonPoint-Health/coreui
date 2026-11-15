// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-tab-view.c, adw-tab-bar.c, adw-tab-box.c and adw-tab.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChildren,
  effect,
  inject,
  input,
  model,
  output,
  untracked,
} from '@angular/core';
import { Directionality } from '@angular/cdk/bidi';
import { AdwIcon, type IconName } from 'adwaita-clinical/icon';
import { ɵuniqueId as uniqueId } from 'adwaita-clinical/list';
import { AdwSpinner } from 'adwaita-clinical/spinner';

// adw-tab.ui: tooltip of the close button on tabs.
const CLOSE_TAB = $localize`:@@adw.tab.close:Close Tab`;
// Keyboard hint for closable tabs (APG Tabs: Delete closes). Seeded from Terra.
const REMOVABLE_HINT = $localize`:@@adw.tab.removable-hint:item is removable via Delete or Back Space key`;

/**
 * One page of an `adw-tab-view` (AdwTabPage): a tab panel, shown while its
 * tab is selected. Hidden pages stay in the DOM and keep their state.
 */
@Component({
  selector: 'adw-tab-page',
  exportAs: 'adwTabPage',
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-tab-page',
    role: 'tabpanel',
    '[id]': 'id',
    '[attr.aria-label]': 'title() || null',
    '[hidden]': '!selected()',
  },
})
export class AdwTabPage {
  private readonly view = inject(AdwTabView);
  /** @internal */
  readonly id = uniqueId('adw-tab-page');

  /** Identifies the page: the view's `selected` takes it. Unique within the view. */
  // Not input.required: a switcher or bar placed before the view reads it before inputs are set.
  readonly name = input<string>('');
  /** The tab's title (AdwTabPage:title). */
  readonly title = input<string>('');
  /** The tab's tooltip (AdwTabPage:tooltip); the title when unset. */
  readonly tooltip = input<string>('');
  /** The tab's icon (AdwTabPage:icon). */
  readonly iconName = input<IconName | null>(null);
  /** A spinner in place of the icon (AdwTabPage:loading). */
  readonly loading = input(false, { transform: booleanAttribute });
  /** An accent line under the tab (AdwTabPage:needs-attention). */
  readonly needsAttention = input(false, { transform: booleanAttribute });
  /** Pinned tabs come first, show only their icon and cannot be closed (AdwTabPage:pinned). */
  readonly pinned = input(false, { transform: booleanAttribute });

  /** Emitted when the user closes this tab; remove the page to close it. */
  readonly closeRequest = output<void>();

  /** Whether this is the selected page (AdwTabPage:selected). */
  readonly selected = computed(() => this.view.selectedPage() === this);
}

/**
 * Pages with tabs (AdwTabView), shown with an `adw-tab-bar`. Basic: no tab
 * overview, thumbnails, tab grid or drag and drop.
 *
 * ```html
 * <adw-tab-bar [view]="view" label="Open charts" />
 * <adw-tab-view #view [(selected)]="current" (closePage)="close($event.name())">
 *   @for (chart of charts(); track chart.id) {
 *     <adw-tab-page [name]="chart.id" [title]="chart.patient" iconName="person-symbolic">…</adw-tab-page>
 *   }
 * </adw-tab-view>
 * ```
 *
 * The app owns the pages: closing a tab emits `closePage` (and the page's
 * `closeRequest`); remove the page to close it, or keep it to refuse (GTK's
 * close-page / close_page_finish). When the selected page goes away, its
 * neighbour is selected (the next one, else the previous).
 *
 * Shortcuts inside the view and its bar (adw-tab-view.c; the browser may keep
 * some for itself): Ctrl+Page Up / Page Down and Ctrl+Tab / Ctrl+Shift+Tab
 * select the previous / next tab, Ctrl+Home / End the first / last, Alt+1…9
 * the n-th (Alt+0 the last).
 */
@Component({
  selector: 'adw-tab-view',
  exportAs: 'adwTabView',
  template: '<ng-content />',
  styleUrl: './tab-view.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-tab-view',
    '(keydown)': 'onShortcut($event)',
  },
})
export class AdwTabView {
  /** Name of the selected page (AdwTabView:selected-page). The first page when unset or unknown. */
  readonly selected = model<string | null>(null);
  /** A tab was closed by the user; remove the page to close it (AdwTabView::close-page). */
  readonly closePage = output<AdwTabPage>();

  /** Every page, in order (AdwTabView:pages). */
  readonly pages = contentChildren(AdwTabPage);
  /** Pages as the tab bar shows them: pinned first (n-pinned-pages), order kept otherwise. */
  readonly orderedPages = computed(() => {
    const pages = this.pages();
    return [...pages.filter((p) => p.pinned()), ...pages.filter((p) => !p.pinned())];
  });
  /** The selected page (AdwTabView:selected-page). */
  readonly selectedPage = computed<AdwTabPage | null>(() => {
    const pages = this.pages();
    const name = this.selected();
    return pages.find((p) => p.name() === name) ?? pages[0] ?? null;
  });

  private lastIndex = 0;
  private lastPages: readonly AdwTabPage[] = [];

  constructor() {
    // The selected page went away: select its neighbour (adw-tab-view.c detach_page → select next, else previous).
    effect(() => {
      const pages = this.orderedPages();
      const name = this.selected();
      untracked(() => {
        const current = pages.find((p) => p.name() === name);
        if (current) {
          this.lastIndex = pages.indexOf(current);
        } else if (name !== null && this.lastPages.some((p) => p.name() === name) && pages.length > 0) {
          this.selected.set(pages[Math.min(this.lastIndex, pages.length - 1)]!.name());
        }
        this.lastPages = pages;
      });
    });
  }

  /** Selects `page` (AdwTabView:selected-page). */
  select(page: AdwTabPage): void {
    this.selected.set(page.name());
  }

  /** Asks to close `page` (adw_tab_view_close_page): pinned pages cannot be closed. */
  close(page: AdwTabPage): void {
    if (page.pinned()) return;
    page.closeRequest.emit();
    this.closePage.emit(page);
  }

  /** Selects the tab `step` places away, without wrapping (adw_tab_view_select_previous / _next_page). */
  selectRelative(step: number): boolean {
    const pages = this.orderedPages();
    const current = this.selectedPage();
    const index = current ? pages.indexOf(current) : -1;
    const next = pages[index + step];
    if (!next) return false;
    this.select(next);
    return true;
  }

  /** @internal Keyboard shortcuts (adw-tab-view.c init_shortcuts), from the view and its bar. */
  onShortcut(event: KeyboardEvent): void {
    const pages = this.orderedPages();
    if (pages.length === 0 || event.metaKey) return;
    let handled = false;
    if (event.ctrlKey && !event.altKey && !event.shiftKey) {
      if (event.key === 'PageUp') handled = this.selectRelative(-1);
      else if (event.key === 'PageDown') handled = this.selectRelative(1);
      else if (event.key === 'Tab') handled = this.selectRelative(1);
      else if (event.key === 'Home') (this.select(pages[0]!), (handled = true));
      else if (event.key === 'End') (this.select(pages.at(-1)!), (handled = true));
    } else if (event.ctrlKey && event.shiftKey && !event.altKey && event.key === 'Tab') {
      handled = this.selectRelative(-1);
    } else if (event.altKey && !event.ctrlKey && !event.shiftKey && /^Digit[0-9]$/.test(event.code)) {
      const n = Number(event.code.slice(5));
      const page = n === 0 ? pages.at(-1) : pages[n - 1];
      if (page) (this.select(page), (handled = true));
    }
    if (handled) event.preventDefault();
  }
}

/** Content before the tabs (AdwTabBar:start-action-widget), e.g. a new-tab button. */
@Directive({ selector: '[adwTabBarStart]', host: { class: 'adw-tab-bar-start' } })
export class AdwTabBarStart {}

/** Content after the tabs (AdwTabBar:end-action-widget). */
@Directive({ selector: '[adwTabBarEnd]', host: { class: 'adw-tab-bar-end' } })
export class AdwTabBarEnd {}

/**
 * The tabs of an `adw-tab-view` (AdwTabBar), as a tablist (APG Tabs, manual
 * activation): one tab stop; Left / Right (mirrored in RTL), Home / End move
 * focus, Enter / Space select, Delete / Backspace close. A middle click also
 * closes. The close button shows on the selected and hovered tabs; it is not
 * a tab stop (GTK's can-focus false), so the keys close instead.
 */
@Component({
  selector: 'adw-tab-bar',
  exportAs: 'adwTabBar',
  imports: [AdwIcon, AdwSpinner],
  template: `
    <div class="box">
      <div class="start-action"><ng-content select="[adwTabBarStart]" /></div>
      <div class="tabbox" role="tablist" [attr.aria-label]="label() || null"
           [class.single-tab]="pages().length === 1" [class.expand]="expandTabs()"
           (keydown)="onKeydown($event)">
        @for (page of pages(); track page) {
          <div class="tab" role="tab" [id]="tabId(page)"
               [class.pinned]="page.pinned()" [class.needs-attention]="page.needsAttention()"
               [attr.aria-selected]="page.selected() ? 'true' : 'false'"
               [attr.aria-controls]="page.id"
               [attr.aria-label]="page.pinned() ? page.title() : null"
               [attr.aria-describedby]="page.pinned() ? null : hintId"
               [attr.title]="page.pinned() ? page.tooltip() || page.title() || null : null"
               [attr.tabindex]="tabStop() === page ? 0 : -1"
               (click)="view().select(page)"
               (auxclick)="onAuxclick($event, page)"
               (mousedown)="onMousedown($event)">
            @if (page.loading()) {
              <adw-spinner class="tab-icon" />
            } @else if (page.iconName(); as icon) {
              <adw-icon class="tab-icon" [name]="icon" />
            } @else if (page.pinned()) {
              <adw-icon class="tab-icon" name="adw-tab-icon-missing-symbolic" />
            }
            @if (!page.pinned()) {
              <span class="tab-title" [attr.title]="page.tooltip() || page.title() || null">{{ page.title() }}</span>
              <span class="tab-close-button" aria-hidden="true" [attr.title]="closeLabel"
                    (click)="$event.stopPropagation(); view().close(page)">
                <adw-icon name="window-close-symbolic" />
              </span>
            }
            @if (page.needsAttention()) {
              <span class="indicator" aria-hidden="true"></span>
            }
          </div>
        }
      </div>
      <div class="end-action"><ng-content select="[adwTabBarEnd]" /></div>
    </div>
    <span hidden [id]="hintId">{{ hint }}</span>
  `,
  styleUrl: './tab-view.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-tab-bar',
    '[class.inline]': 'inline()',
    '[class.inverted]': 'inverted()',
    '[hidden]': '!tabsRevealed()',
    '(keydown)': 'view().onShortcut($event)',
  },
})
export class AdwTabBar {
  private readonly dir = inject(Directionality, { optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly baseId = uniqueId('adw-tab-bar');
  protected readonly hintId = `${this.baseId}-hint`;
  protected readonly closeLabel = CLOSE_TAB;
  protected readonly hint = REMOVABLE_HINT;

  /** The tab view (AdwTabBar:view). */
  readonly view = input.required<AdwTabView>();
  /** Accessible name of the tab list. */
  readonly label = input<string>('');
  /** Hide the bar while it has one unpinned tab or none (AdwTabBar:autohide). */
  readonly autohide = input(false, { transform: booleanAttribute });
  /** Tabs share the bar's width; otherwise at most 220px each (AdwTabBar:expand-tabs). */
  readonly expandTabs = input(true, { transform: booleanAttribute });
  /** Close buttons at the start of the tabs (AdwTabBar:inverted). */
  readonly inverted = input(false, { transform: booleanAttribute });
  /** No background or border, for use inside other content (`.inline`). */
  readonly inline = input(false, { transform: booleanAttribute });

  protected readonly pages = computed(() => this.view().orderedPages());

  /** Whether the tabs are shown (AdwTabBar:tabs-revealed). */
  readonly tabsRevealed = computed(() => {
    if (!this.autohide()) return true;
    const pages = this.pages();
    return pages.some((p) => p.pinned()) || pages.length > 1;
  });

  /** The tab in the tab order: the selected one. */
  protected readonly tabStop = computed(() => this.view().selectedPage());

  protected tabId(page: AdwTabPage): string {
    return `${this.baseId}-${page.id}`;
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const pages = this.pages();
    const current = pages.findIndex((p) => this.tabId(p) === (event.target as HTMLElement).id);
    if (current < 0) return;
    const page = pages[current]!;
    const rtl = this.dir?.value === 'rtl';
    let next: number | null = null;
    switch (event.key) {
      case 'ArrowRight':
        next = current + (rtl ? -1 : 1);
        break;
      case 'ArrowLeft':
        next = current + (rtl ? 1 : -1);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = pages.length - 1;
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.view().select(page);
        return;
      case 'Delete':
      case 'Backspace':
        if (page.pinned()) return;
        event.preventDefault();
        this.closeAndRefocus(page, current);
        return;
      default:
        return;
    }
    event.preventDefault();
    const target = pages[(next + pages.length) % pages.length]!;
    this.focusTab(target);
  }

  /** Middle click closes (adw-tab.c). */
  protected onAuxclick(event: MouseEvent, page: AdwTabPage): void {
    if (event.button !== 1) return;
    event.preventDefault();
    this.view().close(page);
  }

  /** No autoscroll cursor on middle press. */
  protected onMousedown(event: MouseEvent): void {
    if (event.button === 1) event.preventDefault();
  }

  private focusTab(page: AdwTabPage): void {
    this.host.querySelector<HTMLElement>(`#${this.tabId(page)}`)?.focus();
  }

  private closeAndRefocus(page: AdwTabPage, index: number): void {
    const wasSelected = page.selected();
    this.view().close(page);
    // Once the app has removed the page (after change detection), keep focus in the tab list.
    setTimeout(() => {
      const pages = this.pages();
      if (pages.includes(page)) return;
      const target = wasSelected ? this.view().selectedPage() : pages[Math.min(index, pages.length - 1)];
      if (target) this.focusTab(target);
    });
  }
}
