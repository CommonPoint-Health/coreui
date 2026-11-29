// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-navigation-split-view.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  forwardRef,
  inject,
  input,
  signal,
  untracked,
  type Signal,
  output,
} from '@angular/core';
import { Directionality } from '@angular/cdk/bidi';
import { BreakpointService, __loadStyles, __twoWay } from 'adwaita-clinical';
import { ADW_NAVIGATION_HOST, AdwNavigationPage, type AdwNavigationHost, type NavigationPageState } from './navigation-page';
import { NavigationTransitions } from './navigation-view';
import {
  ADW_SPLIT_VIEW,
  __AdwSplitViewSidebar,
  AdwSplitHandle,
  AdwSplitContent,
  AdwSplitSidebar,
  sidebarWidth,
  type AdwSplitViewHost,
} from './split-view-base';
import { __AdwNavigationStyles } from './navigation-styles';
import { __AdwSidebarStyles } from 'adwaita-clinical/sidebar';

/**
 * A sidebar and content side by side that becomes a navigation view when
 * collapsed (AdwNavigationSplitView). Both panes are `adw-navigation-page`s.
 *
 * ```html
 * <adw-navigation-split-view collapseAt="max-width: 400sp" [(showContent)]="showContent">
 *   <adw-navigation-page adwSplitSidebar title="Patients">
 *     <adw-sidebar aria-label="Patients" (activated)="showContent.set(true)">…</adw-sidebar>
 *   </adw-navigation-page>
 *   <adw-navigation-page adwSplitContent title="Chart">…</adw-navigation-page>
 * </adw-navigation-split-view>
 * ```
 *
 * Wide, the sidebar takes `sidebarWidthFraction` of the width, between
 * `minSidebarWidth` and `maxSidebarWidth` (sp, which follow the text size).
 * Collapsed (`collapsed`, or while the `collapseAt` breakpoint condition
 * matches) only one pane shows: the content slides in over the sidebar when
 * `showContent` turns true, and its back button, Escape or Alt+Left bring the
 * sidebar back. Panes get libadwaita's `.sidebar-pane` / `.content-pane` hooks.
 * With `resizable` the user can drag the sidebar's edge (or focus it and use
 * the arrow keys) to set `sidebarWidth`, within the min / max widths.
 */
