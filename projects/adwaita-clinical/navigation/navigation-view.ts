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
  /** The pages of the running switch, until their shown / hidden signals are emitted. */
  private pending: { from: AdwNavigationPage; to: AdwNavigationPage } | null = null;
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
   * Emits `hiding` / `showing` now and `hidden` / `shown` when the slide ends
   * (adw-navigation-view.c switch_page / transition_cb).
   */
  start(kind: 'push' | 'pop', from: AdwNavigationPage, to: AdwNavigationPage, animate: boolean): void {
    const active = this.document.activeElement as HTMLElement | null;
    if (kind === 'push' && active && from.el.contains(active)) this.focusMemory.set(from, active);
    this.clearTimer();
    // A switch interrupted by this one: finish the pages that are not part of the new one.
    const previous = this.pending;
    this.pending = null;
    if (previous) {
      if (previous.from !== to && previous.from !== from) previous.from.hidden.emit();
      if (previous.to !== from && previous.to !== to) previous.to.shown.emit();
    }
    from.hiding.emit();
    to.showing.emit();
    this.pending = { from, to };
    if (animate && this.motionAllowed()) {
      this.current.set(kind === 'push' ? { kind, moving: to, below: from } : { kind, moving: from, below: to });
      // Fallback in case no animationend arrives (e.g. the element is not rendered).
      this.timer = setTimeout(() => this.end(), 600);
    } else {
      this.current.set(null);
      this.finish();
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
    this.finish();
  }

  private finish(): void {
    const pending = this.pending;
    this.pending = null;
    if (!pending) return;
    pending.from.hidden.emit();
    pending.to.shown.emit();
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
 * Keys: Escape (`popOnEscape`), Alt+Left (Alt+Right in RTL), the Back key and
 * the mouse's Back button pop the visible page unless its `canPop` is false.
 * Going forward (Alt+Right, Alt+Left in RTL, the Forward key and mouse button)
 * pushes the page whose tag is in `nextPage`, when set (AdwNavigationView::get-next-page).
 * Focus moves into the new page; popping returns it to where it was.
 *
 * Router integration: give the pages `link`s. The stack is then the pages whose
 * links are part of the active route, in page order (`/patients`,
 * `/patients/42`): the browser's back button pops, and push / pop navigate.
 * The Back and Forward keys and mouse buttons are then left to the browser's
 * history, which the stack follows (decision 0050).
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
    '(mouseup)': 'onMouseup($event)',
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
  /**
   * Tag of the page that going forward pushes: Alt+Right (Alt+Left in RTL), the
   * Forward key and mouse button (AdwNavigationView::get-next-page). Null: going
   * forward does nothing. Drop the page from your forward history in `pushed`,
   * not before, as libadwaita advises.
   */
  readonly nextPage = input<string | null>(null);

  /** A page was pushed (AdwNavigationView::pushed). */
  readonly pushed = output<AdwNavigationPage>();
  /** A page was popped (AdwNavigationView::popped). */
  readonly popped = output<AdwNavigationPage>();
  /**
   * The stack was replaced (AdwNavigationView::replaced): by `replace()`, or by a
   * `navigationStack` / route change that is neither a push nor a pop. No slide;
   * neither `pushed` nor `popped` is emitted.
   */
  readonly replaced = output<void>();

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
  private replacing = false;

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
        const replacing = this.replacing;
        this.previous = stack;
        this.replacing = false;
        if (previous === null) return;
        const same = stack.length === previous.length && stack.every((p, i) => previous[i] === p);
        const isPop = stack.length < previous.length && stack.every((p, i) => previous[i] === p);
        const isPush = stack.length > previous.length && previous.every((p, i) => stack[i] === p);
        const from = previous.at(-1);
        const to = stack.at(-1);
        if (replacing || (!same && !isPop && !isPush)) {
          // adw_navigation_view_replace: switch without a slide, then `replaced`.
          if (from && to && from !== to) this.transitions.start('pop', from, to, false);
          this.replaced.emit();
          return;
        }
        if (!from || !to || from === to) return;
        this.transitions.start(isPop ? 'pop' : 'push', from, to, this.animateTransitions());
        if (isPop) {
          for (const page of previous.slice(stack.length).reverse()) this.popped.emit(page);
        } else {
          this.pushed.emit(to);
        }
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

  /**
   * Replaces the whole stack with these tags, without a slide, and emits `replaced`
   * (adw_navigation_view_replace_with_tags). A routed view navigates to the last
   * page's link instead: its stack follows the route (decision 0050).
   */
  replace(tags: readonly string[]): void {
    if (this.routed()) {
      const pages = this.pages();
      const top = [...tags].reverse().map((tag) => pages.find((p) => p.tag() === tag)).find((p) => !!p);
      const tree = top?.urlTree();
      if (tree) void this.injector.get(Router).navigateByUrl(tree);
      return;
    }
    this.replacing = true;
    this.navigationStack.set([...tags]);
  }

  /**
   * Pushes the `nextPage`, what going forward does (adw-navigation-view.c push_shortcut_cb);
   * false when it is unset, unknown or already in the stack.
   */
  pushNext(): boolean {
    const tag = this.nextPage();
    const target = tag === null ? undefined : this.pages().find((p) => p.tag() === tag);
    if (!target || this.stack().includes(target)) return false;
    this.push(target);
    return true;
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
    if (event.defaultPrevented) return;
    const rtl = this.dir?.value === 'rtl';
    const plain = !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
    const altOnly = event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
    // Routed: the Back / Forward keys are the browser's history, which the stack follows.
    const historyKeys = plain && !this.routed();
    const back =
      (plain && event.key === 'Escape' && this.popOnEscape()) ||
      (historyKeys && event.key === 'BrowserBack') ||
      (altOnly && event.key === (rtl ? 'ArrowRight' : 'ArrowLeft'));
    const forward =
      (historyKeys && event.key === 'BrowserForward') ||
      (altOnly && event.key === (rtl ? 'ArrowLeft' : 'ArrowRight'));
    if (back ? this.goBackShortcut() : forward && this.pushNext()) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  /** The mouse's Back (button 3) and Forward (button 4) buttons; left to the browser's history when routed. */
  protected onMouseup(event: MouseEvent): void {
    if (event.defaultPrevented || this.routed() || (event.button !== 3 && event.button !== 4)) return;
    if (event.button === 3 ? this.goBackShortcut() : this.pushNext()) {
      // Keeps the browser from also going back / forward in its history.
      event.preventDefault();
      event.stopPropagation();
    }
  }

  private goBackShortcut(): boolean {
    const page = this.visiblePage();
    if (!page || !this.canGoBack(page)) return false;
    return this.pop();
  }
}
