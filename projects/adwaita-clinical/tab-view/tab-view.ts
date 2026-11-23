// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-tab-view.c, adw-tab-bar.c, adw-tab-box.c and adw-tab.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  OnInit,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChildren,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { Directionality } from '@angular/cdk/bidi';
import { FocusKeyManager } from '@angular/cdk/a11y';
import { AdwIcon, type IconName } from 'adwaita-clinical/icon';
import type { AdwPopoverMenu } from 'adwaita-clinical/menu';
import { AdwSpinner } from 'adwaita-clinical/spinner';
import { AdwFadingLabel } from 'adwaita-clinical/layout';
import { __uniqueId as uniqueId } from 'adwaita-clinical';

/**
 * A reorder asked for by `reorderPage()` and friends (AdwTabView::page-reordered).
 * Positions count pinned pages first, as the tab bar shows them.
 */
export interface TabPageReorder {
  /** The page that moves. */
  page: AdwTabPage;
  /** Where it is now. */
  previousPosition: number;
  /** Where it goes. */
  position: number;
  /** The names of all pages in their new order: sort your pages by it. */
  order: readonly string[];
}

// adw-tab.ui: tooltip of the close button on tabs.
const CLOSE_TAB = $localize`:@@adw.tab.close:Close Tab`;
// Keyboard hint for closable tabs (APG Tabs: Delete closes). Seeded from Terra.
const REMOVABLE_HINT = $localize`:@@adw.tab.removable-hint:item is removable via Delete or Back Space key`;

/**
 * One page of an `adw-tab-view` (AdwTabPage): a tab panel, shown while its
 * tab is selected. Hidden pages stay in the DOM and keep their state.
 */
class TabKeyOption {
  constructor(
    readonly page: AdwTabPage,
    private readonly host: HTMLElement,
    private readonly tabId: (page: AdwTabPage) => string,
  ) {}
  readonly disabled = false;
  getLabel(): string {
    return this.page.title();
  }
  focus(): void {
    this.host.querySelector<HTMLElement>(`#${this.tabId(this.page)}`)?.focus();
  }
}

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
  /** Extra text the tab overview's search matches, e.g. an MRN (AdwTabPage:keyword). */
  readonly keyword = input<string>('');
  /** @internal The page element, for the tab overview's thumbnails. */
  readonly __element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** Emitted when the user closes this tab; remove the page to close it. */
  readonly closeRequest = output<void>();

  /** Whether this is the selected page (AdwTabPage:selected). */
  readonly selected = computed(() => this.view.selectedPage() === this);
}

