// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-tab-view.c, adw-tab-bar.c, adw-tab-box.c and adw-tab.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injectable,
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
  viewChild,
  afterNextRender,
} from '@angular/core';
import { Directionality } from '@angular/cdk/bidi';
import { FocusKeyManager } from '@angular/cdk/a11y';
import { CdkDrag, CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { CpuiIcon, type IconName } from 'commonpoint-health-coreui/icon';
import type { CpuiPopoverMenu } from 'commonpoint-health-coreui/menu';
import { CpuiSpinner } from 'commonpoint-health-coreui/spinner';
import { CpuiFadingLabel } from 'commonpoint-health-coreui/layout';
import { CpuiDropTarget, DROP_ACTIVATE_DELAY, __uniqueId as uniqueId, type CpuiDropEvent, __loadStyles } from 'commonpoint-health-coreui';
import { __CpuiTabViewStyles } from './tab-view-styles';
import { hasModifierKey } from '@angular/cdk/keycodes';

/**
 * A reorder asked for by `reorderPage()` and friends (CpuiTabView::page-reordered).
 * Positions count pinned pages first, as the tab bar shows them.
 */
export interface TabPageReorder {
  /** The page that moves. */
  page: CpuiTabPage;
  /** Where it is now. */
  previousPosition: number;
  /** Where it goes. */
  position: number;
  /** The names of all pages in their new order: sort your pages by it. */
  order: readonly string[];
}

/**
 * A page dragged from another tab view onto this one (CpuiTabView::page-attached
 * after ::page-detached on the source). Remove `page`'s item from `from`'s list and
 * insert it into `to`'s at `position` (pinned pages first, as the tab bar counts).
 */
export interface TabPageTransfer {
  /** The page that moves (still a child of `from`). */
  page: CpuiTabPage;
  /** The view the page leaves. */
  from: CpuiTabView;
  /** The view the page joins: the one emitting this. */
  to: CpuiTabView;
  /** Where it goes in `to`. */
  position: number;
}

/** Content dropped on a tab (CpuiTabBar::extra-drag-drop). */
export interface TabExtraDrop {
  /** The tab's page. */
  page: CpuiTabPage;
  /** The dropped content. */
  dataTransfer: DataTransfer;
  /** The offered types the bar accepts. */
  types: readonly string[];
}

/**
 * Every tab bar's drop list on the page, so tabs can move between them
 * (adw-tab-box.c accepts CPUI_TYPE_TAB_PAGE from any tab box).
 * @internal
 */
@Injectable({ providedIn: 'root' })
export class __TabDragRegistry {
  private readonly lists = signal<readonly CdkDropList<CpuiTabView>[]>([]);
  readonly all = this.lists.asReadonly();
  add(list: CdkDropList<CpuiTabView>): void {
    this.lists.update((lists) => [...lists, list]);
  }
  remove(list: CdkDropList<CpuiTabView>): void {
    this.lists.update((lists) => lists.filter((l) => l !== list));
  }
}

// adw-tab.ui: tooltip of the close button on tabs.
const CLOSE_TAB = $localize`:@@cpui.tab.close:Close Tab`;
// Keyboard hint for closable tabs (APG Tabs: Delete closes). Seeded from Terra.
const REMOVABLE_HINT = $localize`:@@cpui.tab.removable-hint:item is removable via Delete or Back Space key`;

/**
 * One page of an `cpui-tab-view` (CpuiTabPage): a tab panel, shown while its
 * tab is selected. Hidden pages stay in the DOM and keep their state.
 */
class TabKeyOption {
  constructor(
    readonly page: CpuiTabPage,
    private readonly host: HTMLElement,
    private readonly tabId: (page: CpuiTabPage) => string,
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
  selector: 'cpui-tab-page',
  exportAs: 'cpuiTabPage',
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-tab-page',
    role: 'tabpanel',
    '[id]': 'id',
    '[attr.aria-label]': 'title() || null',
    '[hidden]': '!selected()',
  },
})
export class CpuiTabPage {
  private readonly view = inject(CpuiTabView);
  /** @internal */
  readonly id = uniqueId('cpui-tab-page');

