// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-overlay-split-view.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  PLATFORM_ID,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  untracked,
  type Signal,
  output,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Directionality } from '@angular/cdk/bidi';
import { InteractivityChecker } from '@angular/cdk/a11y';
import {
  __SWIPE_BORDER as SWIPE_BORDER,
  __attachSwipeTracker as attachSwipeTracker,
  __scrollsAlong as scrollsAlong,
} from 'adwaita-clinical/swipe';
import { BreakpointService, __loadStyles, __twoWay } from 'adwaita-clinical';
import { firstFocusable } from './navigation-page';
import {
  ADW_SPLIT_VIEW,
  AdwSplitHandle,
  AdwSplitSidebar,
  sidebarWidth,
  type AdwSplitViewHost,
  type SidebarPosition,
} from './split-view-base';
import { __AdwNavigationStyles } from './navigation-styles';
import { __AdwSidebarStyles } from 'adwaita-clinical/sidebar';

/**
 * A sidebar beside the content that slides over it when collapsed
 * (AdwOverlaySplitView), e.g. a filter or outline panel that can be hidden.
 *
 * ```html
 * <adw-overlay-split-view collapseAt="max-width: 400sp" [(showSidebar)]="showSidebar">
 *   <nav adwSplitSidebar aria-label="Sections">…</nav>
 *   <main adwSplitContent>
 *     <button adw-button (click)="showSidebar.set(!showSidebar())">Show Sidebar</button> …
 *   </main>
 * </adw-overlay-split-view>
 * ```
 *
 * Side by side the sidebar (`.sidebar-pane`) can be hidden with `showSidebar`.
 * Collapsed (`collapsed`, or while the `collapseAt` condition matches) it slides
 * over the content (`.overlay-pane`) behind which the content is dimmed and
 * inert; a click on the content or Escape hides it and focus returns to where
 * it was. Collapsing hides the sidebar and expanding shows it, unless
 * `pinSidebar` (adw_overlay_split_view_set_collapsed). With `resizable` the
 * user can drag the shown sidebar's edge side by side (or focus it and use the
 * arrow keys) to set `sidebarWidth`, within the min / max widths.
 */