/**
 * Pages with tabs (AdwTabView), shown with an `adw-tab-bar`, or with an
 * `adw-tab-overview` and an `adw-tab-button` (decision 0037). No drag and drop.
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
 * neighbour is selected (the next one, else the previous). Reordering
 * (`reorderPage()`, `reorderForward()` …) emits `pageReordered` with the new
 * order; apply it to your pages (decision 0025).
 *
 * Context menu: give `menuModel` an `adw-popover-menu`; right-clicking a tab,
 * Shift+F10 or the Menu key opens it under the tab. `setupMenu` emits the page
 * first (and `menuPage` holds it) and null once the menu closed, so the items
 * can act on that page (`closeOtherPages(view.menuPage()!)` …).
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
  /** @internal The view element, for the tab overview's thumbnail size. */
  readonly __element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Name of the selected page (AdwTabView:selected-page). The first page when unset or unknown. */
  readonly selected = model<string | null>(null);
  /** A tab was closed by the user; remove the page to close it (AdwTabView::close-page). */
  readonly closePage = output<AdwTabPage>();
  /** A page is to move; apply `order` to your pages (AdwTabView::page-reordered, decision 0025). */
  readonly pageReordered = output<TabPageReorder>();
  /** The tabs' context menu (AdwTabView:menu-model). */
  readonly menuModel = input<AdwPopoverMenu | null>(null);
  /** The page a context menu opens for, then null once it closed (AdwTabView::setup-menu). */
  readonly setupMenu = output<AdwTabPage | null>();

  /** Every page, in order (AdwTabView:pages). */
  readonly pages = contentChildren(AdwTabPage);
  /** Pages as the tab bar shows them: pinned first (n-pinned-pages), order kept otherwise. */
  readonly orderedPages = computed(() => {
    const pages = this.pages();
    return [...pages.filter((p) => p.pinned()), ...pages.filter((p) => !p.pinned())];
  });
  /** How many pages are pinned: they come first (AdwTabView:n-pinned-pages). */
  readonly nPinnedPages = computed(() => this.pages().filter((p) => p.pinned()).length);
  private readonly menuPageSig = signal<AdwTabPage | null>(null);
  /** The page whose context menu is open, else null. */
  readonly menuPage = this.menuPageSig.asReadonly();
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

  /** Asks to close every page but `page`, pinned ones excepted (adw_tab_view_close_other_pages). */
  closeOtherPages(page: AdwTabPage): void {
    for (const p of [...this.orderedPages()].reverse()) if (p !== page) this.close(p);
  }

  /** Asks to close the pages before `page`, pinned ones excepted (adw_tab_view_close_pages_before). */
  closePagesBefore(page: AdwTabPage): void {
    const pages = this.orderedPages();
    for (const p of pages.slice(0, Math.max(pages.indexOf(page), 0)).reverse()) this.close(p);
  }

  /** Asks to close the pages after `page`, pinned ones excepted (adw_tab_view_close_pages_after). */
  closePagesAfter(page: AdwTabPage): void {
    const pages = this.orderedPages();
    const index = pages.indexOf(page);
    if (index < 0) return;
    for (const p of pages.slice(index + 1).reverse()) this.close(p);
  }

  /**
   * Moves `page` to `position` (adw_tab_view_reorder_page): emits `pageReordered`.
   * Pinned pages stay before the others: a pinned page moves only within the pinned
   * ones, an unpinned one only after them. False when it cannot or need not move.
   */
  reorderPage(page: AdwTabPage, position: number): boolean {
    const pages = this.orderedPages();
    const from = pages.indexOf(page);
    if (from < 0 || !Number.isInteger(position)) return false;
    const pinned = this.nPinnedPages();
    const [first, last] = page.pinned() ? [0, pinned - 1] : [pinned, pages.length - 1];
    if (position < first || position > last || position === from) return false;
    const order = pages.filter((p) => p !== page);
    order.splice(position, 0, page);
    this.pageReordered.emit({ page, previousPosition: from, position, order: order.map((p) => p.name()) });
    return true;
  }

  /** Moves `page` one place back, within its pinned / unpinned group (adw_tab_view_reorder_backward). */
  reorderBackward(page: AdwTabPage): boolean {
    return this.reorderPage(page, this.orderedPages().indexOf(page) - 1);
  }

  /** Moves `page` one place forward, within its pinned / unpinned group (adw_tab_view_reorder_forward). */
  reorderForward(page: AdwTabPage): boolean {
    return this.reorderPage(page, this.orderedPages().indexOf(page) + 1);
  }

  /** Moves `page` first, within its pinned / unpinned group (adw_tab_view_reorder_first). */
  reorderFirst(page: AdwTabPage): boolean {
    return this.reorderPage(page, page.pinned() ? 0 : this.nPinnedPages());
  }

  /** Moves `page` last, within its pinned / unpinned group (adw_tab_view_reorder_last). */
  reorderLast(page: AdwTabPage): boolean {
    return this.reorderPage(page, (page.pinned() ? this.nPinnedPages() : this.orderedPages().length) - 1);
  }

  /**
   * @internal Opens the context menu for `page` under `anchor` (adw-tab-box.c do_popup):
   * no arrow, start-aligned. False without a `menuModel`.
   */
  openMenu(page: AdwTabPage, anchor: HTMLElement, origin: 'keyboard' | 'mouse'): boolean {
    const menu = this.menuModel();
    if (!menu) return false;
    if (menu.isOpen()) return true;
    this.menuPageSig.set(page);
    this.setupMenu.emit(page);
    const subscription = menu.closed.subscribe(() => {
      subscription.unsubscribe();
      this.menuPageSig.set(null);
      this.setupMenu.emit(null);
    });
    menu.show(anchor, origin === 'keyboard' ? 'first' : 'none', 'below', { hasArrow: false, align: 'start' });
    return true;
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
 * a tab stop (GTK's can-focus false), so the keys close instead. With the
 * view's `menuModel`, a right click, Shift+F10 or the Menu key opens the tab's
 * context menu.
 */
@Component({
  selector: 'adw-tab-bar',
  exportAs: 'adwTabBar',
  imports: [AdwIcon, AdwSpinner, AdwFadingLabel],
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
               [attr.title]="page.tooltip() || (page.pinned() ? page.title() : null) || null"
               [attr.tabindex]="tabStop() === page ? 0 : -1"
               (contextmenu)="onContextMenu($event, page)"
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
              <adw-fading-label class="tab-title" [label]="page.title()" />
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
export class AdwTabBar implements OnInit {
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
  private keyOptions: TabKeyOption[] = [];
  private keyManager: FocusKeyManager<TabKeyOption> | null = null;

  ngOnInit(): void {
    this.refreshKeyManager();
  }

  private refreshKeyManager(): void {
    this.keyOptions = this.pages().map(
      (page) => new TabKeyOption(page, this.host, (item) => this.tabId(item)),
    );
    this.keyManager = new FocusKeyManager<TabKeyOption>(this.keyOptions)
      .withHorizontalOrientation(this.dir?.value === 'rtl' ? 'rtl' : 'ltr')
      .withWrap()
      .withHomeAndEnd()
      .withTypeAhead()
      .skipPredicate((option) => option.disabled);
  }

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
    const pages = this.pages();
    const current = pages.findIndex((p) => this.tabId(p) === (event.target as HTMLElement).id);
    if (current < 0) return;
    const page = pages[current]!;
    // adw-tab-box.c: Shift+F10 and Menu open the context menu ("menu.popup").
    const menuKey =
      (event.key === 'F10' && event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey) ||
      (event.key === 'ContextMenu' && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey);
    if (menuKey) {
      if (this.view().openMenu(page, event.target as HTMLElement, 'keyboard')) event.preventDefault();
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.view().select(page);
      return;
    }
    if (event.key === 'Delete' || event.key === 'Backspace') {
      if (page.pinned()) return;
      event.preventDefault();
      this.closeAndRefocus(page, current);
      return;
    }
    this.refreshKeyManager();
    const option = this.keyOptions.find((key) => key.page === page);
    if (!option || !this.keyManager) return;
    this.keyManager
      .withHorizontalOrientation(this.dir?.value === 'rtl' ? 'rtl' : 'ltr')
      .setActiveItem(option);
    this.keyManager.onKeydown(event);
    const target = this.keyManager.activeItem?.page;
    if (target) this.focusTab(target);
  }

  /** Middle click closes (adw-tab.c). */
  protected onAuxclick(event: MouseEvent, page: AdwTabPage): void {
    if (event.button !== 1) return;
    event.preventDefault();
    this.view().close(page);
  }

  /** A right click (or the keyboard's context menu event) opens the view's context menu. */
  protected onContextMenu(event: MouseEvent, page: AdwTabPage): void {
    if (this.view().openMenu(page, event.currentTarget as HTMLElement, 'mouse')) event.preventDefault();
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
