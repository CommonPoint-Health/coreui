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
  forwardRef,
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
import { AdwToggleButton } from 'adwaita-clinical/button';
import { AdwDialog, AdwDialogContent } from 'adwaita-clinical/dialog';
import { AdwEntry, AdwSearchEntry } from 'adwaita-clinical/entry';
import { ADW_HEADER_BAR_CONTEXT, AdwHeaderBar, AdwHeaderBarStart, AdwHeaderBarTitle, type AdwHeaderBarContext } from 'adwaita-clinical/header-bar';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwClamp } from 'adwaita-clinical/layout';
import { AdwActionRow, type __AdwListRowBase as AdwListRowBase } from 'adwaita-clinical/list';
import { AdwNavigationPage, AdwNavigationPageContent, AdwNavigationView } from 'adwaita-clinical/navigation';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import { AdwToast, AdwToastOverlay, type ToastOptions } from 'adwaita-clinical/toast';
import { AdwBottomBar, AdwToolbarView, AdwTopBar } from 'adwaita-clinical/toolbar-view';
import { AdwTooltip } from 'adwaita-clinical/tooltip';
import { AdwViewStack, AdwViewStackPage, AdwViewSwitcher, AdwViewSwitcherBar } from 'adwaita-clinical/view-stack';
import { AdwPreferencesGroup, AdwPreferencesPage } from 'adwaita-clinical/preferences';
import { __observeResize } from 'adwaita-clinical';


const TITLE = $localize`:@@adw.preferences-dialog.title:Preferences`;
const SEARCH = $localize`:@@adw.preferences-dialog.search:Search`;
const SEARCH_PLACEHOLDER = $localize`:@@adw.preferences-dialog.search-placeholder:Search preferences`;
const EMPTY_TITLE = $localize`:@@adw.preferences-dialog.empty-title:No Results Found`;
const EMPTY_DESCRIPTION = $localize`:@@adw.preferences-dialog.empty-description:Try a different search`;
const UNTITLED_PAGE = $localize`:@@adw.preferences-dialog.untitled-page:Untitled page`;

/** "Page → Group" under a search result when the dialog has more than one page. */
function pageAndGroup(page: string, group: string): string {
  return $localize`:@@adw.preferences-dialog.result-location:${page}:PAGE: → ${group}:GROUP:`;
}

/** VIEW_SWITCHER_PAGE_THRESHOLD (110pt a page) and VIEW_SWITCHER_FALLBACK_THRESHOLD (400px). */
const PAGE_THRESHOLD_PX = (110 * 96) / 72;
const FALLBACK_THRESHOLD_PX = 400;
const ROOT_TAG = 'adw-preferences-dialog-root';

/** A row the search found, with where it is. */
interface SearchResult {
  readonly row: AdwListRowBase;
  readonly page: AdwPreferencesPage;
  readonly title: string;
  readonly subtitle: string;
}

/**
 * A subpage of an `adw-preferences-dialog` (adw_preferences_dialog_push_subpage):
 * created when pushed, destroyed when popped. Put a header bar at its top; it
 * gets the back button and the dialog's close button.
 *
 * ```html
 * <ng-template adwPreferencesSubpage="fonts" title="Fonts">
 *   <adw-toolbar-view><adw-header-bar adwTopBar />…</adw-toolbar-view>
 * </ng-template>
 * ```
 */
@Directive({
  selector: 'ng-template[adwPreferencesSubpage]',
  // Header bars in the subpage are declared here, not in the dialog's navigation page: hand them its context.
  providers: [{ provide: ADW_HEADER_BAR_CONTEXT, useFactory: () => inject(AdwPreferencesSubpage).headerBarContext }],
})
export class AdwPreferencesSubpage {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  /** The subpage's tag, for `pushSubpage()`. */
  readonly tag = input.required<string>({ alias: 'adwPreferencesSubpage' });
  /** The subpage's title: its name, and the title its header bar shows. */
  readonly title = input<string>('');

  /** @internal The navigation page the dialog shows it in. */
  readonly __page = signal<AdwNavigationPage | null>(null);