  /** Identifies the page: the view's `selected` takes it. Unique within the view. */
  // Not input.required: a switcher or bar placed before the view reads it before inputs are set.
  readonly name = input<string>('');
  /** The tab's title (CpuiTabPage:title). */
  readonly title = input<string>('');
  /** The tab's tooltip (CpuiTabPage:tooltip); the title when unset. */
  readonly tooltip = input<string>('');
  /** The tab's icon (CpuiTabPage:icon). */
  readonly iconName = input<IconName | null>(null);
  /** A spinner in place of the icon (CpuiTabPage:loading). */
  readonly loading = input(false, { transform: booleanAttribute });
  /** An accent line under the tab (CpuiTabPage:needs-attention). */
  readonly needsAttention = input(false, { transform: booleanAttribute });
  /** Pinned tabs come first, show only their icon and cannot be closed (CpuiTabPage:pinned). */
  readonly pinned = input(false, { transform: booleanAttribute });
  /** Extra text the tab overview's search matches, e.g. an MRN (CpuiTabPage:keyword). */
  readonly keyword = input<string>('');
  /**
   * An icon at the tab's start, e.g. a muted speaker (CpuiTabPage:indicator-icon). A pinned tab shows it
   * in place of its icon.
   */
  readonly indicatorIcon = input<IconName | null>(null);
  /** What the indicator means; also the tab's accessible description (CpuiTabPage:indicator-tooltip). */
  readonly indicatorTooltip = input<string>('');
  /**
   * Clicking the indicator emits the view's `indicatorActivated` (CpuiTabPage:indicator-activatable).
   * As in GTK it is not a tab stop: offer the same action elsewhere too, e.g. in the tab's context menu.
   */
  readonly indicatorActivatable = input(false, { transform: booleanAttribute });
  /** @internal The page element, for the tab overview's thumbnails. */
  readonly __element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** Emitted when the user closes this tab; remove the page to close it. */
  readonly closeRequest = output<void>();

  /** Whether this is the selected page (CpuiTabPage:selected). */
  readonly selected = computed(() => this.view.selectedPage() === this);
}