@Component({
  selector: 'adw-overlay-split-view',
  exportAs: 'adwOverlaySplitView',
  template: `
    <ng-content select="[adwSplitSidebar]" />
    <ng-content select="[adwSplitContent]" />
    @if (resizable() && !isCollapsed() && sidebarShown()) {
      <div adwSplitHandle><div class="handle-line"></div></div>
    }
    <div class="shield" aria-hidden="true" (click)="showSidebarState.set(false)"></div>
  `,
  imports: [AdwSplitHandle],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: ADW_SPLIT_VIEW, useExisting: forwardRef(() => AdwOverlaySplitView) }],
  host: {
    class: 'adw-overlay-split-view',
    '[class.collapsed]': 'isCollapsed()',
    '[class.show-sidebar]': 'showSidebarState()',
    '[class.sidebar-end]': 'sidebarPosition() === "end"',
    '[style.--ac-sidebar-width]': 'width()',
    '[class.resizable]': 'resizable()',
    '[class.resizing]': 'resizing()',
    '[class.swiping]': 'swipeProgress() !== null',
    '[style.--ac-show-progress]': 'swipeProgress()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class AdwOverlaySplitView implements AdwSplitViewHost {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwSidebarStyles, __AdwNavigationStyles);
  private readonly interactivity = inject(InteractivityChecker);
  private readonly breakpoints = inject(BreakpointService);
  private readonly injector = inject(Injector);
  private readonly document = inject(DOCUMENT);

  /** The sidebar overlays the content (AdwOverlaySplitView:collapsed). */
  readonly collapsed = input(false, { transform: booleanAttribute });
  /** Collapse while this libadwaita breakpoint condition matches, e.g. `max-width: 400sp`. */
  readonly collapseAt = input<string | null>(null);
  /** Whether the sidebar is shown (AdwOverlaySplitView:show-sidebar). */
  readonly showSidebar = input(true, { transform: booleanAttribute });
  readonly showSidebarChange = output<boolean>();
  /** Current `showSidebar`: follows the input; `set()` changes it from code and emits `showSidebarChange`. */
  readonly showSidebarState = __twoWay(this.showSidebar, this.showSidebarChange);
  /** Keep `showSidebar` when collapsing or expanding (AdwOverlaySplitView:pin-sidebar). */
  readonly pinSidebar = input(false, { transform: booleanAttribute });
  /** The sidebar's side (AdwOverlaySplitView:sidebar-position). */
  readonly sidebarPosition = input<SidebarPosition>('start');
  /** Minimum sidebar width in sp (AdwOverlaySplitView:min-sidebar-width). */
  readonly minSidebarWidth = input(180, { transform: numberAttribute });
  /** Maximum sidebar width in sp (AdwOverlaySplitView:max-sidebar-width). */
  readonly maxSidebarWidth = input(280, { transform: numberAttribute });
  /** Preferred sidebar width as a fraction of the view (AdwOverlaySplitView:sidebar-width-fraction). */
  readonly sidebarWidthFraction = input(0.25, { transform: numberAttribute });
  /**
   * Side by side, the user can resize the sidebar by dragging its edge or with
   * the keyboard (not in libadwaita; decision 0049). Off by default.
   */
  readonly resizable = input(false, { transform: booleanAttribute });
  /**
   * The sidebar width the user set, sp, kept between `minSidebarWidth` and
   * `maxSidebarWidth`; null (default) follows `sidebarWidthFraction`. Only
   * used while `resizable`; bind it to save the width.
   */
  readonly sidebarWidth = model<number | null>(null);

  /** Collapsed: an edge swipe on touch screens shows the sidebar (AdwOverlaySplitView:enable-show-gesture). */
  readonly enableShowGesture = input(true, { transform: booleanAttribute });
  /** Collapsed: a swipe on the sidebar hides it (AdwOverlaySplitView:enable-hide-gesture). */
  readonly enableHideGesture = input(true, { transform: booleanAttribute });

  private readonly sidebar = contentChild(AdwSplitSidebar);
  /** @internal */
  readonly sidebarEl = computed(() => this.sidebar()?.el);
  private readonly dir = inject(Directionality);
  /** How far the sidebar is shown while swiped, 0–1 (show_progress); null when not swiping. */
  protected readonly swipeProgress = signal<number | null>(null);

  private readonly matchesCollapse = computed<Signal<boolean> | null>(() => {
    const condition = this.collapseAt();
    return condition ? this.breakpoints.matches(condition) : null;
  });

  /** Whether the view is collapsed now: `collapsed`, or the `collapseAt` condition. */
  readonly isCollapsed = computed(() => this.collapsed() || (this.matchesCollapse()?.() ?? false));
  /** @internal */
  readonly sidebarShown = computed(() => this.showSidebarState());
  /** @internal */
  readonly overlay = true;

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

  private wasCollapsed: boolean | null = null;
  private wasShown: boolean | null = null;
  private returnFocus: HTMLElement | null = null;

  constructor() {
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      inject(DestroyRef).onDestroy(this.enableSwipes());
    }

    // Collapsing hides the sidebar, expanding shows it, unless pinned.
    effect(() => {
      const collapsed = this.isCollapsed();
      untracked(() => {
        if (this.wasCollapsed !== null && this.wasCollapsed !== collapsed && !this.pinSidebar()) {
          this.showSidebarState.set(!collapsed);
        }
        this.wasCollapsed = collapsed;
      });
    });

    // Collapsed: focus into the sidebar when it slides in, back when it leaves.
    effect(() => {
      const shown = this.showSidebarState();
      const collapsed = this.isCollapsed();
      untracked(() => {
        const previous = this.wasShown;
        this.wasShown = shown;
        if (previous === null || previous === shown || !collapsed) return;
        const sidebar = this.sidebar()?.el;
        if (!sidebar) return;
        if (shown) {
          this.returnFocus = this.document.activeElement as HTMLElement | null;
          afterNextRender(() => firstFocusable(sidebar, this.interactivity).focus({ preventScroll: true }), { injector: this.injector });
        } else {
          const target = this.returnFocus;
          this.returnFocus = null;
          const active = this.document.activeElement;
          if (target?.isConnected && (!active || active === this.document.body || sidebar.contains(active))) {
            afterNextRender(() => target.focus({ preventScroll: true }), { injector: this.injector });
          }
        }
      });
    });
  }

  /**
   * adw-overlay-split-view.c swipes (touch only, collapsed only): from a 32px
   * strip at the sidebar's edge to show it, on the sidebar to hide it. The
   * sidebar follows the finger through `--ac-show-progress`; on release the
   * normal show / hide transition continues from there.
   */
  private enableSwipes(): () => void {
    const rtl = () => this.dir.value === 'rtl';
    const atStart = () => this.sidebarPosition() === 'start';
    const sidebarWidth = () => this.sidebar()?.el.offsetWidth ?? 0;
    const progress = () => this.swipeProgress() ?? (this.showSidebarState() ? 1 : 0);
    return attachSwipeTracker(this.el, {
      orientation: 'horizontal',
      // Opening moves toward the content: rightwards for a sidebar on the left.
      reversed: () => atStart() !== rtl(),
      distance: sidebarWidth,
      snapPoints: () => [0, 1],
      progress,
      cancelProgress: () => Math.round(progress()),
      canStart: (direction, target, start) => {
        if (!this.isCollapsed() || !this.sidebar()) return false;
        const shown = this.showSidebarState();
        if (shown ? !this.enableHideGesture() || direction !== -1 : !this.enableShowGesture() || direction !== 1) {
          return false;
        }
        // get_swipe_area: the sidebar's visible width, at least the 32px edge strip.
        const box = this.el.getBoundingClientRect();
        const area = Math.max(sidebarWidth() * (shown ? 1 : 0), SWIPE_BORDER);
        const onLeft = atStart() !== rtl();
        const inArea = onLeft ? start.x - box.left < area : box.right - start.x < area;
        const fingerToward = (onLeft ? 1 : -1) * direction;
        return inArea && !scrollsAlong(target, this.el, 'x', fingerToward);
      },
      begin: () => this.swipeProgress.set(this.showSidebarState() ? 1 : 0),
      update: (p) => this.swipeProgress.set(Math.min(1, Math.max(0, p))),
      end: (_velocity, to) => {
        this.swipeProgress.set(null);
        this.showSidebarState.set(to > 0.5);
      },
    });
  }

  protected onKeydown(event: KeyboardEvent): void {
    // adw-overlay-split-view.c escape_shortcut_cb: only while the sidebar overlays the content.
    if (event.key !== 'Escape' || event.defaultPrevented || !this.isCollapsed() || !this.showSidebarState()) return;
    event.preventDefault();
    event.stopPropagation();
    this.showSidebarState.set(false);
  }
}
