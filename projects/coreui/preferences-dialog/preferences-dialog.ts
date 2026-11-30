// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-preferences-dialog.c and adw-preferences-dialog.ui
// (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChildren,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { CpuiToggleButton } from 'commonpoint-health-coreui/button';
import { CpuiDialog, CpuiDialogContent } from 'commonpoint-health-coreui/dialog';
import { CpuiEntry, CpuiSearchEntry } from 'commonpoint-health-coreui/entry';
import { CPUI_HEADER_BAR_CONTEXT, CpuiHeaderBar, CpuiHeaderBarStart, CpuiHeaderBarTitle, type CpuiHeaderBarContext } from 'commonpoint-health-coreui/header-bar';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiClamp } from 'commonpoint-health-coreui/layout';
import { CpuiActionRow, type __CpuiListRowBase as CpuiListRowBase } from 'commonpoint-health-coreui/list';
import { CpuiNavigationPage, CpuiNavigationPageContent, CpuiNavigationView } from 'commonpoint-health-coreui/navigation';
import { CpuiStatusPage } from 'commonpoint-health-coreui/status-page';
import { CpuiToast, CpuiToastOverlay, type ToastOptions } from 'commonpoint-health-coreui/toast';
import { CpuiBottomBar, CpuiToolbarView, CpuiTopBar } from 'commonpoint-health-coreui/toolbar-view';
import { CpuiTooltip } from 'commonpoint-health-coreui/tooltip';
import { CpuiViewStack, CpuiViewStackPage, CpuiViewSwitcher, CpuiViewSwitcherBar } from 'commonpoint-health-coreui/view-stack';
import { CpuiPreferencesGroup, CpuiPreferencesPage } from 'commonpoint-health-coreui/preferences';
import {
  __observeResize,
  __optionalNumber,
  __isApplePlatform,
  __isEditable,
  __isPrimaryModifier,
  __isTypeToSearchKey,
  __twoWay,
} from 'commonpoint-health-coreui';


const TITLE = $localize`:@@cpui.preferences-dialog.title:Preferences`;
const SEARCH = $localize`:@@cpui.preferences-dialog.search:Search`;
const SEARCH_PLACEHOLDER = $localize`:@@cpui.preferences-dialog.search-placeholder:Search preferences`;
const EMPTY_TITLE = $localize`:@@cpui.preferences-dialog.empty-title:No Results Found`;
const EMPTY_DESCRIPTION = $localize`:@@cpui.preferences-dialog.empty-description:Try a different search`;
const UNTITLED_PAGE = $localize`:@@cpui.preferences-dialog.untitled-page:Untitled page`;

/** "Page → Group" under a search result when the dialog has more than one page. */
function pageAndGroup(page: string, group: string): string {
  return $localize`:@@cpui.preferences-dialog.result-location:${page}:PAGE: → ${group}:GROUP:`;
}

/** VIEW_SWITCHER_PAGE_THRESHOLD (110pt a page) and VIEW_SWITCHER_FALLBACK_THRESHOLD (400px). */
const PAGE_THRESHOLD_PX = (110 * 96) / 72;
const FALLBACK_THRESHOLD_PX = 400;
const ROOT_TAG = 'cpui-preferences-dialog-root';

/** A row the search found, with where it is. */
interface SearchResult {
  readonly row: CpuiListRowBase;
  readonly page: CpuiPreferencesPage;
  readonly title: string;
  readonly subtitle: string;
}

/**
 * A subpage of an `cpui-preferences-dialog` (adw_preferences_dialog_push_subpage):
 * created when pushed, destroyed when popped. Put a header bar at its top; it
 * gets the back button and the dialog's close button.
 *
 * ```html
 * <ng-template cpuiPreferencesSubpage="fonts" title="Fonts">
 *   <cpui-toolbar-view><cpui-header-bar cpuiTopBar />…</cpui-toolbar-view>
 * </ng-template>
 * ```
 */
@Directive({
  selector: 'ng-template[cpuiPreferencesSubpage]',
  // Header bars in the subpage are declared here, not in the dialog's navigation page: hand them its context.
  providers: [{ provide: CPUI_HEADER_BAR_CONTEXT, useFactory: () => inject(CpuiPreferencesSubpage).headerBarContext }],
})
export class CpuiPreferencesSubpage {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  /** The subpage's tag, for `pushSubpage()`. */
  readonly tag = input.required<string>({ alias: 'cpuiPreferencesSubpage' });
  /** The subpage's title: its name, and the title its header bar shows. */
  readonly title = input<string>('');

