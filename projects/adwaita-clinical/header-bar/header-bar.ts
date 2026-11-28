// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-header-bar.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  type Signal,
  type TemplateRef,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  numberAttribute,
  signal,
  viewChild,
} from '@angular/core';
import { __uniqueId as uniqueId, __observeResize, __loadStyles } from 'adwaita-clinical';
import { AdwWindowTitle } from './window-title';
import { __AdwHeaderBarStyles } from './header-bar-styles';
import { __AdwToolbarsStyles } from './toolbars-styles';

/** AdwCenteringPolicy. */
export type CenteringPolicy = 'loose' | 'strict';

/**
 * What a container tells the header bars inside it (the nearest provider
 * wins). libadwaita's header bar finds these by walking up its ancestors:
 * the navigation page's or dialog's title, the navigation view's back
 * button, a dialog's close button, a bottom sheet hiding the title. Each is
 * optional.
 */
export interface AdwHeaderBarContext {
  /** The default title, shown when the header bar has neither `title` nor a title widget. */
  readonly title?: Signal<string>;
  /** Hide the default title (a bottom sheet with a drag handle); title widgets still show. */
  readonly hideDefaultTitle?: Signal<boolean>;
  /** A back button, first on the start side (navigation view); hidden by `showBackButton` false. */
  readonly backButton?: Signal<TemplateRef<unknown> | null>;
  /** Buttons at the outer start edge, in place of window controls (`showStartTitleButtons`). */
  readonly startTitleButtons?: Signal<TemplateRef<unknown> | null>;
  /** Buttons at the outer end edge, e.g. a dialog's close button (`showEndTitleButtons`). */
  readonly endTitleButtons?: Signal<TemplateRef<unknown> | null>;
}

/** Provide it from a container to give its header bars a title, a back button or title buttons. */
export const ADW_HEADER_BAR_CONTEXT = new InjectionToken<AdwHeaderBarContext>('AdwHeaderBarContext');

/** Content for the start side of a header bar (adw_header_bar_pack_start). */
@Directive({ selector: '[adwHeaderBarStart]' })
export class AdwHeaderBarStart {}

/** Content for the end side of a header bar (adw_header_bar_pack_end). */
@Directive({ selector: '[adwHeaderBarEnd]' })
export class AdwHeaderBarEnd {}

/** A custom title widget in place of the title (AdwHeaderBar:title-widget), e.g. a search entry. */
@Directive({ selector: '[adwHeaderBarTitle]' })
export class AdwHeaderBarTitle {}

/**
 * A title bar (AdwHeaderBar): a centred title with content at the start and
 * end. Usually the top bar of an `adw-toolbar-view`, where it is flat.
 *
 * ```html
 * <adw-header-bar title="Orders">
 *   <button adw-button adwHeaderBarStart iconName="list-add-symbolic" aria-label="New Order"></button>
 *   <button adw-menu-button adwHeaderBarEnd iconName="open-menu-symbolic" aria-label="Main Menu" [menu]="menu"></button>
 * </adw-header-bar>
 * ```
 *
 * The title is `title`, or the container's (`ADW_HEADER_BAR_CONTEXT`); an
 * `adw-window-title` or an element marked `adwHeaderBarTitle` replaces it.
 * Image buttons in it are flat (libadwaita's toolbar style). No window
 * controls: a container can provide title buttons through the context.
 * `centeringPolicy` `strict` keeps the title centred by giving both sides the
 * width of the wider one.
 */
