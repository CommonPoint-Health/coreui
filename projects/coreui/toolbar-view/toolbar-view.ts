// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-toolbar-view.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { __observeResize, __loadStyles } from 'commonpoint-health-coreui';
import { __CpuiToolbarViewStyles } from './toolbar-view-styles';
import { __CpuiToolbarsStyles } from 'commonpoint-health-coreui/header-bar';

/** CpuiToolbarStyle: `flat` (no background; a shadow when content scrolls under it), `raised`, `raised-border`. */
export type ToolbarStyle = 'flat' | 'raised' | 'raised-border';

/** A top bar of an `cpui-toolbar-view` (adw_toolbar_view_add_top_bar): a header bar, search bar, tab bar… */
@Directive({ selector: '[cpuiTopBar]' })
export class CpuiTopBar {}

/** A bottom bar of an `cpui-toolbar-view` (adw_toolbar_view_add_bottom_bar): an action bar, view switcher bar… */
@Directive({ selector: '[cpuiBottomBar]' })
export class CpuiBottomBar {}

/**
 * A page layout with bars at the top and bottom and content between them
 * (CpuiToolbarView). Elements marked `cpuiTopBar` / `cpuiBottomBar` stack at the
 * top / bottom; everything else is the content, which scrolls.
 *
 * ```html
 * <cpui-toolbar-view topBarStyle="raised" style="block-size: 100%">
 *   <cpui-header-bar cpuiTopBar title="Orders" />
 *   <cpui-search-bar cpuiTopBar [(searchModeEnabled)]="searching">…</cpui-search-bar>
 *   <cpui-preferences-page>…</cpui-preferences-page>
 *   <cpui-action-bar cpuiBottomBar>…</cpui-action-bar>
 * </cpui-toolbar-view>
 * ```
 *
 * Bars inside are flat (they share the bar area's look). `flat` bar areas
 * show a shadow once content scrolls under them (the undershoot); `raised`
 * ones have a background and a shadow, `raised-border` a 1px border. The bars
 * slide away with `revealTopBars` / `revealBottomBars`. With
 * `extendContentToTopEdge` / `…BottomEdge` the content runs under the bars
 * (e.g. an image behind OSD bars). Give the view a height.
 */
@Component({
  selector: 'cpui-toolbar-view',
  exportAs: 'cpuiToolbarView',
  template: `
    <div class="top-bar" #top [class.raised]="topBarStyle() !== 'flat'" [class.border]="topBarStyle() === 'raised-border'"
         [class.revealed]="revealTopBars()" [attr.inert]="revealTopBars() ? null : ''"
         [attr.aria-hidden]="revealTopBars() ? null : 'true'">
      <div class="revealer-child">
        <div class="box"><ng-content select="[cpuiTopBar]" /></div>
      </div>
    </div>
    <div class="content" #content [attr.tabindex]="contentScrolls() ? 0 : null"><ng-content /></div>
    <div class="bottom-bar" #bottom [class.raised]="bottomBarStyle() !== 'flat'"
         [class.border]="bottomBarStyle() === 'raised-border'" [class.revealed]="revealBottomBars()"
         [attr.inert]="revealBottomBars() ? null : ''" [attr.aria-hidden]="revealBottomBars() ? null : 'true'">
      <div class="revealer-child">
        <div class="box"><ng-content select="[cpuiBottomBar]" /></div>
      </div>
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-toolbar-view',
    role: 'group',
    '[class.flat-top]': 'topBarStyle() === "flat" && !extendContentToTopEdge()',
    '[class.flat-bottom]': 'bottomBarStyle() === "flat" && !extendContentToBottomEdge()',
    '[class.extend-top]': 'extendContentToTopEdge()',
    '[class.extend-bottom]': 'extendContentToBottomEdge()',
  },
})
export class CpuiToolbarView {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiToolbarsStyles, __CpuiToolbarViewStyles);
  private readonly destroyRef = inject(DestroyRef);

  /** Look of the top bar area (CpuiToolbarView:top-bar-style). */
  readonly topBarStyle = input<ToolbarStyle>('flat');
  /** Look of the bottom bar area (CpuiToolbarView:bottom-bar-style). */
  readonly bottomBarStyle = input<ToolbarStyle>('flat');
  /** Show the top bars; they slide in and out (CpuiToolbarView:reveal-top-bars). */
  readonly revealTopBars = input(true, { transform: booleanAttribute });
  /** Show the bottom bars (CpuiToolbarView:reveal-bottom-bars). */
  readonly revealBottomBars = input(true, { transform: booleanAttribute });
  /** The content runs under the top bars (CpuiToolbarView:extend-content-to-top-edge). */
  readonly extendContentToTopEdge = input(false, { transform: booleanAttribute });
  /** The content runs under the bottom bars (CpuiToolbarView:extend-content-to-bottom-edge). */
  readonly extendContentToBottomEdge = input(false, { transform: booleanAttribute });

  /** Height of the top bars in px, also while they slide (CpuiToolbarView:top-bar-height). */
  readonly topBarHeight = signal(0);
  /** Height of the bottom bars in px (CpuiToolbarView:bottom-bar-height). */
  readonly bottomBarHeight = signal(0);

  /** The content overflows: it becomes a tab stop, so keyboard users can scroll it. */
  protected readonly contentScrolls = signal(false);

  private readonly top = viewChild.required<ElementRef<HTMLElement>>('top');
  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');
  private readonly bottom = viewChild.required<ElementRef<HTMLElement>>('bottom');

  constructor() {
    let observer: ResizeObserver | null = null;
    let contentObserver: ResizeObserver | null = null;
    this.destroyRef.onDestroy(() => {
      observer?.disconnect();
      contentObserver?.disconnect();
    });
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const top = this.top().nativeElement;
      const bottom = this.bottom().nativeElement;
      observer = __observeResize([top, bottom], () => {
        this.topBarHeight.set(Math.round(top.getBoundingClientRect().height));
        this.bottomBarHeight.set(Math.round(bottom.getBoundingClientRect().height));
      }, this.destroyRef);
      // Scrollable content must be reachable by keyboard (WCAG 2.1.1); check when it or its child resizes.
      const content = this.content().nativeElement;
      const check = () =>
        this.contentScrolls.set(content.scrollHeight > content.clientHeight + 1 || content.scrollWidth > content.clientWidth + 1);
      contentObserver = __observeResize([content, ...Array.from(content.children)], check, this.destroyRef);
      check();
    });
  }
}