  /** @internal The navigation page the dialog shows it in. */
  readonly __page = signal<CpuiNavigationPage | null>(null);

  /** @internal */
  readonly headerBarContext: CpuiHeaderBarContext = {
    title: computed(() => this.__page()?.headerBarContext.title?.() ?? this.title()),
    backButton: computed(() => this.__page()?.headerBarContext.backButton?.() ?? null),
    startTitleButtons: computed(() => this.__page()?.headerBarContext.startTitleButtons?.() ?? null),
    endTitleButtons: computed(() => this.__page()?.headerBarContext.endTitleButtons?.() ?? null),
  };
}

/** Links a subpage to the navigation page it is shown in. Internal. */
@Directive({ selector: 'cpui-navigation-page[cpuiSubpageOf]' })
export class CpuiSubpageBinding {
  readonly subpage = input.required<CpuiPreferencesSubpage>({ alias: 'cpuiSubpageOf' });

  constructor() {
    const page = inject(CpuiNavigationPage);
    effect((onCleanup) => {
      const subpage = this.subpage();
      subpage.__page.set(page);
      onCleanup(() => subpage.__page.set(null));
    });
  }
}

/**
 * Moves a page, written as the dialog's child, into the view stack page that
 * shows it: the same element, not a copy, so its state stays. Internal.
 */
@Directive({ selector: 'cpui-view-stack-page[cpuiHoldsPage]' })
export class CpuiHoldsPage {
  readonly page = input.required<CpuiPreferencesPage>({ alias: 'cpuiHoldsPage' });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // After each render: a page in an @if may be inserted into the pool after this view.
    afterRenderEffect(() => {
      const el = this.page().el;
      if (el.parentElement !== host) host.appendChild(el);
    });
  }
}

/**
 * A dialog of preferences pages (CpuiPreferencesDialog): a view switcher in the
 * header bar chooses the page (a bar at the bottom when the dialog is narrow),
 * an optional search finds rows on every page, subpages slide in over the
 * pages, and toasts show inside it.
 *
 * ```html
 * <cpui-preferences-dialog #prefs [(open)]="open" searchEnabled>
 *   <cpui-preferences-page name="general" title="General" iconName="cogged-wheel-system-symbolic">
 *     <cpui-appearance-settings />
 *     <cpui-preferences-group title="Advanced">
 *       <cpui-action-row title="Fonts" activatable (activated)="prefs.pushSubpage('fonts')" />
 *     </cpui-preferences-group>
 *   </cpui-preferences-page>
 *   <cpui-preferences-page name="alerts" title="Alerts" iconName="bell-symbolic">…</cpui-preferences-page>
 *   <ng-template cpuiPreferencesSubpage="fonts" title="Fonts">…</ng-template>
 * </cpui-preferences-dialog>
 * ```
 *
 * Search (`searchEnabled`): the search button, Ctrl+F (⌘F on Apple systems) or
 * typing a character opens it. It matches row titles, and the subtitles of
 * action rows, case-insensitively; each result names its page and group.
 * Activating a result shows its page and focuses the row; Enter in the search
 * field moves to the first result; Escape closes the search.
 */