/**
 * Pages with tabs (CpuiTabView), shown with an `cpui-tab-bar`, or with an
 * `cpui-tab-overview` and an `cpui-tab-button` (decision 0037). No drag and drop.
 *
 * ```html
 * <cpui-tab-bar [view]="view" aria-label="Open charts" />
 * <cpui-tab-view #view [(selected)]="current" (closePage)="close($event.name())">
 *   @for (chart of charts(); track chart.id) {
 *     <cpui-tab-page [name]="chart.id" [title]="chart.patient" iconName="person-symbolic">…</cpui-tab-page>
 *   }
 * </cpui-tab-view>
 * ```
 *
 * The app owns the pages: closing a tab emits `closePage` (and the page's
 * `closeRequest`); remove the page to close it, or keep it to refuse (GTK's
 * close-page / close_page_finish). When the selected page goes away, its
 * neighbour is selected (the next one, else the previous). Reordering
 * (`reorderPage()`, `reorderForward()` …) emits `pageReordered` with the new
 * order; apply it to your pages (decision 0025).
 *
 * Context menu: give `menu` an `cpui-popover-menu`; right-clicking a tab,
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
  selector: 'cpui-tab-view',
  exportAs: 'cpuiTabView',
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-tab-view',
    '(keydown)': 'onShortcut($event)',
  },
})
export class CpuiTabView {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiTabViewStyles);
  /** @internal The view element, for the tab overview's thumbnail size. */
  readonly __element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Name of the selected page (CpuiTabView:selected-page). The first page when unset or unknown. */
  readonly selected = model<string | null>(null);
  /** A tab was closed by the user; remove the page to close it (CpuiTabView::close-page). */
  readonly closePage = output<CpuiTabPage>();
  /** A page is to move; apply `order` to your pages (CpuiTabView::page-reordered, decision 0025). */
  readonly pageReordered = output<TabPageReorder>();
  /** A page was dragged onto this view from another (decision 0040); move it in your lists. */
  readonly pageTransferred = output<TabPageTransfer>();
  /** The tabs' context menu (CpuiTabView:menu-model). */
  readonly menu = input<CpuiPopoverMenu | null>(null);
  /** The page a context menu opens for, then null once it closed (CpuiTabView::setup-menu). */
  readonly setupMenu = output<CpuiTabPage | null>();
  /** A page's activatable indicator was clicked (CpuiTabView::indicator-activated). */
  readonly indicatorActivated = output<CpuiTabPage>();

  /** Every page, in order (CpuiTabView:pages). */
  readonly pages = contentChildren(CpuiTabPage);
  /** Pages as the tab bar shows them: pinned first (n-pinned-pages), order kept otherwise. */
  readonly orderedPages = computed(() => {
    const pages = this.pages();
    return [...pages.filter((p) => p.pinned()), ...pages.filter((p) => !p.pinned())];
  });
  /** How many pages are pinned: they come first (CpuiTabView:n-pinned-pages). */
  readonly nPinnedPages = computed(() => this.pages().filter((p) => p.pinned()).length);
  private readonly menuPageSig = signal<CpuiTabPage | null>(null);
  /** The page whose context menu is open, else null. */
  readonly menuPage = this.menuPageSig.asReadonly();
  /** The selected page (CpuiTabView:selected-page). */
  readonly selectedPage = computed<CpuiTabPage | null>(() => {
    const pages = this.pages();
    const name = this.selected();
    return pages.find((p) => p.name() === name) ?? pages[0] ?? null;
  });

  private lastIndex = 0;
  private lastPages: readonly CpuiTabPage[] = [];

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

  /** Selects `page` (CpuiTabView:selected-page). */
  select(page: CpuiTabPage): void {
    this.selected.set(page.name());
  }

  /** Asks to close `page` (adw_tab_view_close_page): pinned pages cannot be closed. */
  close(page: CpuiTabPage): void {
    if (page.pinned()) return;
    page.closeRequest.emit();
    this.closePage.emit(page);
  }

  /** Asks to close every page but `page`, pinned ones excepted (adw_tab_view_close_other_pages). */
  closeOtherPages(page: CpuiTabPage): void {
    for (const p of [...this.orderedPages()].reverse()) if (p !== page) this.close(p);
  }

  /** Asks to close the pages before `page`, pinned ones excepted (adw_tab_view_close_pages_before). */
  closePagesBefore(page: CpuiTabPage): void {
    const pages = this.orderedPages();
    for (const p of pages.slice(0, Math.max(pages.indexOf(page), 0)).reverse()) this.close(p);
  }

  /** Asks to close the pages after `page`, pinned ones excepted (adw_tab_view_close_pages_after). */
  closePagesAfter(page: CpuiTabPage): void {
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
  reorderPage(page: CpuiTabPage, position: number): boolean {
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
  reorderBackward(page: CpuiTabPage): boolean {
    return this.reorderPage(page, this.orderedPages().indexOf(page) - 1);
  }

  /** Moves `page` one place forward, within its pinned / unpinned group (adw_tab_view_reorder_forward). */
  reorderForward(page: CpuiTabPage): boolean {
    return this.reorderPage(page, this.orderedPages().indexOf(page) + 1);
  }

  /** Moves `page` first, within its pinned / unpinned group (adw_tab_view_reorder_first). */
  reorderFirst(page: CpuiTabPage): boolean {
    return this.reorderPage(page, page.pinned() ? 0 : this.nPinnedPages());
  }

  /** Moves `page` last, within its pinned / unpinned group (adw_tab_view_reorder_last). */
  reorderLast(page: CpuiTabPage): boolean {
    return this.reorderPage(page, (page.pinned() ? this.nPinnedPages() : this.orderedPages().length) - 1);
  }

  /**
   * Moves `page` from `from` into this view at `position` (adw_tab_view_transfer_page):
   * emits `pageTransferred` on this view and selects the page here. Pinned pages stay before the others, so the
   * position is at least the number of pinned pages here. False for a pinned page,
   * the source's last page, or a page of this view.
   */
  transferPage(page: CpuiTabPage, from: CpuiTabView, position: number): boolean {
    if (from === this || page.pinned() || from.pages().length < 2 || !from.pages().includes(page)) return false;
    const clamped = Math.min(Math.max(position, this.nPinnedPages()), this.orderedPages().length);
    this.pageTransferred.emit({ page, from, to: this, position: clamped });
    // adw-tab-box.c do_drag_drop: the dropped page is selected in its new view.
    this.selected.set(page.name());
    return true;
  }

  /**
   * @internal Opens the context menu for `page` under `anchor` (adw-tab-box.c do_popup):
   * no arrow, start-aligned. False without a `menu`.
   */
  openMenu(page: CpuiTabPage, anchor: HTMLElement, origin: 'keyboard' | 'mouse'): boolean {
    const menu = this.menu();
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
      else if (event.key === 'Home' || event.key === 'End') {
        this.select(event.key === 'Home' ? pages[0]! : pages.at(-1)!);
        handled = true;
      }
    } else if (event.ctrlKey && event.shiftKey && !event.altKey && event.key === 'Tab') {
      handled = this.selectRelative(-1);
    } else if (event.ctrlKey && event.shiftKey && !event.altKey && this.selectedPage()) {
      // adw-tab-view.c add_reorder_shortcut: move the selected page (decision 0040).
      const page = this.selectedPage()!;
      const reorder: Record<string, (p: CpuiTabPage) => boolean> = {
        PageUp: (p) => this.reorderBackward(p),
        PageDown: (p) => this.reorderForward(p),
        Home: (p) => this.reorderFirst(p),
        End: (p) => this.reorderLast(p),
      };
      const action = reorder[event.key];
      if (action) {
        action(page);
        handled = true;
      }
    } else if (event.altKey && !event.ctrlKey && !event.shiftKey && /^Digit[0-9]$/.test(event.code)) {
      const n = Number(event.code.slice(5));
      const page = n === 0 ? pages.at(-1) : pages[n - 1];
      if (page) {
        this.select(page);
        handled = true;
      }
    }
    if (handled) event.preventDefault();
  }
}

