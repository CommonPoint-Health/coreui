// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from libadwaita src/adw-tab-overview.c, src/adw-tab-grid.c, src/adw-tab-thumbnail.c and
// src/adw-tab-button.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { Directionality } from '@angular/cdk/bidi';
import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  ViewEncapsulation,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { __observeResize, __loadStyles, __twoWay } from 'commonpoint-health-coreui';
import { CpuiButton, CpuiButtonContent, CpuiToggleButton, __CpuiButtonBase } from 'commonpoint-health-coreui/button';
import { CpuiEntry, CpuiSearchEntry } from 'commonpoint-health-coreui/entry';
import { CpuiHeaderBar, CpuiHeaderBarEnd, CpuiHeaderBarStart } from 'commonpoint-health-coreui/header-bar';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiMenuButton, type CpuiPopoverMenu } from 'commonpoint-health-coreui/menu';
import { CpuiSpinner } from 'commonpoint-health-coreui/spinner';
import { CpuiStatusPage } from 'commonpoint-health-coreui/status-page';
import { CpuiSearchBar, CpuiToolbarView, CpuiTopBar } from 'commonpoint-health-coreui/toolbar-view';
import { CpuiIndicatorBin } from 'commonpoint-health-coreui/badge';
import type { CpuiTabPage, CpuiTabView } from './tab-view';
import { __CpuiTabOverviewStyles } from './tab-overview-styles';
import { __CpuiButtonStyles } from 'commonpoint-health-coreui/button';

// adw-tab-overview.ui, adw-tab-thumbnail.ui, adw-tab-button.ui
const OVERVIEW_LABEL = $localize`:@@cpui.tab-overview.label:Open Tabs`;
const SEARCH_TABS = $localize`:@@cpui.tab-overview.search:Search Tabs`;
const SEARCH_PLACEHOLDER = $localize`:@@cpui.tab-overview.search-placeholder:Search tabs`;
const MORE = $localize`:@@cpui.tab-overview.menu:Main Menu`;
const NO_TABS = $localize`:@@cpui.tab-overview.empty:No Open Tabs`;
const NO_RESULTS = $localize`:@@cpui.tab-overview.no-results:No Tabs Found`;
// Shared with CpuiPreferencesDialog: the same string, translated once.
const NO_RESULTS_HINT = $localize`:@@cpui.preferences-dialog.empty-description:Try a different search`;
const NEW_TAB = $localize`:@@cpui.tab-overview.new-tab:New Tab`;
const CLOSE_TAB = $localize`:@@cpui.tab.close:Close Tab`;
const PINNED = $localize`:@@cpui.tab-overview.pinned:Pinned`;
const NEEDS_ATTENTION = $localize`:@@cpui.tab-overview.needs-attention:Needs attention`;
const VIEW_OPEN_TABS = $localize`:@@cpui.tab-button.tooltip:View Open Tabs`;
const tabCount = (n: number) => $localize`:@@cpui.tab-button.count:${n}:count: open tabs`;

/** A page's text the search matches: title, tooltip and keyword (adw-tab-grid.c filters). */
export function tabPageMatches(page: CpuiTabPage, query: string): boolean {
  const q = query.trim().toLocaleLowerCase();
  if (!q) return true;
  return [page.title(), page.tooltip(), page.keyword()].some((t) => t.toLocaleLowerCase().includes(q));
}

/**
 * A static copy of a page for its thumbnail (decision 0037): taken when the overview
 * opens, without ids, inert and hidden from assistive technology.
 */
export function snapshotTabPage(page: HTMLElement): HTMLElement {
  const clone = page.cloneNode(true) as HTMLElement;
  for (const attr of ['id', 'hidden', 'role', 'aria-label', 'aria-labelledby', 'data-cpui-measuring']) clone.removeAttribute(attr);
  for (const el of Array.from(clone.querySelectorAll('[id]'))) el.removeAttribute('id');
  for (const el of Array.from(clone.querySelectorAll('[name]'))) el.removeAttribute('name');
  clone.setAttribute('inert', '');
  clone.setAttribute('aria-hidden', 'true');
  clone.classList.add('cpui-tab-snapshot');
  return clone;
}