@Component({
  selector: 'cpui-preferences-dialog',
  exportAs: 'cpuiPreferencesDialog',
  imports: [
    NgTemplateOutlet,
    CpuiHoldsPage,
    CpuiDialog,
    CpuiDialogContent,
    CpuiToastOverlay,
    CpuiNavigationView,
    CpuiNavigationPage,
    CpuiNavigationPageContent,
    CpuiSubpageBinding,
    CpuiToolbarView,
    CpuiTopBar,
    CpuiBottomBar,
    CpuiHeaderBar,
    CpuiHeaderBarStart,
    CpuiHeaderBarTitle,
    CpuiToggleButton,
    CpuiTooltip,
    CpuiIcon,
    CpuiClamp,
    CpuiSearchEntry,
    CpuiEntry,
    CpuiViewStack,
    CpuiViewStackPage,
    CpuiViewSwitcher,
    CpuiViewSwitcherBar,
    CpuiPreferencesPage,
    CpuiPreferencesGroup,
    CpuiActionRow,
    CpuiStatusPage,
  ],
  styleUrl: './preferences-dialog.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cpui-preferences-dialog-declaration', style: 'display: none' },
  template: `
    <cpui-dialog [(open)]="openState" [title]="title()" [contentWidth]="contentWidth()" [contentHeight]="contentHeight()"
                [canClose]="canClose()" [presentation]="presentation()" sheetClass="preferences"
                (closeAttempt)="closeAttempt.emit()" (closed)="onClosed()">
      <ng-template cpuiDialogContent>
        <cpui-toast-overlay class="cpui-preferences-dialog">
          <!-- The pages as written; each is moved into its view stack page while the dialog is open. -->
          <div class="page-pool" hidden><ng-content select="cpui-preferences-page" /></div>
          <cpui-navigation-view #nav [(navigationStack)]="navigationStack">
            <cpui-navigation-page [tag]="rootTag" [title]="title()">
              <cpui-toolbar-view #root class="root" (keydown)="onRootKeydown($event)">
                <cpui-header-bar cpuiTopBar centeringPolicy="strict">
                  @if (searchEnabled()) {
                    <button cpui-toggle-button cpuiHeaderBarStart class="search-button" [(active)]="searchActive"
                            [attr.aria-label]="searchLabel" [cpuiTooltip]="searchLabel">
                      <cpui-icon name="edit-find-symbolic" />
                    </button>
                  }
                  @if (searchActive()) {
                    <cpui-clamp cpuiHeaderBarTitle class="search" [maximumSize]="400" [tighteningThreshold]="300">
                      <cpui-search-entry (searchChanged)="query.set($event)" (stopSearch)="searchActive.set(false)">
                        <input cpui-entry type="search" [attr.aria-label]="searchPlaceholder"
                               [placeholder]="searchPlaceholder" (keydown.enter)="focusFirstResult($event)" />
                      </cpui-search-entry>
                    </cpui-clamp>
                  } @else if (showTopSwitcher()) {
                    <cpui-view-switcher cpuiHeaderBarTitle [stack]="stack" policy="wide" [attr.aria-label]="title()" />
                  }
                </cpui-header-bar>
                <cpui-toolbar-view class="pages" [hidden]="searchActive()">
                  <cpui-view-stack #stack [(activePage)]="visiblePageName" [hhomogeneous]="false" [vhomogeneous]="false">
                    @for (page of pages(); track page; let i = $index) {
                      <cpui-view-stack-page [cpuiHoldsPage]="page" [name]="pageName(page, i)" [title]="page.title()"
                                           [iconName]="page.iconName()" />
                    }
                  </cpui-view-stack>
                  <cpui-view-switcher-bar cpuiBottomBar [stack]="stack" [revealed]="narrow()" [attr.aria-label]="title()" />
                </cpui-toolbar-view>
                @if (searchActive()) {
                  @if (results().length) {
                    <cpui-preferences-page class="search-results">
                      <cpui-preferences-group>
                        @for (result of results(); track result.row) {
                          <cpui-action-row activatable [title]="result.title" [subtitle]="result.subtitle"
                                          (activated)="activateResult(result)" />
                        }
                      </cpui-preferences-group>
                    </cpui-preferences-page>
                  } @else {
                    <cpui-status-page class="no-results" iconName="edit-find-symbolic" [title]="emptyTitle"
                                     [description]="emptyDescription" />
                  }
                }
              </cpui-toolbar-view>
            </cpui-navigation-page>
            @for (subpage of subpages(); track subpage) {
              <cpui-navigation-page [cpuiSubpageOf]="subpage" [tag]="subpage.tag()" [title]="subpage.title()">
                <ng-template cpuiNavigationPageContent>
                  <ng-container [ngTemplateOutlet]="subpage.template" />
                </ng-template>
              </cpui-navigation-page>
            }
          </cpui-navigation-view>
        </cpui-toast-overlay>
      </ng-template>
    </cpui-dialog>
  `,
})
export class CpuiPreferencesDialog {
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  protected readonly rootTag = ROOT_TAG;
  protected readonly searchLabel = SEARCH;
  protected readonly searchPlaceholder = SEARCH_PLACEHOLDER;
  protected readonly emptyTitle = EMPTY_TITLE;
  protected readonly emptyDescription = EMPTY_DESCRIPTION;

