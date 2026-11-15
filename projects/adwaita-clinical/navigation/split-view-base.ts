// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-navigation-split-view.c and adw-overlay-split-view.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { Directive, ElementRef, InjectionToken, computed, inject, signal, type Signal } from '@angular/core';

/** Which side the sidebar is on: `start` (left in LTR) or `end` (AdwNavigationSplitView:sidebar-position). */
export type SidebarPosition = 'start' | 'end';

/** What a split view shares with its panes. Internal. */
export interface AdwSplitViewHost {
  readonly isCollapsed: Signal<boolean>;
  readonly sidebarPosition: Signal<SidebarPosition>;
  /** Whether the sidebar is shown (always true for the navigation split view when not collapsed). */
  readonly sidebarShown: Signal<boolean>;
  /** An overlay split view: the collapsed sidebar slides over the content. */
  readonly overlay: boolean;
}

/** The split view around a pane. Internal. */
export const ADW_SPLIT_VIEW = new InjectionToken<AdwSplitViewHost>('ADW_SPLIT_VIEW');

/**
 * What a widget in a split view pane can read, e.g. a header bar: GTK's header
 * bar hides window buttons on the panes' inner side (there are none on the
 * web) and the overlay split view's sidebar toggle depends on these. Internal.
 */
export interface AdwSplitViewPane {
  readonly pane: 'sidebar' | 'content';
  readonly collapsed: Signal<boolean>;
  readonly sidebarPosition: Signal<SidebarPosition>;
  readonly sidebarShown: Signal<boolean>;
}

/** The split view pane a widget is in. Internal. */
export const ADW_SPLIT_VIEW_PANE = new InjectionToken<AdwSplitViewPane>('ADW_SPLIT_VIEW_PANE');

function pane(kind: 'sidebar' | 'content'): AdwSplitViewPane {
  const host = inject(ADW_SPLIT_VIEW, { optional: true });
  return {
    pane: kind,
    collapsed: host?.isCollapsed ?? signal(false).asReadonly(),
    sidebarPosition: host?.sidebarPosition ?? signal<SidebarPosition>('start').asReadonly(),
    sidebarShown: host?.sidebarShown ?? signal(true).asReadonly(),
  };
}

/**
 * Marks the sidebar of a split view (AdwNavigationSplitView:sidebar,
 * AdwOverlaySplitView:sidebar) and gives it libadwaita's pane classes.
 */
@Directive({
  selector: '[adwSplitSidebar]',
  providers: [{ provide: ADW_SPLIT_VIEW_PANE, useFactory: () => pane('sidebar') }],
  host: {
    class: 'adw-split-sidebar',
    '[class.sidebar-pane]': '!collapsed()',
    '[class.overlay-pane]': 'overlay && collapsed()',
    '[class.end]': 'end()',
    '[attr.inert]': 'overlay && !shown() ? "" : null',
  },
})
export class AdwSplitSidebar {
  private readonly host = inject(ADW_SPLIT_VIEW, { optional: true });
  /** @internal */
  readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly overlay = this.host?.overlay ?? false;
  protected readonly collapsed = computed(() => this.host?.isCollapsed() ?? false);
  protected readonly shown = computed(() => this.host?.sidebarShown() ?? true);
  // .end only while side by side in the navigation split view; the overlay one keeps it.
  protected readonly end = computed(
    () => this.host?.sidebarPosition() === 'end' && (this.overlay || !this.collapsed()),
  );
}

/** Marks the content of a split view (AdwNavigationSplitView:content, AdwOverlaySplitView:content). */
@Directive({
  selector: '[adwSplitContent]',
  providers: [{ provide: ADW_SPLIT_VIEW_PANE, useFactory: () => pane('content') }],
  host: {
    class: 'adw-split-content',
    '[class.content-pane]': '!collapsed()',
    // The sidebar overlays it: dimmed and out of reach, as behind a modal.
    '[attr.inert]': 'overlay && collapsed() && shown() ? "" : null',
  },
})
export class AdwSplitContent {
  private readonly host = inject(ADW_SPLIT_VIEW, { optional: true });
  /** @internal */
  readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly overlay = this.host?.overlay ?? false;
  protected readonly collapsed = computed(() => this.host?.isCollapsed() ?? false);
  protected readonly shown = computed(() => this.host?.sidebarShown() ?? true);
}

/** The sidebar width as CSS: min / max in sp (as rem, so they follow the text size), the fraction of the view. Internal. */
export function sidebarWidth(min: number, max: number, fraction: number): string {
  return `clamp(${min / 16}rem, ${fraction * 100}%, ${Math.max(min, max) / 16}rem)`;
}
