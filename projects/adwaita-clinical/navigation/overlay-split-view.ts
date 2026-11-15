// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-overlay-split-view.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  Injector,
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
  untracked,
  type Signal,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { BreakpointService } from 'adwaita-clinical';
import { firstFocusable } from './navigation-page';
import {
  ADW_SPLIT_VIEW,
  AdwSplitSidebar,
  sidebarWidth,
  type AdwSplitViewHost,
  type SidebarPosition,
} from './split-view-base';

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
 * `pinSidebar` (adw_overlay_split_view_set_collapsed).
 */
@Component({
  selector: 'adw-overlay-split-view',
  exportAs: 'adwOverlaySplitView',
  template: `
    <ng-content select="[adwSplitSidebar]" />
    <ng-content select="[adwSplitContent]" />
    <div class="shield" aria-hidden="true" (click)="showSidebar.set(false)"></div>
  `,
  styleUrls: ['../sidebar/sidebar.scss', './navigation.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: ADW_SPLIT_VIEW, useExisting: forwardRef(() => AdwOverlaySplitView) }],
  host: {
    class: 'adw-overlay-split-view',
    '[class.collapsed]': 'isCollapsed()',
    '[class.show-sidebar]': 'showSidebar()',
    '[class.sidebar-end]': 'sidebarPosition() === "end"',
    '[style.--ac-sidebar-width]': 'width()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class AdwOverlaySplitView implements AdwSplitViewHost {
  private readonly breakpoints = inject(BreakpointService);
  private readonly injector = inject(Injector);
  private readonly document = inject(DOCUMENT);

  /** The sidebar overlays the content (AdwOverlaySplitView:collapsed). */
  readonly collapsed = input(false, { transform: booleanAttribute });
  /** Collapse while this libadwaita breakpoint condition matches, e.g. `max-width: 400sp`. */
  readonly collapseAt = input<string | null>(null);
  /** Whether the sidebar is shown (AdwOverlaySplitView:show-sidebar). */
  readonly showSidebar = model(true);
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

  private readonly sidebar = contentChild(AdwSplitSidebar);

  private readonly matchesCollapse = computed<Signal<boolean> | null>(() => {
    const condition = this.collapseAt();
    return condition ? this.breakpoints.matches(condition) : null;
  });

  /** Whether the view is collapsed now: `collapsed`, or the `collapseAt` condition. */
  readonly isCollapsed = computed(() => this.collapsed() || (this.matchesCollapse()?.() ?? false));
  /** @internal */
  readonly sidebarShown = computed(() => this.showSidebar());
  /** @internal */
  readonly overlay = true;

  protected readonly width = computed(() =>
    sidebarWidth(this.minSidebarWidth(), this.maxSidebarWidth(), this.sidebarWidthFraction()),
  );

  private wasCollapsed: boolean | null = null;
  private wasShown: boolean | null = null;
  private returnFocus: HTMLElement | null = null;

  constructor() {
    // Collapsing hides the sidebar, expanding shows it, unless pinned.
    effect(() => {
      const collapsed = this.isCollapsed();
      untracked(() => {
        if (this.wasCollapsed !== null && this.wasCollapsed !== collapsed && !this.pinSidebar()) {
          this.showSidebar.set(!collapsed);
        }
        this.wasCollapsed = collapsed;
      });
    });

    // Collapsed: focus into the sidebar when it slides in, back when it leaves.
    effect(() => {
      const shown = this.showSidebar();
      const collapsed = this.isCollapsed();
      untracked(() => {
        const previous = this.wasShown;
        this.wasShown = shown;
        if (previous === null || previous === shown || !collapsed) return;
        const sidebar = this.sidebar()?.el;
        if (!sidebar) return;
        if (shown) {
          this.returnFocus = this.document.activeElement as HTMLElement | null;
          afterNextRender(() => firstFocusable(sidebar).focus({ preventScroll: true }), { injector: this.injector });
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

  protected onKeydown(event: KeyboardEvent): void {
    // adw-overlay-split-view.c escape_shortcut_cb: only while the sidebar overlays the content.
    if (event.key !== 'Escape' || event.defaultPrevented || !this.isCollapsed() || !this.showSidebar()) return;
    event.preventDefault();
    event.stopPropagation();
    this.showSidebar.set(false);
  }
}