  /** Whether the dialog is shown. */
  readonly open = input(false, { transform: booleanAttribute });
  readonly openChange = output<boolean>();
  /** Current `open`: follows the input; `set()` changes it from code and emits `openChange`. */
  readonly openState = __twoWay(this.open, this.openChange);
  /** The dialog's title (CpuiDialog:title), shown when there is no view switcher. Default "Preferences". */
  readonly title = input<string>(TITLE);
  /** Show the search button and let typing or Ctrl+F search (CpuiPreferencesDialog:search-enabled). */
  readonly searchEnabled = input(false, { transform: booleanAttribute });
  /** Name of the shown page; the first page when unset (CpuiPreferencesDialog:visible-page-name). */
  readonly visiblePageName = model<string | null>(null);
  /** Width the dialog asks for (CpuiDialog:content-width); 640 as libadwaita sets it. */
  readonly contentWidth = input(640, { transform: numberAttribute });
  /** Height the dialog asks for (CpuiDialog:content-height); its content's height when unset. */
  readonly contentHeight = input<number | undefined, unknown>(undefined, {
    transform: (v: unknown) => __optionalNumber(v) ?? undefined,
  });
  /** Escape, the dimming and the close button close it (CpuiDialog:can-close). */
  readonly canClose = input(true, { transform: booleanAttribute });
  /** `auto` (a bottom sheet when the window is narrow), `floating` or `bottom-sheet`. */
  readonly presentation = input<'auto' | 'floating' | 'bottom-sheet'>('auto');
  /** Escape or the dimming were used while `canClose` is false. */
  readonly closeAttempt = output<void>();
  /** The dialog closed. */
  readonly closed = output<void>();

  /** The pages, in order. */
  readonly pages = contentChildren(CpuiPreferencesPage);
  /** The subpages that can be pushed. */
  protected readonly subpages = contentChildren(CpuiPreferencesSubpage);

  /** Whether the search is shown (the search button's state). */
  readonly searchActive = signal(false);
  protected readonly query = signal('');
  /** Subpage tags, root first; empty: no subpage. */
  protected readonly navigationStack = signal<readonly string[]>([]);

  private readonly nav = viewChild<CpuiNavigationView>('nav');
  private readonly overlay = viewChild(CpuiToastOverlay);
  private readonly root = viewChild('root', { read: ElementRef });
  private readonly resultRows = viewChildren(CpuiActionRow);

  private readonly width = signal(0);
  /** update_view_switcher: narrow below 110pt a page, or 400px. The width is 0 until measured. */
  readonly narrow = computed(() => {
    const threshold = Math.max(PAGE_THRESHOLD_PX * Math.max(1, this.pages().length), FALLBACK_THRESHOLD_PX);
    return this.width() <= threshold;
  });
  protected readonly showTopSwitcher = computed(() => !this.narrow() && this.pages().length > 1);

  /** Characters typed while the search field was not there yet (type to search). */
  private pendingText = '';