@Component({
  selector: 'adw-header-bar',
  exportAs: 'adwHeaderBar',
  imports: [NgTemplateOutlet],
  template: `
    <div class="box">
      <div class="start" #start>
        @if (showStartTitleButtons() && context?.startTitleButtons?.(); as buttons) {
          <ng-container [ngTemplateOutlet]="buttons" />
        }
        @if (showBackButton() && context?.backButton?.(); as back) {
          <ng-container [ngTemplateOutlet]="back" />
        }
        <ng-content select="[adwHeaderBarStart]" />
      </div>
      <div class="center">
        @if (showTitle()) {
          <ng-content select="[adwHeaderBarTitle], adw-window-title" />
          @if (!hasTitleWidget() && !hideDefaultTitle() && resolvedTitle()) {
            <span class="title" [id]="defaultTitleId" [attr.title]="resolvedTitle()"
                  [attr.role]="headingLevel() ? 'heading' : null"
                  [attr.aria-level]="headingLevel() || null">{{ resolvedTitle() }}</span>
          }
        }
      </div>
      <div class="end" #end>
        <ng-content select="[adwHeaderBarEnd]" />
        @if (showEndTitleButtons() && context?.endTitleButtons?.(); as buttons) {
          <ng-container [ngTemplateOutlet]="buttons" />
        }
      </div>
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-header-bar',
    role: 'group',
    '[class.strict]': 'centeringPolicy() === "strict"',
    '[attr.aria-labelledby]': 'labelledBy()',
    '[style.--ac-header-bar-side-size.px]': 'centeringPolicy() === "strict" ? sideSize() : null',
  },
})
export class AdwHeaderBar {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwToolbarsStyles, __AdwHeaderBarStyles);
  protected readonly context = inject(ADW_HEADER_BAR_CONTEXT, { optional: true });
  protected readonly defaultTitleId = uniqueId('adw-header-bar-title');

  /** The title, when there is no title widget (in GTK the window's, page's or dialog's title). */
  readonly title = input<string>('');
  /** Show the title or title widget (AdwHeaderBar:show-title). */
  readonly showTitle = input(true, { transform: booleanAttribute });
  /** Show the container's back button (AdwHeaderBar:show-back-button). */
  readonly showBackButton = input(true, { transform: booleanAttribute });
  /** Show the container's start title buttons (AdwHeaderBar:show-start-title-buttons). */
  readonly showStartTitleButtons = input(true, { transform: booleanAttribute });
  /** Show the container's end title buttons, e.g. a dialog's close button (AdwHeaderBar:show-end-title-buttons). */
  readonly showEndTitleButtons = input(true, { transform: booleanAttribute });
  /** `loose` (default): centred when possible; `strict`: centred at all cost (AdwHeaderBar:centering-policy). */
  readonly centeringPolicy = input<CenteringPolicy>('loose');
  /** Heading level (1–6) for the default title; 0 / none: plain text, as GTK's label. */
  readonly headingLevel = input(0, { transform: numberAttribute });

  private readonly windowTitle = contentChild(AdwWindowTitle);
  private readonly titleWidget = contentChild(AdwHeaderBarTitle);
  protected readonly hasTitleWidget = computed(() => !!this.windowTitle() || !!this.titleWidget());
  protected readonly hideDefaultTitle = computed(() => this.context?.hideDefaultTitle?.() ?? false);

  /** The default title: `title`, else the container's. */
  protected readonly resolvedTitle = computed(() => this.title() || this.context?.title?.() || '');

  /** The header bar is named by its title (default title or window title). */
  protected readonly labelledBy = computed(() => {
    if (!this.showTitle()) return null;
    const windowTitle = this.windowTitle();
    if (windowTitle) return windowTitle.title() ? windowTitle.titleId : null;
    if (this.titleWidget() || this.hideDefaultTitle() || !this.resolvedTitle()) return null;
    return this.defaultTitleId;
  });

  /** Strict centring: both sides as wide as the wider (GTK puts them in a size group). */
  protected readonly sideSize = signal<number | null>(null);
  private readonly start = viewChild.required<ElementRef<HTMLElement>>('start');
  private readonly end = viewChild.required<ElementRef<HTMLElement>>('end');

  constructor() {
    const destroyRef = inject(DestroyRef);
    let observer: ResizeObserver | null = null;
    destroyRef.onDestroy(() => observer?.disconnect());
    afterRenderEffect(() => {
      observer?.disconnect();
      observer = null;
      if (this.centeringPolicy() !== 'strict' || typeof ResizeObserver === 'undefined') {
        this.sideSize.set(null);
        return;
      }
      const sides = [this.start().nativeElement, this.end().nativeElement];
      const measure = () => this.sideSize.set(Math.ceil(Math.max(...sides.map(naturalWidth))));
      const targets = sides.flatMap((side) => [side, ...Array.from(side.children)]);
      observer = __observeResize(targets, measure, destroyRef);
      measure();
    });
  }
}

/** The natural width of a side: its children's widths and margins, and the gaps between them. */
function naturalWidth(side: HTMLElement): number {
  const children = Array.from(side.children) as HTMLElement[];
  const view = side.ownerDocument.defaultView;
  if (!view || !children.length) return 0;
  const gap = parseFloat(view.getComputedStyle(side).columnGap) || 0;
  let width = gap * (children.length - 1);
  for (const child of children) {
    const style = view.getComputedStyle(child);
    width += child.getBoundingClientRect().width + (parseFloat(style.marginInlineStart) || 0) + (parseFloat(style.marginInlineEnd) || 0);
  }
  return width;
}