  /** @internal */
  readonly headerBarContext: AdwHeaderBarContext = {
    title: computed(() => this.__page()?.headerBarContext.title?.() ?? this.title()),
    backButton: computed(() => this.__page()?.headerBarContext.backButton?.() ?? null),
    startTitleButtons: computed(() => this.__page()?.headerBarContext.startTitleButtons?.() ?? null),
    endTitleButtons: computed(() => this.__page()?.headerBarContext.endTitleButtons?.() ?? null),
  };
}

/** Links a subpage to the navigation page it is shown in. Internal. */
@Directive({ selector: 'adw-navigation-page[adwSubpageOf]' })
export class AdwSubpageBinding {
  readonly subpage = input.required<AdwPreferencesSubpage>({ alias: 'adwSubpageOf' });

  constructor() {
    const page = inject(AdwNavigationPage);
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
@Directive({ selector: 'adw-view-stack-page[adwHoldsPage]' })
export class AdwHoldsPage {
  readonly page = input.required<AdwPreferencesPage>({ alias: 'adwHoldsPage' });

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
 * A dialog of preferences pages (AdwPreferencesDialog): a view switcher in the
 * header bar chooses the page (a bar at the bottom when the dialog is narrow),
 * an optional search finds rows on every page, subpages slide in over the
 * pages, and toasts show inside it.
 *
 * ```html
 * <adw-preferences-dialog #prefs [(open)]="open" searchEnabled>
 *   <adw-preferences-page name="general" title="General" iconName="cogged-wheel-system-symbolic">
 *     <adw-appearance-settings />
 *     <adw-preferences-group title="Advanced">
 *       <adw-action-row title="Fonts" activatable (activated)="prefs.pushSubpage('fonts')" />
 *     </adw-preferences-group>
 *   </adw-preferences-page>
 *   <adw-preferences-page name="alerts" title="Alerts" iconName="bell-symbolic">…</adw-preferences-page>
 *   <ng-template adwPreferencesSubpage="fonts" title="Fonts">…</ng-template>
 * </adw-preferences-dialog>
 * ```
 *
 * Search (`searchEnabled`): the search button, Ctrl+F (⌘F on Apple systems) or
 * typing a character opens it. It matches row titles, and the subtitles of
 * action rows, case-insensitively; each result names its page and group.
 * Activating a result shows its page and focuses the row; Enter in the search
 * field moves to the first result; Escape closes the search.
 */
@Component({
  selector: 'adw-preferences-dialog',
  exportAs: 'adwPreferencesDialog',
  imports: [
    NgTemplateOutlet,
    AdwHoldsPage,
    AdwDialog,
    AdwDialogContent,
    AdwToastOverlay,
    AdwNavigationView,
    AdwNavigationPage,
    AdwNavigationPageContent,
    AdwSubpageBinding,
    AdwToolbarView,
    AdwTopBar,
    AdwBottomBar,
    AdwHeaderBar,
    AdwHeaderBarStart,
    AdwHeaderBarTitle,
    AdwToggleButton,
    AdwTooltip,
    AdwIcon,
    AdwClamp,
    AdwSearchEntry,
    AdwEntry,
    AdwViewStack,
    AdwViewStackPage,
    AdwViewSwitcher,
    AdwViewSwitcherBar,
    AdwPreferencesPage,
    AdwPreferencesGroup,
    AdwActionRow,
    AdwStatusPage,
  ],
  styleUrl: './preferences-dialog.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'adw-preferences-dialog-declaration', style: 'display: none' },
  template: `
    <adw-dialog [(open)]="open" [title]="title()" [contentWidth]="contentWidth()" [contentHeight]="contentHeight()"
                [canClose]="canClose()" [presentation]="presentation()" sheetClass="preferences"
                (closeAttempt)="closeAttempt.emit()" (closed)="onClosed()">
      <ng-template adwDialogContent>
        <adw-toast-overlay class="adw-preferences-dialog">
          <!-- The pages as written; each is moved into its view stack page while the dialog is open. -->
          <div class="page-pool" hidden><ng-content select="adw-preferences-page" /></div>
          <adw-navigation-view #nav [(navigationStack)]="navigationStack">
            <adw-navigation-page [tag]="rootTag" [title]="title()">
              <adw-toolbar-view #root class="root" (keydown)="onRootKeydown($event)">
                <adw-header-bar adwTopBar centeringPolicy="strict">
                  @if (searchEnabled()) {
                    <button adw-toggle-button adwHeaderBarStart class="search-button" [(active)]="searchActive"
                            [attr.aria-label]="searchLabel" [adwTooltip]="searchLabel">
                      <adw-icon name="edit-find-symbolic" />
                    </button>
                  }
                  @if (searchActive()) {
                    <adw-clamp adwHeaderBarTitle class="search" [maximumSize]="400" [tighteningThreshold]="300">
                      <adw-search-entry (searchChanged)="query.set($event)" (stopSearch)="searchActive.set(false)">
                        <input adw-entry type="search" [attr.aria-label]="searchPlaceholder"
                               [placeholder]="searchPlaceholder" (keydown.enter)="focusFirstResult($event)" />
                      </adw-search-entry>
                    </adw-clamp>
                  } @else if (showTopSwitcher()) {
                    <adw-view-switcher adwHeaderBarTitle [stack]="stack" policy="wide" [attr.aria-label]="title()" />
                  }
                </adw-header-bar>
                <adw-toolbar-view class="pages" [hidden]="searchActive()">
                  <adw-view-stack #stack [(activePage)]="visiblePageName" [hhomogeneous]="false" [vhomogeneous]="false">
                    @for (page of pages(); track page; let i = $index) {
                      <adw-view-stack-page [adwHoldsPage]="page" [name]="pageName(page, i)" [title]="page.title()"
                                           [iconName]="page.iconName()" />
                    }
                  </adw-view-stack>
                  <adw-view-switcher-bar adwBottomBar [stack]="stack" [reveal]="narrow()" [attr.aria-label]="title()" />
                </adw-toolbar-view>
                @if (searchActive()) {
                  @if (results().length) {
                    <adw-preferences-page class="search-results">
                      <adw-preferences-group>
                        @for (result of results(); track result.row) {
                          <adw-action-row activatable [title]="result.title" [subtitle]="result.subtitle"
                                          (activated)="activateResult(result)" />
                        }
                      </adw-preferences-group>
                    </adw-preferences-page>
                  } @else {
                    <adw-status-page class="no-results" iconName="edit-find-symbolic" [title]="emptyTitle"
                                     [description]="emptyDescription" />
                  }
                }
              </adw-toolbar-view>
            </adw-navigation-page>
            @for (subpage of subpages(); track subpage) {
              <adw-navigation-page [adwSubpageOf]="subpage" [tag]="subpage.tag()" [title]="subpage.title()">
                <ng-template adwNavigationPageContent>
                  <ng-container [ngTemplateOutlet]="subpage.template" />
                </ng-template>
              </adw-navigation-page>
            }
          </adw-navigation-view>
        </adw-toast-overlay>
      </ng-template>
    </adw-dialog>
  `,
})
export class AdwPreferencesDialog {
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  protected readonly rootTag = ROOT_TAG;
  protected readonly searchLabel = SEARCH;
  protected readonly searchPlaceholder = SEARCH_PLACEHOLDER;
  protected readonly emptyTitle = EMPTY_TITLE;
  protected readonly emptyDescription = EMPTY_DESCRIPTION;

  /** Whether the dialog is shown. */
  readonly open = model(false);
  /** The dialog's title (AdwDialog:title), shown when there is no view switcher. Default "Preferences". */
  readonly title = input<string>(TITLE);
  /** Show the search button and let typing or Ctrl+F search (AdwPreferencesDialog:search-enabled). */
  readonly searchEnabled = input(false, { transform: booleanAttribute });
  /** Name of the shown page; the first page when unset (AdwPreferencesDialog:visible-page-name). */
  readonly visiblePageName = model<string | null>(null);
  /** Width the dialog asks for (AdwDialog:content-width); 640 as libadwaita sets it. */
  readonly contentWidth = input(640, { transform: numberAttribute });
  /** Height the dialog asks for (AdwDialog:content-height); its content's height when unset. */
  readonly contentHeight = input<number | undefined, unknown>(undefined, {
    transform: (v: unknown) => (v === undefined || v === null || v === '' ? undefined : numberAttribute(v)),
  });
  /** Escape, the dimming and the close button close it (AdwDialog:can-close). */
  readonly canClose = input(true, { transform: booleanAttribute });
  /** `auto` (a bottom sheet when the window is narrow), `floating` or `bottom-sheet`. */
  readonly presentation = input<'auto' | 'floating' | 'bottom-sheet'>('auto');
  /** Escape or the dimming were used while `canClose` is false. */
  readonly closeAttempt = output<void>();
  /** The dialog closed. */
  readonly closed = output<void>();

  /** The pages, in order. */
  readonly pages = contentChildren(AdwPreferencesPage);
  /** The subpages that can be pushed. */
  protected readonly subpages = contentChildren(AdwPreferencesSubpage);

  /** Whether the search is shown (the search button's state). */
  readonly searchActive = signal(false);
  protected readonly query = signal('');
  /** Subpage tags, root first; empty: no subpage. */
  protected readonly navigationStack = signal<readonly string[]>([]);

  private readonly nav = viewChild<AdwNavigationView>('nav');
  private readonly overlay = viewChild(AdwToastOverlay);
  private readonly root = viewChild('root', { read: ElementRef });
  private readonly resultRows = viewChildren(AdwActionRow);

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
        .filter((row) => row.list instanceof AdwPreferencesGroup && isShown(row.element, page.el))
        .sort((a, b) => (a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      for (const row of rows) {
        const text = row.searchText();
        const matches =
          text.title.toLocaleLowerCase().includes(terms) || (!!text.subtitle && text.subtitle.toLocaleLowerCase().includes(terms));
        if (!matches) continue;
        found.push({ row, page, title: text.title, subtitle: location(row.list as AdwPreferencesGroup, page, pages.length) });
      }
    }
    return found;
  });

  constructor() {
    const destroyRef = inject(DestroyRef);

    // Measure the dialog's width for the view switcher (AdwBreakpointBin).
    let observer: ResizeObserver | null = null;
    let observed: HTMLElement | null = null;
    afterRenderEffect(() => {
      const el = (this.root()?.nativeElement as HTMLElement | undefined) ?? null;
      if (el === observed) return;
      observer?.disconnect();
      observed = el;
      if (!el || typeof ResizeObserver === 'undefined') return;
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
  addToast(toast: ToastOptions | AdwToast): AdwToast | null {
    const overlay = this.overlay();
    if (!overlay) return null;
    const created = toast instanceof AdwToast ? toast : new AdwToast(toast);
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

  protected pageName(page: AdwPreferencesPage, index: number): string {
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
    const primary = isApple(this.document) ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
    if (primary && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'f') {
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
    if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1 || event.key === ' ') return;
    const target = event.target as HTMLElement | null;
    if (target && isEditable(target)) return;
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
    return root?.querySelector<HTMLInputElement>('.adw-header-bar .search input') ?? null;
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
function location(group: AdwPreferencesGroup, page: AdwPreferencesPage, pageCount: number): string {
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

function isEditable(el: HTMLElement): boolean {
  return el.isContentEditable || el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;
}

function insertText(field: HTMLInputElement, text: string): void {
  const end = field.selectionEnd ?? field.value.length;
  field.setRangeText(text, field.selectionStart ?? end, end, 'end');
  field.dispatchEvent(new Event('input', { bubbles: true }));
}

/** As AdwShortcutLabel: Ctrl is ⌘ on Apple systems. */
function isApple(document: Document): boolean {
  return /Mac|iPhone|iPad/.test(document.defaultView?.navigator?.platform ?? '');
}