/** Content before the tabs (CpuiTabBar:start-action-widget), e.g. a new-tab button. */
@Directive({ selector: '[cpuiTabBarStart]', host: { class: 'cpui-tab-bar-start' } })
export class CpuiTabBarStart {}

/** Content after the tabs (CpuiTabBar:end-action-widget). */
@Directive({ selector: '[cpuiTabBarEnd]', host: { class: 'cpui-tab-bar-end' } })
export class CpuiTabBarEnd {}

/**
 * The tabs of an `cpui-tab-view` (CpuiTabBar), as a tablist (APG Tabs, manual
 * activation): one tab stop; Left / Right (mirrored in RTL), Home / End move
 * focus, Enter / Space select, Delete / Backspace close. A middle click also
 * closes. The close button shows on the selected and hovered tabs; it is not
 * a tab stop (GTK's can-focus false), so the keys close instead. With the
 * view's `menu`, a right click, Shift+F10 or the Menu key opens the tab's
 * context menu.
 */
@Component({
  selector: 'cpui-tab-bar',
  exportAs: 'cpuiTabBar',
  imports: [CpuiIcon, CpuiSpinner, CpuiFadingLabel, CdkDropList, CdkDrag, CpuiDropTarget],
  template: `
    <div class="box">
      <div class="start-action"><ng-content select="[cpuiTabBarStart]" /></div>
      <div class="tabbox" role="tablist" [attr.aria-label]="ariaLabel() || null"
           [class.single-tab]="pages().length === 1" [class.expand]="expandTabs()"
           cdkDropList cdkDropListOrientation="horizontal" [cdkDropListData]="view()"
           [cdkDropListConnectedTo]="otherLists()" [cdkDropListEnterPredicate]="canEnter"
           [cdkDropListSortPredicate]="canSort" (cdkDropListDropped)="onDrop($event)">
        @for (page of pages(); track page) {
          <div class="tab" role="tab" [id]="tabId(page)"
               cdkDrag [cdkDragData]="page" cdkDragPreviewContainer="parent" [cdkDragStartDelay]="dragDelay"
               [cdkDragLockAxis]="otherLists().length ? null : 'x'"
               [cdkDragBoundary]="otherLists().length ? '' : '.tabbox'"
               (cdkDragStarted)="view().select(page)"
               [cpuiDropTarget]="extraDropTypes()" [activateDelay]="dropActivateDelay"
               (hoverActivate)="view().select(page)" (dropped)="onExtraDrop(page, $event)"
               [class.pinned]="page.pinned()" [class.needs-attention]="page.needsAttention()"
               [attr.aria-selected]="page.selected() ? 'true' : 'false'"
               [attr.aria-controls]="page.id"
               [attr.aria-label]="page.pinned() ? page.title() : null"
               [attr.aria-describedby]="describedBy(page)"
               [attr.title]="page.tooltip() || (page.pinned() ? page.title() : null) || null"
               [attr.tabindex]="tabStop() === page ? 0 : -1"
               (contextmenu)="onContextMenu($event, page)"
               (keydown)="onKeydown($event)"
               (click)="view().select(page)"
               (auxclick)="onAuxclick($event, page)"
               (mousedown)="onMousedown($event)">
            @if (page.indicatorIcon(); as indicator) {
              <!-- adw-tab.ui indicator_btn: not focusable; clickable only when activatable (update_indicator). -->
              <span class="tab-indicator" aria-hidden="true" [attr.title]="page.indicatorTooltip() || null"
                    [class.activatable]="page.indicatorActivatable() && (page.selected() || !page.pinned())"
                    (click)="onIndicatorClick($event, page)">
                <cpui-icon [name]="indicator" />
              </span>
              @if (page.indicatorTooltip()) {
                <span hidden [id]="tabId(page) + '-indicator'">{{ page.indicatorTooltip() }}</span>
              }
            }
            @if (page.pinned() && page.indicatorIcon()) {
              <!-- adw-tab.c update_icons: a pinned tab shows the indicator instead of its icon. -->
            } @else if (page.loading()) {
              <cpui-spinner class="tab-icon" />
            } @else if (page.iconName(); as icon) {
              <cpui-icon class="tab-icon" [name]="icon" />
            } @else if (page.pinned()) {
              <cpui-icon class="tab-icon" name="cpui-tab-icon-missing-symbolic" />
            }
            @if (!page.pinned()) {
              <cpui-fading-label class="tab-title" [label]="page.title()" />
              <span class="tab-close-button" aria-hidden="true" [attr.title]="closeLabel"
                    (click)="$event.stopPropagation(); view().close(page)">
                <cpui-icon name="window-close-symbolic" />
              </span>
            }
            @if (page.needsAttention()) {
              <span class="indicator" aria-hidden="true"></span>
            }
          </div>
        }
      </div>
      <div class="end-action"><ng-content select="[cpuiTabBarEnd]" /></div>
    </div>
    <span hidden [id]="hintId">{{ hint }}</span>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-tab-bar',
    '[class.inline]': 'inline()',
    '[class.inverted]': 'inverted()',
    '[hidden]': '!tabsRevealed()',
    '(keydown)': 'view().onShortcut($event)',
  },
})
export class CpuiTabBar implements OnInit {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiTabViewStyles);
  private readonly dir = inject(Directionality);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly baseId = uniqueId('cpui-tab-bar');
  protected readonly hintId = `${this.baseId}-hint`;
  protected readonly closeLabel = CLOSE_TAB;
  protected readonly hint = REMOVABLE_HINT;

  /** The tab view (CpuiTabBar:view). */
  readonly view = input.required<CpuiTabView>();
  /** Accessible name of the tab list. */
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  /** Hide the bar while it has one unpinned tab or none (CpuiTabBar:autohide). */
  readonly autohide = input(false, { transform: booleanAttribute });
  /** Tabs share the bar's width; otherwise at most 220px each (CpuiTabBar:expand-tabs). */
  readonly expandTabs = input(true, { transform: booleanAttribute });
  /** Close buttons at the start of the tabs (CpuiTabBar:inverted). */
  readonly inverted = input(false, { transform: booleanAttribute });
  /** No background or border, for use inside other content (`.inline`). */
  readonly inline = input(false, { transform: booleanAttribute });
  /** Content types tabs accept from drags (CpuiTabBar:extra-drag-dest-targets); hovering selects the tab. */
  readonly extraDropTypes = input<readonly string[]>([]);
  /** Content was dropped on a tab (CpuiTabBar::extra-drag-drop). */
  readonly extraDrop = output<TabExtraDrop>();

  /** Touch drags start on a long press, so a swipe still scrolls the tabs (GTK drags tabs only after the threshold). */
  protected readonly dragDelay = { touch: 300, mouse: 0 };
  /** adw-tab-box.c DROP_SWITCH_TIMEOUT. */
  protected readonly dropActivateDelay = DROP_ACTIVATE_DELAY;
  private readonly registry = inject(__TabDragRegistry);
  private readonly dropList = viewChild.required(CdkDropList<CpuiTabView>);
  /** The other tab bars' drop lists, so tabs can move between bars. */
  protected readonly otherLists = computed(() => {
    const own = this.dropList();
    return this.registry.all().filter((list) => list !== own);
  });

  protected readonly pages = computed(() => this.view().orderedPages());
  private keyOptions: TabKeyOption[] = [];
  private keyManager: FocusKeyManager<TabKeyOption> | null = null;

  constructor() {
    afterNextRender(() => {
      const list = this.dropList();
      this.registry.add(list);
      this.destroyRef.onDestroy(() => this.registry.remove(list));
    });
  }
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.refreshKeyManager();
  }

  /**
   * A tab may enter this bar from another one when it can leave its view: not pinned, and not the
   * view's last page (adw-tab-box.c L1666–1677).
   */
  protected readonly canEnter = (drag: CdkDrag<CpuiTabPage>, drop: CdkDropList<CpuiTabView>): boolean => {
    const page = drag.data;
    const from = drag.dropContainer?.data;
    if (!from || from === drop.data) return true;
    return !page.pinned() && from.pages().length > 1;
  };

  /** Pinned tabs sort among pinned ones, the others after them (decision 0025). */
  protected readonly canSort = (index: number, drag: CdkDrag<CpuiTabPage>, drop: CdkDropList<CpuiTabView>): boolean => {
    const view = drop.data;
    const pinned = view.nPinnedPages();
    if (drag.data.pinned() && drag.dropContainer === drop) return index < pinned;
    return index >= pinned;
  };

  /** A drag ended over a bar: reorder within it or move between views (decision 0040). */
  protected onDrop(event: CdkDragDrop<CpuiTabView, CpuiTabView, CpuiTabPage>): void {
    const page = event.item.data;
    const to = event.container.data;
    const from = event.previousContainer.data;
    if (from === to) {
      if (event.currentIndex !== event.previousIndex) to.reorderPage(page, event.currentIndex);
      this.refocusAfterMove(page);
      return;
    }
    to.transferPage(page, from, event.currentIndex);
  }

  protected onExtraDrop(page: CpuiTabPage, event: CpuiDropEvent): void {
    this.extraDrop.emit({ page, dataTransfer: event.dataTransfer, types: event.types });
  }

  /** Keeps focus on a moved tab once the app has applied the new order (DOM moves drop focus). */
  private refocusAfterMove(page: CpuiTabPage): void {
    const hadFocus = this.host.contains(this.host.ownerDocument.activeElement);
    setTimeout(() => {
      if (hadFocus && this.pages().includes(page)) this.focusTab(page);
    });
  }

  private refreshKeyManager(): void {
    this.keyOptions = this.pages().map(
      (page) => new TabKeyOption(page, this.host, (item) => this.tabId(item)),
    );
    this.keyManager = new FocusKeyManager<TabKeyOption>(this.keyOptions)
      .withHorizontalOrientation(this.dir.value)
      .withWrap()
      .withHomeAndEnd()
      .withTypeAhead()
      .skipPredicate((option) => option.disabled);
  }

  /** Whether the tabs are shown (CpuiTabBar:tabs-revealed). */
  readonly tabsRevealed = computed(() => {
    if (!this.autohide()) return true;
    const pages = this.pages();
    return pages.some((p) => p.pinned()) || pages.length > 1;
  });

  /** The tab in the tab order: the selected one. */
  protected readonly tabStop = computed(() => this.view().selectedPage());

  protected tabId(page: CpuiTabPage): string {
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
    // adw-tab-box.c add_reorder_bindings: Shift moves the tab (decision 0040).
    if (event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey) {
      const rtl = this.dir.value === 'rtl';
      const view = this.view();
      const reorder: Record<string, () => boolean> = {
        ArrowLeft: () => (rtl ? view.reorderForward(page) : view.reorderBackward(page)),
        ArrowRight: () => (rtl ? view.reorderBackward(page) : view.reorderForward(page)),
        PageUp: () => view.reorderBackward(page),
        PageDown: () => view.reorderForward(page),
        Home: () => view.reorderFirst(page),
        End: () => view.reorderLast(page),
      };
      const action = reorder[event.key];
      if (!action) return;
      event.preventDefault();
      event.stopPropagation();
      if (action()) this.refocusAfterMove(page);
      return;
    }
    if (hasModifierKey(event)) return;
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
      .withHorizontalOrientation(this.dir.value)
      .setActiveItem(option);
    this.keyManager.onKeydown(event);
    const target = this.keyManager.activeItem?.page;
    if (target) this.focusTab(target);
  }

  /** Middle click closes (adw-tab.c). */
  protected onAuxclick(event: MouseEvent, page: CpuiTabPage): void {
    if (event.button !== 1) return;
    event.preventDefault();
    this.view().close(page);
  }

  /** The indicator's tooltip, then (unpinned) the hint that Delete closes the tab. */
  protected describedBy(page: CpuiTabPage): string | null {
    const ids = [page.indicatorIcon() && page.indicatorTooltip() ? `${this.tabId(page)}-indicator` : '', page.pinned() ? '' : this.hintId];
    return ids.filter(Boolean).join(' ') || null;
  }

  // adw-tab.c indicator_clicked_cb; a click on an inactive indicator selects the tab as usual.
  protected onIndicatorClick(event: MouseEvent, page: CpuiTabPage): void {
    if (!page.indicatorActivatable() || !(page.selected() || !page.pinned())) return;
    event.stopPropagation();
    this.view().indicatorActivated.emit(page);
  }

  /** A right click (or the keyboard's context menu event) opens the view's context menu. */
  protected onContextMenu(event: MouseEvent, page: CpuiTabPage): void {
    if (this.view().openMenu(page, event.currentTarget as HTMLElement, 'mouse')) event.preventDefault();
  }

  /** No autoscroll cursor on middle press. */
  protected onMousedown(event: MouseEvent): void {
    if (event.button === 1) event.preventDefault();
  }

  private focusTab(page: CpuiTabPage): void {
    this.host.querySelector<HTMLElement>(`#${this.tabId(page)}`)?.focus();
  }

  private closeAndRefocus(page: CpuiTabPage, index: number): void {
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