/** Puts a snapshot node into its thumbnail. Internal. */
@Directive({ selector: '[cpuiTabSnapshot]' })
class TabSnapshotOutlet {
  readonly node = input<HTMLElement | null>(null, { alias: 'cpuiTabSnapshot' });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    afterRenderEffect(() => {
      const node = this.node();
      if (node) this.host.replaceChildren(node);
      else this.host.replaceChildren();
    });
  }
}

/**
 * A full-view grid of thumbnails of an `cpui-tab-view`'s pages, with search and a
 * new tab button (CpuiTabOverview), for small screens without a tab bar. Wraps the
 * part of the app it covers; open it with an `cpui-tab-button`.
 *
 * ```html
 * <cpui-tab-overview #overview [view]="view" enableNewTab (createTab)="addChart()">
 *   <cpui-toolbar-view>
 *     <cpui-header-bar cpuiTopBar><button cpui-tab-button cpuiHeaderBarEnd [view]="view" [overview]="overview"></button></cpui-header-bar>
 *     <cpui-tab-view #view>…</cpui-tab-view>
 *   </cpui-toolbar-view>
 * </cpui-tab-overview>
 * ```
 *
 * Thumbnails are static copies of the pages taken when it opens (decision 0037).
 * Keys: arrows move between thumbnails (left / right mirrored in RTL), Home / End,
 * Enter or Space shows the page, Delete or Backspace closes it, Ctrl / ⌘+F
 * searches, typing searches, Escape closes the search, then the overview.
 */
