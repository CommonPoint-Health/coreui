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
import { BreakpointService, __loadStyles, __twoWay } from 'commonpoint-health-coreui';
import { CPUI_NAVIGATION_HOST, CpuiNavigationPage, type CpuiNavigationHost, type NavigationPageState } from './navigation-page';
import { NavigationTransitions } from './navigation-view';
import {
  CPUI_SPLIT_VIEW,
  __CpuiSplitViewSidebar,
  CpuiSplitHandle,
  CpuiSplitContent,
  CpuiSplitSidebar,
  sidebarWidth,
  type CpuiSplitViewHost,
} from './split-view-base';
import { __CpuiNavigationStyles } from './navigation-styles';
import { __CpuiSidebarStyles } from 'commonpoint-health-coreui/sidebar';

/**
 * A sidebar and content side by side that becomes a navigation view when
 * collapsed (CpuiNavigationSplitView). Both panes are `cpui-navigation-page`s.
 *
 * ```html
 * <cpui-navigation-split-view collapseAt="max-width: 400sp" [(showContent)]="showContent">
 *   <cpui-navigation-page cpuiSplitSidebar title="Patients">
 *     <cpui-sidebar aria-label="Patients" (activated)="showContent.set(true)">…</cpui-sidebar>
 *   </cpui-navigation-page>
 *   <cpui-navigation-page cpuiSplitContent title="Chart">…</cpui-navigation-page>
 * </cpui-navigation-split-view>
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
  selector: 'cpui-navigation-split-view',
  exportAs: 'cpuiNavigationSplitView',
  template: `
    <ng-content select="[cpuiSplitSidebar]" />
    <ng-content select="[cpuiSplitContent]" />
    @if (resizable() && !isCollapsed() && sidebarShown()) {
      <div cpuiSplitHandle><div class="handle-line"></div></div>
    }
  `,
  imports: [CpuiSplitHandle],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: CPUI_NAVIGATION_HOST, useExisting: forwardRef(() => CpuiNavigationSplitView) },
    { provide: CPUI_SPLIT_VIEW, useExisting: forwardRef(() => CpuiNavigationSplitView) },
  ],
  host: {
    class: 'cpui-navigation-split-view',
    '[class.collapsed]': 'isCollapsed()',
    '[class.sidebar-end]': 'sidebarPosition() === "end"',
    '[class.transition-running]': 'transitions.current() !== null',
    '[class.swiping]': 'transitions.swipe() !== null',
    '[class.swipe-settling]': 'transitions.swipe()?.settling',
    '[style.--cpui-swipe-progress]': 'transitions.swipe()?.progress ?? null',
    '[style.--cpui-sidebar-width]': 'width()',
    '[class.resizable]': 'resizable()',
    '[class.resizing]': 'resizing()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class CpuiNavigationSplitView extends __CpuiSplitViewSidebar implements CpuiNavigationHost, CpuiSplitViewHost {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiSidebarStyles, __CpuiNavigationStyles);
  private readonly breakpoints = inject(BreakpointService);
  private readonly dir = inject(Directionality);
  protected readonly transitions = new NavigationTransitions();

  /** Show one pane at a time (CpuiNavigationSplitView:collapsed). */
  readonly collapsed = input(false, { transform: booleanAttribute });
  /** Collapsed: whether the content is shown instead of the sidebar (CpuiNavigationSplitView:show-content). */
  readonly showContent = input(false, { transform: booleanAttribute });
  readonly showContentChange = output<boolean>();
  /** Current `showContent`: follows the input; `set()` changes it from code and emits `showContentChange`. */
  readonly showContentState = __twoWay(this.showContent, this.showContentChange);
  /** Slide between the panes when collapsed. Off with reduced motion. */
  readonly animateTransitions = input(true, { transform: booleanAttribute });

  private readonly sidebarPage = contentChild(CpuiSplitSidebar, { read: CpuiNavigationPage });
  private readonly contentPage = contentChild(CpuiSplitContent, { read: CpuiNavigationPage });
  private readonly sidebarPane = contentChild(CpuiSplitSidebar);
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

  // CpuiNavigationHost

  canGoBack(page: CpuiNavigationPage): boolean {
    return this.isCollapsed() && this.showContentState() && page === this.contentPage();
  }

  goBack(page: CpuiNavigationPage): void {
    if (this.canGoBack(page)) this.showContentState.set(false);
  }

  backTitle(page: CpuiNavigationPage): string {
    return page === this.contentPage() ? (this.sidebarPage()?.title() ?? '') : '';
  }

  pageState(page: CpuiNavigationPage): NavigationPageState {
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
