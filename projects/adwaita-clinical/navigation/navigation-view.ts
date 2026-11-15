// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-navigation-view.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChildren,
  effect,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Directionality } from '@angular/cdk/bidi';
import { Router } from '@angular/router';
import {
  ADW_NAVIGATION_HOST,
  AdwNavigationPage,
  firstFocusable,
  type AdwNavigationHost,
  type NavigationPageState,
} from './navigation-page';

/** A running slide: `moving` slides in (push) or out (pop) over `below`. Internal. */
export interface NavigationTransition {
  kind: 'push' | 'pop';
  moving: AdwNavigationPage;
  below: AdwNavigationPage;
}

/**
 * The slide transitions AdwNavigationView and the collapsed
 * AdwNavigationSplitView share, and focus handling around them. Internal.
 */
export class NavigationTransitions {
  readonly current = signal<NavigationTransition | null>(null);
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly focusMemory = new WeakMap<AdwNavigationPage, HTMLElement>();
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.clearTimer());
  }

  /** The state of `page`, which is `shown` when no transition runs and it is the visible page. */
  stateOf(page: AdwNavigationPage, visible: boolean): NavigationPageState {
    const t = this.current();
    if (t) {
      if (t.moving === page) return t.kind === 'push' ? 'entering' : 'leaving';
      if (t.below === page) return t.kind === 'push' ? 'below-push' : 'below-pop';
    }
    return visible ? 'shown' : 'hidden';
  }

  /**
   * Starts a slide from `from` to `to` and moves focus into `to` once it is
   * rendered: back to where it was on a pop, else its first focusable element.
   */
  start(kind: 'push' | 'pop', from: AdwNavigationPage, to: AdwNavigationPage, animate: boolean): void {
    const active = this.document.activeElement as HTMLElement | null;
    if (kind === 'push' && active && from.el.contains(active)) this.focusMemory.set(from, active);
    this.clearTimer();
    if (animate && this.motionAllowed()) {
      this.current.set(kind === 'push' ? { kind, moving: to, below: from } : { kind, moving: from, below: to });
      // Fallback in case no animationend arrives (e.g. the element is not rendered).
      this.timer = setTimeout(() => this.end(), 600);
    } else {
      this.current.set(null);
    }
    afterNextRender(
      () => {
        const remembered = kind === 'pop' ? this.focusMemory.get(to) : undefined;
        const target = remembered?.isConnected ? remembered : firstFocusable(to.el);
        if (target === to.el && !to.el.hasAttribute('tabindex')) to.el.tabIndex = -1;
        target.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  /** The slide ended. */
  end(): void {
    this.clearTimer();
    this.current.set(null);
  }

  private clearTimer(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  private motionAllowed(): boolean {
    const view = this.document.defaultView;
    return !!view?.matchMedia && !view.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
}

/**
 * A page-based navigation container (AdwNavigationView): one page at a time,
 * pushed and popped with a slide. The first page is the root.
 *
 * ```html
 * <adw-navigation-view #nav>
 *   <adw-navigation-page title="Patients" tag="list">
 *     … <button (click)="nav.push('chart')">Open chart</button>
 *   </adw-navigation-page>
 *   <adw-navigation-page title="Chart" tag="chart">
 *     <ng-template adwNavigationPageContent>… created on push …</ng-template>
 *   </adw-navigation-page>
 * </adw-navigation-view>
 * ```
 *
 * `[(navigationStack)]` holds the tags from the root up (empty: the first page).
 * Keys: Escape (`popOnEscape`), Alt+Left (Alt+Right in RTL) and the browser Back
 * key pop the visible page unless its `canPop` is false. Focus moves into the
 * new page; popping returns it to where it was.
 *
 * Router integration: give the pages `link`s. The stack is then the pages whose
 * links are part of the active route, in page order (`/patients`,
 * `/patients/42`): the browser's back button pops, and push / pop navigate.
 */
@Component({
  selector: 'adw-navigation-view',
  exportAs: 'adwNavigationView',
  template: '<ng-content />',
  styleUrl: './navigation.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: ADW_NAVIGATION_HOST, useExisting: forwardRef(() => AdwNavigationView) }],
  host: {
    class: 'adw-navigation-view',
    '[class.transition-running]': 'transitions.current() !== null',
    '(keydown)': 'onKeydown($event)',
  },
})
export class AdwNavigationView implements AdwNavigationHost {
  private readonly injector = inject(Injector);
  private readonly dir = inject(Directionality, { optional: true });
  /** @internal */
  readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly transitions = new NavigationTransitions();

  /** Tags of the pages in the stack, root first (AdwNavigationView:navigation-stack). Empty: the first page. */
  readonly navigationStack = model<readonly string[]>([]);
  /** Slide between pages (AdwNavigationView:animate-transitions). Off with reduced motion. */
  readonly animateTransitions = input(true, { transform: booleanAttribute });
  /** Escape pops the visible page (AdwNavigationView:pop-on-escape). */
  readonly popOnEscape = input(true, { transform: booleanAttribute });

  /** A page was pushed (AdwNavigationView::pushed). */
  readonly pushed = output<AdwNavigationPage>();
  /** A page was popped (AdwNavigationView::popped). */
  readonly popped = output<AdwNavigationPage>();

  /** Every page the view knows (its children; GTK's page pool). */
  readonly pages = contentChildren(AdwNavigationPage);

  /** The pages in the stack, root first. */
  readonly stack = computed<AdwNavigationPage[]>(() => {
    const pages = this.pages();
    const found = this.navigationStack()
      .map((tag) => pages.find((p) => p.tag() === tag))
      .filter((p): p is AdwNavigationPage => !!p);
    const unique = found.filter((p, i) => found.indexOf(p) === i);
    return unique.length > 0 ? unique : pages.slice(0, 1);
  });

  /** The visible page (AdwNavigationView:visible-page). */
  readonly visiblePage = computed(() => this.stack().at(-1) ?? null);
  /** The visible page's tag (AdwNavigationView:visible-page-tag). */
  readonly visiblePageTag = computed(() => this.visiblePage()?.tag() ?? null);

  private readonly routed = computed(() => this.pages().some((p) => p.link() !== null));
  private previous: AdwNavigationPage[] | null = null;

  constructor() {
    // Routed pages: the stack is the pages whose links are active.
    effect(() => {
      if (!this.routed()) return;
      const active = this.pages().filter((p) => p.routeActive());
      if (active.length === 0) return;
      const tags = active.map((p) => p.tag());
      untracked(() => {
        if (tags.join('\u0000') !== this.navigationStack().join('\u0000')) this.navigationStack.set(tags);
      });
    });

    // Detect pushes and pops from stack changes; slide, emit, move focus.
    effect(() => {
      const stack = this.stack();
      untracked(() => {
        const previous = this.previous;
        this.previous = stack;
        if (previous === null) return;
        const from = previous.at(-1);
        const to = stack.at(-1);
        if (!from || !to || from === to) return;
        const isPop = stack.length < previous.length && stack.every((p, i) => previous[i] === p);
        this.transitions.start(isPop ? 'pop' : 'push', from, to, this.animateTransitions());
        if (isPop) {
          for (const page of previous.slice(stack.length).reverse()) this.popped.emit(page);
        } else {
          this.pushed.emit(to);
        }
        from.hidden.emit();
        to.shown.emit();
      });
    });
  }

  /** Pushes the page with this tag, or the page itself (adw_navigation_view_push_by_tag). Ignored if already in the stack. */
  push(page: string | AdwNavigationPage): void {
    const target = typeof page === 'string' ? this.pages().find((p) => p.tag() === page) : page;
    if (!target || this.stack().includes(target)) return;
    const tree = target.urlTree();
    if (tree) {
      void this.injector.get(Router).navigateByUrl(tree);
      return;
    }
    this.navigationStack.set([...this.stack().map((p) => p.tag()), target.tag()]);
  }

  /** Pops the visible page; false when it is the root (adw_navigation_view_pop). */
  pop(): boolean {
    const stack = this.stack();
    if (stack.length < 2) return false;
    return this.setStack(stack.slice(0, -1));
  }

  /** Pops pages until the one with `tag` is visible (adw_navigation_view_pop_to_tag). */
  popToTag(tag: string): boolean {
    const stack = this.stack();
    const index = stack.findIndex((p) => p.tag() === tag);
    if (index < 0 || index === stack.length - 1) return false;
    return this.setStack(stack.slice(0, index + 1));
  }

  /** Replaces the whole stack with these tags (adw_navigation_view_replace_with_tags). */
  replace(tags: readonly string[]): void {
    this.navigationStack.set([...tags]);
  }

  // AdwNavigationHost

  canGoBack(page: AdwNavigationPage): boolean {
    const stack = this.stack();
    return stack.length > 1 && stack.at(-1) === page && page.canPop();
  }

  goBack(page: AdwNavigationPage): void {
    if (this.canGoBack(page)) this.pop();
  }

  backTitle(page: AdwNavigationPage): string {
    const stack = this.stack();
    const index = stack.indexOf(page);
    return index > 0 ? stack[index - 1].title() : '';
  }

  pageState(page: AdwNavigationPage): NavigationPageState {
    return this.transitions.stateOf(page, this.visiblePage() === page);
  }

  transitionEnd(page: AdwNavigationPage): void {
    if (this.transitions.current()?.moving === page) this.transitions.end();
  }

  private setStack(stack: AdwNavigationPage[]): boolean {
    const top = stack.at(-1);
    const tree = this.routed() ? top?.urlTree() : null;
    if (tree) {
      void this.injector.get(Router).navigateByUrl(tree);
      return true;
    }
    this.navigationStack.set(stack.map((p) => p.tag()));
    return true;
  }

  protected onKeydown(event: KeyboardEvent): void {
    const page = this.visiblePage();
    if (!page || !this.canGoBack(page) || event.defaultPrevented) return;
    const rtl = this.dir?.value === 'rtl';
    const plain = !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
    const altOnly = event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
    const back =
      (plain && event.key === 'Escape' && this.popOnEscape()) ||
      (plain && event.key === 'BrowserBack') ||
      (altOnly && event.key === (rtl ? 'ArrowRight' : 'ArrowLeft'));
    if (!back) return;
    event.preventDefault();
    event.stopPropagation();
    this.pop();
  }
}