@Component({
  selector: 'cpui-tab-overview',
  exportAs: 'cpuiTabOverview',
  imports: [
    TabSnapshotOutlet,
    CpuiButton,
    CpuiButtonContent,
    CpuiToggleButton,
    CpuiEntry,
    CpuiSearchEntry,
    CpuiHeaderBar,
    CpuiHeaderBarStart,
    CpuiHeaderBarEnd,
    CpuiIcon,
    CpuiMenuButton,
    CpuiSpinner,
    CpuiStatusPage,
    CpuiSearchBar,
    CpuiToolbarView,
    CpuiTopBar,
  ],
  template: `
    <div class="child" [attr.inert]="openState() ? '' : null"><ng-content /></div>
    @if (openState()) {
      <div class="overview" #overview role="dialog" aria-modal="true" [attr.aria-label]="title() || labels.overview"
           (keydown)="onKeydown($event)">
        <cpui-toolbar-view>
          <cpui-header-bar cpuiTopBar [title]="title()" [showTitle]="!!title()">
            @if (searchEnabled()) {
              <button cpui-toggle-button cpuiHeaderBarStart [(active)]="searchingState"
                      [attr.aria-label]="labels.search" [attr.title]="labels.search">
                <cpui-icon name="edit-find-symbolic" />
              </button>
            }
            @if (secondaryMenu(); as menu) {
              <button cpui-menu-button cpuiHeaderBarEnd [menu]="menu" iconName="view-more-symbolic"
                      [attr.aria-label]="labels.menu"></button>
            }
          </cpui-header-bar>
          @if (searchEnabled()) {
            <cpui-search-bar cpuiTopBar [(searchModeEnabled)]="searchingState" [keyCaptureWidget]="overviewEl()">
              <cpui-search-entry>
                <input cpui-entry type="search" [attr.aria-label]="labels.search" [placeholder]="labels.placeholder"
                       (input)="query.set($any($event.target).value)" />
              </cpui-search-entry>
            </cpui-search-bar>
          }
          <div class="scroll" [style.--cpui-thumbnail-scale]="scale()" [style.--cpui-thumbnail-ratio]="ratio()">
            @if (view().pages().length === 0) {
              <cpui-status-page iconName="view-grid-symbolic" [title]="labels.empty" />
            } @else if (shownPages().length === 0) {
              <cpui-status-page iconName="edit-find-symbolic" [title]="labels.noResults" [description]="labels.noResultsHint" />
            } @else {
              @for (group of groups(); track group.pinned) {
                @if (group.pages.length) {
                  <ul class="tab-grid" [class.pinned]="group.pinned" [attr.aria-label]="group.pinned ? labels.pinned : null">
                    @for (page of group.pages; track page) {
                      <li class="tab-thumbnail" [class.pinned]="page.pinned()" [class.selected]="page.selected()">
                        <div class="thumbnail">
                          <button class="thumbnail-card" type="button" [attr.data-cpui-page]="page.id"
                                  [attr.tabindex]="focusPage() === page ? 0 : -1"
                                  [attr.aria-current]="page.selected() ? 'page' : null"
                                  [attr.aria-label]="page.title()"
                                  [attr.aria-description]="cardDescription(page)"
                                  [attr.title]="page.tooltip() || page.title() || null"
                                  (focus)="focusPage.set(page)"
                                  (click)="show(page)"></button>
                          <!-- Beside the card, not in it: the card's name is the page title alone. -->
                          <span class="picture" [cpuiTabSnapshot]="snapshots().get(page) ?? null"></span>
                          @if (page.pinned()) {
                            <cpui-icon class="tab-unpin-icon" name="cpui-tab-unpin-symbolic" />
                          } @else {
                            <button class="tab-close-button" type="button" tabindex="-1"
                                    [attr.aria-label]="labels.close" [attr.title]="labels.close"
                                    (click)="view().close(page)">
                              <cpui-icon name="window-close-symbolic" />
                            </button>
                          }
                          @if (page.indicatorIcon(); as indicator) {
                            <!-- adw-tab-thumbnail.ui indicator_btn: top start, not focusable. -->
                            <span class="tab-indicator" aria-hidden="true" [attr.title]="page.indicatorTooltip() || null"
                                  [class.activatable]="page.indicatorActivatable()"
                                  (click)="page.indicatorActivatable() && view().indicatorActivated.emit(page)">
                              <cpui-icon [name]="indicator" />
                            </span>
                          }
                          @if (page.needsAttention() && !page.selected()) {
                            <span class="needs-attention" aria-hidden="true"></span>
                          }
                        </div>
                        <div class="icon-title-box" aria-hidden="true">
                          @if (page.loading()) {
                            <cpui-spinner class="tab-icon" />
                          } @else if (page.iconName(); as icon) {
                            <cpui-icon class="tab-icon" [name]="icon" />
                          }
                          <span class="tab-title" dir="auto" [attr.title]="page.title()">{{ page.title() }}</span>
                        </div>
                      </li>
                    }
                  </ul>
                }
              }
            }
          </div>
        </cpui-toolbar-view>
        @if (enableNewTab()) {
          <button cpui-button pill variant="suggested" class="new-tab-button" (click)="newTab()">
            <cpui-button-content iconName="cpui-tab-new-symbolic" [label]="labels.newTab" />
          </button>
        }
      </div>
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-tab-overview',
    '[class.open]': 'openState()',
    '[class.inverted]': 'inverted()',
  },
})
export class CpuiTabOverview {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiTabOverviewStyles);
  private readonly document = inject(DOCUMENT);
  private readonly dir = inject(Directionality);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injectorRef = inject(Injector);
  private readonly overviewRef = viewChild<ElementRef<HTMLElement>>('overview');
  protected readonly labels = {
    overview: OVERVIEW_LABEL,
    search: SEARCH_TABS,
    placeholder: SEARCH_PLACEHOLDER,
    menu: MORE,
    empty: NO_TABS,
    noResults: NO_RESULTS,
    noResultsHint: NO_RESULTS_HINT,
    newTab: NEW_TAB,
    close: CLOSE_TAB,
    pinned: PINNED,
    attention: NEEDS_ATTENTION,
  };

  /** The tab view it shows (CpuiTabOverview:view); place the view inside the overview. */
  readonly view = input.required<CpuiTabView>();
  /** Whether the overview is open (CpuiTabOverview:open). */
  readonly open = input(false, { transform: booleanAttribute });
  readonly openChange = output<boolean>();
  /** Current `open`: follows the input; `set()` changes it from code and emits `openChange`. */
  readonly openState = __twoWay(this.open, this.openChange);
  /** The header bar title; the overview is named "Open Tabs" without one. */
  readonly title = input<string>('');
  /** Search tabs by title, tooltip and keyword (CpuiTabOverview:enable-search). */
  readonly searchEnabled = input(true, { transform: booleanAttribute });
  /** Show the new tab button; handle `createTab` (CpuiTabOverview:enable-new-tab). */
  readonly enableNewTab = input(false, { transform: booleanAttribute });
  /** A menu in the header bar, e.g. to reopen closed tabs (CpuiTabOverview:secondary-menu). */
  readonly secondaryMenu = input<CpuiPopoverMenu | null>(null);
  /** Close buttons at the start of thumbnails (CpuiTabOverview:inverted). */
  readonly inverted = input(false, { transform: booleanAttribute });

  /** The new tab button was pressed: add a page and select it (CpuiTabOverview::create-tab). */
  readonly createTab = output<void>();

  /** Whether the search is shown (CpuiTabOverview:search-active). */
  readonly searching = input(false, { transform: booleanAttribute });
  readonly searchingChange = output<boolean>();
  /** Current `searching`: follows the input; `set()` changes it from code and emits `searchingChange`. */
  readonly searchingState = __twoWay(this.searching, this.searchingChange);
  protected readonly query = signal('');
  protected readonly snapshots = signal(new Map<CpuiTabPage, HTMLElement>());
  protected readonly scale = signal(0.25);
  protected readonly ratio = signal('4 / 3');
  protected readonly focusPage = signal<CpuiTabPage | null>(null);
  protected readonly overviewEl = computed(() => this.overviewRef()?.nativeElement ?? null);

  /** Pages the search leaves, in tab order. */
  protected readonly shownPages = computed(() => {
    const q = this.searchingState() ? this.query() : '';
    return this.view()
      .orderedPages()
      .filter((p) => tabPageMatches(p, q));
  });
  protected readonly groups = computed(() => [
    { pinned: true, pages: this.shownPages().filter((p) => p.pinned()) },
    { pinned: false, pages: this.shownPages().filter((p) => !p.pinned()) },
  ]);

  private returnFocus: HTMLElement | null = null;
  private resize: ResizeObserver | null = null;

  constructor() {
    effect(() => {
      const open = this.openState();
      untracked(() => (open ? this.onOpen() : this.onClose()));
    });
    effect(() => {
      if (!this.searchingState()) this.query.set('');
    });
    // Keep the roving tab stop on a shown page.
    effect(() => {
      const shown = this.shownPages();
      const current = untracked(this.focusPage);
      if (!current || !shown.includes(current)) {
        this.focusPage.set(shown.find((p) => p.selected()) ?? shown[0] ?? null);
      }
    });
    this.destroyRef.onDestroy(() => this.resize?.disconnect());
  }

  /** Show `page` and close the overview (a thumbnail was activated). */
  /** The card's description: the indicator's tooltip, and whether the page needs attention. */
  protected cardDescription(page: CpuiTabPage): string | null {
    const parts = [page.indicatorIcon() ? page.indicatorTooltip() : '', page.needsAttention() && !page.selected() ? this.labels.attention : ''];
    return parts.filter(Boolean).join(', ') || null;
  }

  show(page: CpuiTabPage): void {
    this.view().select(page);
    this.openState.set(false);
  }

  protected newTab(): void {
    this.createTab.emit();
    this.openState.set(false);
  }

  private onOpen(): void {
    const active = this.document.activeElement;
    this.returnFocus = active instanceof HTMLElement ? active : null;
    this.focusPage.set(this.view().selectedPage());
    // Measured and copied after render (browser only, CLAUDE.md §7); the view stays laid out under the overview.
    afterNextRender(
      () => {
        // The selection may have settled since (an overview open from the start).
        this.focusPage.set(this.view().selectedPage());
        this.focusCurrent();
        void this.takeSnapshots();
      },
      { injector: this.injectorRef },
    );
  }

  /**
   * Copies every page into its thumbnail (decision 0037). Hidden pages are laid out
   * first, invisibly and under the overview, for a few frames: what they measure
   * while hidden (a clamp's width, say) is zero.
   */
  private async takeSnapshots(): Promise<void> {
    const view = this.view();
    if (!this.openState() || !this.overviewEl()) return;
    const viewEl = view.__element;
    const hidden = view.pages().filter((p) => p.__element.hidden);
    if (hidden.length) {
      viewEl.classList.add('ac-measuring');
      for (const page of hidden) {
        page.__element.hidden = false;
        page.__element.setAttribute('data-cpui-measuring', '');
      }
      const win = this.document.defaultView;
      const frame = () => new Promise((r) => (win?.requestAnimationFrame ? win.requestAnimationFrame(r) : setTimeout(r)));
      await frame();
      await frame();
      await new Promise((r) => setTimeout(r));
    }
    const rect = viewEl.getBoundingClientRect();
    const width = rect.width || 800;
    const height = rect.height || 600;
    const snapshots = new Map<CpuiTabPage, HTMLElement>();
    for (const page of view.pages()) {
      const shot = snapshotTabPage(page.__element);
      shot.style.inlineSize = `${width}px`;
      shot.style.blockSize = `${height}px`;
      snapshots.set(page, shot);
    }
    for (const page of hidden) {
      page.__element.removeAttribute('data-cpui-measuring');
      page.__element.hidden = !page.selected();
    }
    viewEl.classList.remove('ac-measuring');
    if (!this.openState()) return;
    this.ratio.set(`${width} / ${height}`);
    this.snapshots.set(snapshots);

    // Thumbnails are all one width: scale the copies to it.
    const overview = this.overviewEl();
    const picture = overview?.querySelector<HTMLElement>('.tab-grid .picture');
    this.resize?.disconnect();
    if (picture) {
      this.scale.set(picture.getBoundingClientRect().width / width || 0.25);
      this.resize = __observeResize(
        picture,
        (entries) => {
          const w = entries[0]?.contentRect.width ?? 0;
          if (w > 0) this.scale.set(w / width);
        },
        this.destroyRef,
      );
    }
  }

  private onClose(): void {
    this.resize?.disconnect();
    this.resize = null;
    if (this.snapshots().size) this.snapshots.set(new Map());
    this.searchingState.set(false);
    const target = this.returnFocus;
    this.returnFocus = null;
    if (target?.isConnected) afterNextRender(() => target.focus(), { injector: this.injectorRef });
  }

  private focusCurrent(): void {
    const page = this.focusPage();
    const overview = this.overviewEl();
    if (!page || !overview) return;
    overview.querySelector<HTMLElement>(`button.thumbnail-card[data-cpui-page="${page.id}"]`)?.focus();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const mod = event.ctrlKey || event.metaKey;
    if (mod && !event.altKey && event.key.toLowerCase() === 'f' && this.searchEnabled()) {
      // adw-tab-overview.c: Ctrl / ⌘+F toggles the search.
      event.preventDefault();
      this.searchingState.update((s) => !s);
      return;
    }
    if (event.key === 'Escape' && !event.defaultPrevented) {
      event.preventDefault();
      if (this.searchingState()) this.searchingState.set(false);
      else this.openState.set(false);
      return;
    }
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.matches('button.thumbnail-card') || mod || event.altKey) return;
    const cards = Array.from(this.overviewEl()?.querySelectorAll<HTMLElement>('button.thumbnail-card') ?? []);
    const index = cards.indexOf(target);
    const pages = this.shownPages();
    let next: number | null;
    const rtl = this.dir.value === 'rtl';
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowRight':
        next = index + ((event.key === 'ArrowRight') !== rtl ? 1 : -1);
        break;
      case 'ArrowUp':
      case 'ArrowDown':
        next = verticalNeighbour(cards, index, event.key === 'ArrowDown' ? 1 : -1);
        break;
      case 'Enter': {
        // As a click, also where the platform has no key activation.
        const page = pages[index];
        if (page) {
          event.preventDefault();
          this.show(page);
        }
        return;
      }
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = cards.length - 1;
        break;
      case 'Delete':
      case 'Backspace': {
        const page = pages[index];
        if (page && !page.pinned()) {
          event.preventDefault();
          const after = pages[index + 1] ?? pages[index - 1] ?? null;
          this.focusPage.set(after);
          this.view().close(page);
          afterNextRender(() => this.focusCurrent(), { injector: this.injectorRef });
        }
        return;
      }
      default:
        return;
    }
    event.preventDefault();
    if (next === null || next < 0 || next >= cards.length) return;
    cards[next]!.focus();
  }
}

/** The card in the next / previous row whose centre is nearest (adw-tab-grid.c focus moves by row). */
function verticalNeighbour(cards: readonly HTMLElement[], index: number, step: 1 | -1): number | null {
  const from = cards[index]?.getBoundingClientRect();
  if (!from) return null;
  const centre = from.left + from.width / 2;
  const rows = cards
    .map((c, i) => ({ i, r: c.getBoundingClientRect() }))
    .filter(({ r }) => (step > 0 ? r.top > from.top + 1 : r.top < from.top - 1));
  if (!rows.length) return null;
  const rowTop = step > 0 ? Math.min(...rows.map(({ r }) => r.top)) : Math.max(...rows.map(({ r }) => r.top));
  const row = rows.filter(({ r }) => Math.abs(r.top - rowTop) < 1);
  row.sort((a, b) => Math.abs(a.r.left + a.r.width / 2 - centre) - Math.abs(b.r.left + b.r.width / 2 - centre));
  return row[0]!.i;
}

/**
 * The number of a tab view's pages on a tab icon, with a dot when another page
 * needs attention (CpuiTabButton). Opens `overview` when clicked. Takes the
 * button inputs (`flat`, `circular`, `variant` …).
 *
 * ```html
 * <button cpui-tab-button [view]="view" [overview]="overview"></button>
 * ```
 */
@Component({
  selector: 'button[cpui-tab-button]',
  exportAs: 'cpuiTabButton',
  imports: [CpuiIndicatorBin],
  template: `
    <cpui-indicator-bin [iconName]="count() < 100 ? 'cpui-tab-counter-symbolic' : 'cpui-tab-overflow-symbolic'"
                       [needsAttention]="needsAttention()" />
    @if (count() < 100) {
      <span class="label numeric" [class.small]="count() >= 10" aria-hidden="true">{{ count() }}</span>
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-tab-button',
    '[attr.aria-label]': 'name()',
    '[attr.aria-description]': 'needsAttention() ? attention : null',
    '[attr.title]': 'tooltip',
    '[attr.aria-expanded]': 'overview() ? overview()!.openState() : null',
    '(click)': 'overview()?.openState.set(true)',
  },
})
export class CpuiTabButton extends __CpuiButtonBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiButtonStyles, __CpuiTabOverviewStyles);
  /** Always an icon button (GtkButton picks `.image-button` from its child). */
  protected override readonly kind = computed<'text' | 'image' | 'image-text'>(() => 'image');
  /** The tab view whose pages it counts (CpuiTabButton:view). */
  readonly view = input.required<CpuiTabView>();
  /** The overview it opens. */
  readonly overview = input<CpuiTabOverview | null>(null);

  protected readonly tooltip = VIEW_OPEN_TABS;
  protected readonly attention = NEEDS_ATTENTION;
  /** The number of pages (adw-tab-button.c update_icon: ∞ icon from 100). */
  protected readonly count = computed(() => this.view().pages().length);
  /** Whether a page other than the selected one needs attention (update_needs_attention). */
  protected readonly needsAttention = computed(() => this.view().pages().some((p) => !p.selected() && p.needsAttention()));
  protected readonly name = computed(() => `${VIEW_OPEN_TABS}, ${tabCount(this.count())}`);
}
