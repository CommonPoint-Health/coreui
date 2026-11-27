// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-view-stack.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  Injector,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  untracked,
  type Signal,
} from '@angular/core';
import { ActivatedRoute, Router, isActive, type UrlTree } from '@angular/router';
import { type IconName } from 'adwaita-clinical/icon';
import { __uniqueId as uniqueId, __loadStyles } from 'adwaita-clinical';
import { __AdwViewStackStyles } from './view-stack-styles';

/** Router commands or a URL, as `routerLink` takes them. */
export type ViewStackPageLink = string | readonly unknown[];

/**
 * Content of an `adw-view-stack-page` created the first time the page is shown
 * (then kept, as GTK keeps every child): `<ng-template adwViewStackPageContent>`.
 */
@Directive({ selector: 'ng-template[adwViewStackPageContent]' })
export class AdwViewStackPageContent {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/**
 * One page of an `adw-view-stack` (AdwViewStackPage): a tab panel. Its title,
 * icon and badge are what the view switchers show.
 */
@Component({
  selector: 'adw-view-stack-page',
  exportAs: 'adwViewStackPage',
  imports: [NgTemplateOutlet],
  template: `
    <ng-content />
    @if (lazy(); as lazy) {
      @if (rendered()) {
        <ng-container [ngTemplateOutlet]="lazy.template" />
      }
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-view-stack-page',
    role: 'tabpanel',
    '[id]': 'id',
    '[attr.aria-label]': 'title() || null',
    '[hidden]': '!isVisibleChild()',
    // Homogeneous stacks keep hidden pages laid out (visibility: hidden) for sizing; inert keeps them out of reach.
    '[attr.inert]': 'isVisibleChild() ? null : ""',
    '[attr.data-ac-visible]': 'visible() ? null : "false"',
  },
})
export class AdwViewStackPage {
  private readonly stack = inject(AdwViewStack);
  private readonly injector = inject(Injector);
  /** @internal */
  readonly id = uniqueId('adw-view-stack-page');

  /** The page's name: `activePage` takes it (AdwViewStackPage:name). */
  // Not input.required: a switcher or bar placed before the view reads it before inputs are set.
  readonly name = input<string>('');
  /** Shown by the view switchers (AdwViewStackPage:title). */
  readonly title = input<string>('');
  /** Shown by the view switchers (AdwViewStackPage:icon-name). */
  readonly iconName = input<IconName | null>(null);
  /** A number badge on the switchers; 0 = none, above 999 shows "999+" (AdwViewStackPage:badge-number). */
  readonly badgeNumber = input(0, { transform: numberAttribute });
  /** Marks the page as wanting the user's attention (AdwViewStackPage:needs-attention). */
  readonly needsAttention = input(false, { transform: booleanAttribute });
  /** Whether the page is shown in the stack and the switchers (AdwViewStackPage:visible). */
  readonly visible = input(true, { transform: booleanAttribute });
  /** Starts a section in an `adw-view-switcher-sidebar` (AdwViewStackPage:starts-section). */
  readonly startsSection = input(false, { transform: booleanAttribute });
  /** The title of the section this page starts (AdwViewStackPage:section-title). */
  readonly sectionTitle = input<string>('');
  /**
   * Router commands (or a URL) for this page. The stack shows the page whose link
   * is active, and choosing the page in a switcher navigates there.
   */
  readonly link = input<ViewStackPageLink | null>(null);

  protected readonly lazy = contentChild(AdwViewStackPageContent);

  /** Whether this page is the stack's visible child. */
  readonly isVisibleChild = computed(() => this.stack.visiblePage() === this);

  /** Lazy content stays once created. */
  protected readonly rendered = linkedSignal<boolean, boolean>({
    source: this.isVisibleChild,
    computation: (visible, previous) => visible || (previous?.value ?? false),
  });

  /** @internal The link as a URL tree, if this page is routed. */
  readonly urlTree = computed<UrlTree | null>(() => {
    const link = this.link();
    if (link === null) return null;
    const router = this.injector.get(Router);
    const relativeTo = this.injector.get(ActivatedRoute, null);
    return typeof link === 'string'
      ? router.parseUrl(link)
      : router.createUrlTree([...link], relativeTo ? { relativeTo } : {});
  });

  private readonly activeSignal = computed<Signal<boolean> | null>(() => {
    const tree = this.urlTree();
    return tree ? isActive(tree, this.injector.get(Router), { paths: 'subset', queryParams: 'ignored' }) : null;
  });

  /** @internal Whether the page's link is the active route. */
  readonly routeActive = computed(() => this.activeSignal()?.() ?? false);
}

/**
 * A stack of pages of which one is shown at a time (AdwViewStack), for use
 * with the view switchers (`adw-view-switcher`, `adw-view-switcher-bar`,
 * `adw-inline-view-switcher`, `adw-view-switcher-sidebar`).
 *
 * ```html
 * <adw-view-switcher [stack]="stack" policy="wide" />
 * <adw-view-stack #stack [(activePage)]="view">
 *   <adw-view-stack-page name="summary" title="Summary" iconName="go-home-symbolic">…</adw-view-stack-page>
 *   <adw-view-stack-page name="results" title="Results" iconName="results-multiple-symbolic" [badgeNumber]="3">
 *     <ng-template adwViewStackPageContent>…created when first shown…</ng-template>
 *   </adw-view-stack-page>
 * </adw-view-stack>
 * ```
 *
 * Pages that are not shown stay in the DOM, hidden and inert (as GTK keeps them),
 * unless their content is lazy. Like GTK the stack is homogeneous by default: it
 * takes the size of its largest page, so switching does not move what is around
 * it; turn `hhomogeneous` / `vhomogeneous` off to size it to the shown page. Router-aware: give pages a `link` and the stack follows
 * the active route; switching navigates (place your `<router-outlet>` in a page or
 * next to the stack).
 */
@Component({
  selector: 'adw-view-stack',
  exportAs: 'adwViewStack',
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-view-stack',
    '[class.transitions]': 'enableTransitions()',
    '[class.hhomogeneous]': 'hhomogeneous()',
    '[class.vhomogeneous]': 'vhomogeneous()',
  },
})
export class AdwViewStack {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwViewStackStyles);
  private readonly injector = inject(Injector);

  /**
   * Name of the visible page; the first visible page when unset. AdwViewStack:visible-child-name,
   * named `activePage` (decision 0016).
   */
  readonly activePage = model<string | null>(null);
  /** Crossfade between pages, 200ms (AdwViewStack:enable-transitions). Off with reduced motion. */
  readonly enableTransitions = input(false, { transform: booleanAttribute });
  /**
   * The stack is as wide as its widest page, not just the shown one (AdwViewStack:hhomogeneous).
   * Only pages whose content exists count: lazy content once it has been shown.
   */
  readonly hhomogeneous = input(true, { transform: booleanAttribute });
  /**
   * The stack is as tall as its tallest page, not just the shown one (AdwViewStack:vhomogeneous).
   * Only pages whose content exists count: lazy content once it has been shown.
   */
  readonly vhomogeneous = input(true, { transform: booleanAttribute });

  /** Every page, in order (AdwViewStack:pages). */
  readonly pages = contentChildren(AdwViewStackPage);
  /** The pages whose `visible` is true: the ones switchers show. */
  readonly visiblePages = computed(() => this.pages().filter((p) => p.visible()));
  /** The page that is shown (AdwViewStack:visible-child). */
  readonly visiblePage = computed<AdwViewStackPage | null>(() => {
    const pages = this.visiblePages();
    const name = this.activePage();
    return pages.find((p) => p.name() === name) ?? pages[0] ?? null;
  });

  constructor() {
    // Routed pages: show the one whose link is active.
    effect(() => {
      const active = this.pages().find((p) => p.routeActive());
      if (active) untracked(() => this.activePage.set(active.name()));
    });
  }

  /** Shows `page`, or navigates to its link if it has one (what the switchers call). */
  select(page: AdwViewStackPage): void {
    const tree = page.urlTree();
    if (tree) {
      void this.injector.get(Router).navigateByUrl(tree);
      return;
    }
    this.activePage.set(page.name());
  }
}