@Component({
  selector: 'adw-navigation-split-view',
  exportAs: 'adwNavigationSplitView',
  template: `
    <ng-content select="[adwSplitSidebar]" />
    <ng-content select="[adwSplitContent]" />
    @if (resizable() && !isCollapsed() && sidebarShown()) {
      <div adwSplitHandle><div class="handle-line"></div></div>
    }
  `,
  imports: [AdwSplitHandle],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: ADW_NAVIGATION_HOST, useExisting: forwardRef(() => AdwNavigationSplitView) },
    { provide: ADW_SPLIT_VIEW, useExisting: forwardRef(() => AdwNavigationSplitView) },
  ],
  host: {
    class: 'adw-navigation-split-view',
    '[class.collapsed]': 'isCollapsed()',
    '[class.sidebar-end]': 'sidebarPosition() === "end"',
    '[class.transition-running]': 'transitions.current() !== null',
    '[class.swiping]': 'transitions.swipe() !== null',
    '[class.swipe-settling]': 'transitions.swipe()?.settling',
    '[style.--ac-swipe-progress]': 'transitions.swipe()?.progress ?? null',
    '[style.--ac-sidebar-width]': 'width()',
    '[class.resizable]': 'resizable()',
    '[class.resizing]': 'resizing()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class AdwNavigationSplitView extends __AdwSplitViewSidebar implements AdwNavigationHost, AdwSplitViewHost {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwSidebarStyles, __AdwNavigationStyles);
  private readonly breakpoints = inject(BreakpointService);
  private readonly dir = inject(Directionality);
  protected readonly transitions = new NavigationTransitions();

  /** Show one pane at a time (AdwNavigationSplitView:collapsed). */
  readonly collapsed = input(false, { transform: booleanAttribute });
  /** Collapsed: whether the content is shown instead of the sidebar (AdwNavigationSplitView:show-content). */
  readonly showContent = input(false, { transform: booleanAttribute });
  readonly showContentChange = output<boolean>();
  /** Current `showContent`: follows the input; `set()` changes it from code and emits `showContentChange`. */
  readonly showContentState = __twoWay(this.showContent, this.showContentChange);
  /** Slide between the panes when collapsed. Off with reduced motion. */
  readonly animateTransitions = input(true, { transform: booleanAttribute });

  private readonly sidebarPage = contentChild(AdwSplitSidebar, { read: AdwNavigationPage });
  private readonly contentPage = contentChild(AdwSplitContent, { read: AdwNavigationPage });
  private readonly sidebarPane = contentChild(AdwSplitSidebar);
  /** @internal */
  readonly sidebarEl = computed(() => this.sidebarPane()?.el);

  private readonly matchesCollapse = computed<Signal<boolean> | null>(() => {
    const condition = this.collapseAt();
    return condition ? this.breakpoints.matches(condition) : null;
  });

  /** Whether the view is collapsed now: `collapsed`, or the `collapseAt` condition. */
  readonly isCollapsed = computed(() => this.collapsed() || (this.matchesCollapse()?.() ?? false));
  /** @internal */
  readonly overlay = false;
  /** @internal The sidebar is shown: always side by side, else while the content is not. */
  readonly sidebarShown = computed(() => !this.isCollapsed() || !this.showContentState());

  protected readonly width = computed(() =>
    sidebarWidth(
      this.minSidebarWidth(),
      this.maxSidebarWidth(),
      this.sidebarWidthFraction(),
      this.resizable() ? this.sidebarWidth() : null,
    ),
  );
  /** @internal */
  readonly resizing = signal(false);
  /** @internal */
  readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private wasShowing: boolean | null = null;

  constructor() {
    super();
    // Collapsed: swipe back from the content to the sidebar, as in a navigation view.
    this.transitions.enableSwipeBack(
      this.el,
      () => {
        const content = this.contentPage();
        const sidebar = this.sidebarPage();
        return content && sidebar && this.canGoBack(content) && content.canPop() ? { moving: content, below: sidebar } : null;
      },
      () => this.showContentState.set(false),
    );

    // Collapsed: showing / hiding the content is a push / pop.
    effect(() => {
      const show = this.showContentState();
      const collapsed = this.isCollapsed();
      const sidebar = this.sidebarPage();
      const content = this.contentPage();
      untracked(() => {
        const previous = this.wasShowing;
        this.wasShowing = show;
        if (previous === null || previous === show || !collapsed || !sidebar || !content) return;
        const [from, to] = show ? [sidebar, content] : [content, sidebar];
        const swiped = !show && this.transitions.takeSwipePop();
        this.transitions.start(show ? 'push' : 'pop', from, to, !swiped && this.animateTransitions());
      });
    });
  }

  // AdwNavigationHost

  canGoBack(page: AdwNavigationPage): boolean {
    return this.isCollapsed() && this.showContentState() && page === this.contentPage();
  }

  goBack(page: AdwNavigationPage): void {
    if (this.canGoBack(page)) this.showContentState.set(false);
  }

  backTitle(page: AdwNavigationPage): string {
    return page === this.contentPage() ? (this.sidebarPage()?.title() ?? '') : '';
  }

  pageState(page: AdwNavigationPage): NavigationPageState {
    if (!this.isCollapsed()) return 'shown';
    const visible = this.showContentState() ? this.contentPage() : this.sidebarPage();
    return this.transitions.stateOf(page, visible === page);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const content = this.contentPage();
    if (!content || !this.canGoBack(content) || event.defaultPrevented || !content.canPop()) return;
    const rtl = this.dir.value === 'rtl';
    const plain = !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
    const altOnly = event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
    if (
      (plain && (event.key === 'Escape' || event.key === 'BrowserBack')) ||
      (altOnly && event.key === (rtl ? 'ArrowRight' : 'ArrowLeft'))
    ) {
      event.preventDefault();
      event.stopPropagation();
      this.showContentState.set(false);
    }
  }
}