  /** The rows the search finds, in page order (filter_search_results; an empty search finds every row). */
  protected readonly results = computed<SearchResult[]>(() => {
    if (!this.searchActive()) return [];
    const terms = this.query().toLocaleLowerCase();
    const pages = this.pages();
    const found: SearchResult[] = [];
    for (const page of pages) {
      const rows = page
        .rows()
        .filter((row) => row.list instanceof CpuiPreferencesGroup && isShown(row.element, page.el))
        .sort((a, b) => (a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      for (const row of rows) {
        const text = row.searchText();
        const matches =
          text.title.toLocaleLowerCase().includes(terms) || (!!text.subtitle && text.subtitle.toLocaleLowerCase().includes(terms));
        if (!matches) continue;
        found.push({ row, page, title: text.title, subtitle: location(row.list as CpuiPreferencesGroup, page, pages.length) });
      }
    }
    return found;
  });

  constructor() {
    const destroyRef = inject(DestroyRef);

    // Measure the dialog's width for the view switcher (CpuiBreakpointBin).
    let observer: ResizeObserver | null = null;
    let observed: HTMLElement | null = null;
    afterRenderEffect(() => {
      const el = (this.root()?.nativeElement as HTMLElement | undefined) ?? null;
      if (el === observed) return;
      observer?.disconnect();
      observed = el;
      if (!el) return;
      observer ??= __observeResize(el, (entries) => {
        const entry = entries.at(-1);
        if (entry) this.width.set(entry.contentRect.width);
      }, destroyRef);
    });
    destroyRef.onDestroy(() => observer?.disconnect());

    // Opening the search focuses its field with the cursor at the end (search_button_notify_active_cb);
    // closing it clears the text.
    let wasActive = false;
    effect(() => {
      const active = this.searchActive();
      untracked(() => {
        if (active === wasActive) return;
        wasActive = active;
        if (!active) {
          this.query.set('');
          this.pendingText = '';
          return;
        }
        afterNextRender(() => this.focusSearchField(), { injector: this.injector });
      });
    });
  }

  /** Shows a toast in the dialog (adw_preferences_dialog_add_toast). Ignored while it is closed. */
  addToast(toast: ToastOptions | CpuiToast): CpuiToast | null {
    const overlay = this.overlay();
    if (!overlay) return null;
    const created = toast instanceof CpuiToast ? toast : new CpuiToast(toast);
    overlay.add(created);
    return created;
  }

  /** Slides in the subpage with this tag (adw_preferences_dialog_push_subpage). */
  pushSubpage(tag: string): void {
    const nav = this.nav();
    if (nav) nav.push(tag);
    else this.navigationStack.set([ROOT_TAG, tag]);
  }

  /** Goes back from the visible subpage; false on the pages (adw_preferences_dialog_pop_subpage). */
  popSubpage(): boolean {
    return this.nav()?.pop() ?? false;
  }

  protected pageName(page: CpuiPreferencesPage, index: number): string {
    return page.name() || `page-${index}`;
  }

  protected onClosed(): void {
    this.searchActive.set(false);
    this.navigationStack.set([]);
    this.closed.emit();
  }

  /** Ctrl+F opens the search (search_open_cb); with search enabled, typing a character starts it (key capture). */
  protected onRootKeydown(event: KeyboardEvent): void {
    if (!this.searchEnabled() || event.defaultPrevented || event.isComposing) return;
    const apple = __isApplePlatform(this.document.defaultView?.navigator);
    if (__isPrimaryModifier(event, apple) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'f') {
      if (this.searchActive()) {
        // Already open: Ctrl+F returns to the field.
        event.preventDefault();
        this.focusSearchField();
        return;
      }
      event.preventDefault();
      this.searchActive.set(true);
      return;
    }
    if (!__isTypeToSearchKey(event)) return;
    const target = event.target as HTMLElement | null;
    if (__isEditable(target)) return;
    // GtkSearchEntry:key-capture-widget: the character goes into the field.
    event.preventDefault();
    const field = this.field();
    if (field && this.searchActive()) {
      field.focus();
      insertText(field, event.key);
      return;
    }
    this.pendingText += event.key;
    this.searchActive.set(true);
  }

  /** Enter in the search field focuses the first result (search_activated_cb). */
  protected focusFirstResult(event: Event): void {
    const first = this.resultRows()[0];
    if (!first) return;
    event.preventDefault();
    first.focusTarget()?.focus();
  }

  /** search_result_activated_cb: close the search, show the row's page and focus the row. */
  protected activateResult(result: SearchResult): void {
    this.searchActive.set(false);
    this.visiblePageName.set(this.pageName(result.page, this.pages().indexOf(result.page)));
    afterNextRender(
      () => {
        const row = result.row;
        let target = row.focusTarget();
        if (!target) {
          target = row.element;
          if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
        }
        target.scrollIntoView?.({ block: 'nearest' });
        // gtk_window_set_focus_visible: the ring shows even after a click.
        target.focus({ focusVisible: true } as FocusOptions);
      },
      { injector: this.injector },
    );
  }

  /** The search field. Looked up in the DOM: the dialog's content is created inside the dialog's overlay. */
  private field(): HTMLInputElement | null {
    const root = this.root()?.nativeElement as HTMLElement | undefined;
    return root?.querySelector<HTMLInputElement>('.cpui-header-bar .search input') ?? null;
  }

  private focusSearchField(): void {
    const field = this.field();
    if (!field) return;
    field.focus();
    if (this.pendingText) {
      insertText(field, this.pendingText);
      this.pendingText = '';
    }
    const end = field.value.length;
    field.setSelectionRange(end, end);
  }
}

/** create_search_row_subtitle: the group's title, after the page's when there is more than one page. */
function location(group: CpuiPreferencesGroup, page: CpuiPreferencesPage, pageCount: number): string {
  const groupTitle = group.title();
  const pageTitle = page.title();
  if (!groupTitle) return pageTitle;
  return pageCount > 1 ? pageAndGroup(pageTitle || UNTITLED_PAGE, groupTitle) : groupTitle;
}

/** Whether nothing between the row and its page hides it (only shown rows are searched). */
function isShown(row: HTMLElement, page: HTMLElement): boolean {
  for (let el: HTMLElement | null = row; el && el !== page; el = el.parentElement) {
    if (el.hidden) return false;
  }
  return true;
}

function insertText(field: HTMLInputElement, text: string): void {
  const end = field.selectionEnd ?? field.value.length;
  field.setRangeText(text, field.selectionStart ?? end, end, 'end');
  field.dispatchEvent(new Event('input', { bubbles: true }));
}
