// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-navigation-view.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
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
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Directionality } from '@angular/cdk/bidi';
import { InteractivityChecker } from '@angular/cdk/a11y';
import { Router } from '@angular/router';
import { __attachSwipeTracker as attachSwipeTracker, __scrollsAlong as scrollsAlong } from 'commonpoint-health-coreui/swipe';
import {
  CPUI_NAVIGATION_HOST,
  CpuiNavigationPage,
  firstFocusable,
  type CpuiNavigationHost,
  type NavigationPageState,
} from './navigation-page';
import { __CpuiNavigationStyles } from './navigation-styles';
import { __loadStyles } from 'commonpoint-health-coreui';

/** A running slide: `moving` slides in (push) or out (pop) over `below`. Internal. */
export interface NavigationTransition {
  kind: 'push' | 'pop';
  moving: CpuiNavigationPage;
  below: CpuiNavigationPage;
}

/** A back swipe in progress: `moving` follows the finger off `below`; `progress` 0–1. Internal. */
export interface NavigationSwipe {
  readonly moving: CpuiNavigationPage;
  readonly below: CpuiNavigationPage;
  readonly progress: number;
  /** Released: sliding (CSS transition) to progress 0 or 1. */
  readonly settling: boolean;
}

/**
 * The slide transitions CpuiNavigationView and the collapsed
 * CpuiNavigationSplitView share, swiping back, and focus handling around them. Internal.
 */
export class NavigationTransitions {
  readonly current = signal<NavigationTransition | null>(null);
  readonly swipe = signal<NavigationSwipe | null>(null);
  /** The swipe completed a pop, which the container is carrying out (without another slide). */
  private swipePop = false;
  private swipeTimer: ReturnType<typeof setTimeout> | null = null;
  /** The pages of the running switch, until their shown / hidden signals are emitted. */
  private pending: { from: CpuiNavigationPage; to: CpuiNavigationPage } | null = null;
  private readonly focusMemory = new WeakMap<CpuiNavigationPage, HTMLElement>();
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly interactivity = inject(InteractivityChecker);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dir = inject(Directionality);

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.clearSwipeTimer();
      // A slide still running when the view goes (a closing dialog) ends with its pages destroyed:
      // their hidden / shown outputs can no longer emit (NG0953).
      this.pending = null;
    });
  }

  /** The state of `page`, which is `shown` when no transition runs and it is the visible page. */
  stateOf(page: CpuiNavigationPage, visible: boolean): NavigationPageState {
    const swipe = this.swipe();
    if (swipe) {
      if (swipe.moving === page) return 'leaving';
      if (swipe.below === page) return 'below-pop';
    }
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
  start(kind: 'push' | 'pop', from: CpuiNavigationPage, to: CpuiNavigationPage, animate: boolean): void {
    // A switch that is not the swipe's own pop ends the swipe where it is.
    this.clearSwipeTimer();
    this.swipe.set(null);
    this.swipePop = false;
    const active = this.document.activeElement as HTMLElement | null;
    if (kind === 'push' && active && from.el.contains(active)) this.focusMemory.set(from, active);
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
    if (animate) {
      const transition: NavigationTransition =
        kind === 'push' ? { kind, moving: to, below: from } : { kind, moving: from, below: to };
      this.current.set(transition);
      this.afterAnimations(transition.moving.el, () => {
        if (this.current() === transition) this.end();
      });
    } else {
      this.current.set(null);
      this.finish();
    }
    afterNextRender(
      () => {
        const remembered = kind === 'pop' ? this.focusMemory.get(to) : undefined;
        const target = remembered?.isConnected ? remembered : firstFocusable(to.el, this.interactivity);
        if (target === to.el && !to.el.hasAttribute('tabindex')) to.el.tabIndex = -1;
        target.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }

  /**
   * Runs `done` once `el`'s own animations and transitions (the slide, or a released swipe
   * settling) have finished, or at once when there are none: under reduced motion the
   * `motion` rules leave none. Web Animations instead of animationend / transitionend
   * bookkeeping or a timer fallback (M5); the callers check the transition is still theirs.
   */
  private afterAnimations(el: HTMLElement, done: () => void): void {
    afterNextRender(
      () => {
        const running = typeof el.getAnimations === 'function' ? el.getAnimations() : [];
        if (running.length === 0) done();
        else void Promise.allSettled(running.map((animation) => animation.finished)).then(done);
      },
      { injector: this.injector },
    );
  }

  /**
   * Whether the stack change being handled is the pop a swipe completed (it
   * has already slid; switch without a slide), ending the swipe.
   */
  takeSwipePop(): boolean {
    if (!this.swipePop) return false;
    this.swipePop = false;
    return true;
  }

  /**
   * Swipe back on `el` (adw-navigation-view.c, touch only as upstream):
   * `pages()` gives the page a back swipe would slide off and the one below,
   * or null when there is none; `goBack()` pops. The page follows the finger
   * through `--cpui-swipe-progress`; on release a CSS transition finishes it.
   */
  enableSwipeBack(
    el: HTMLElement,
    pages: () => { moving: CpuiNavigationPage; below: CpuiNavigationPage } | null,
    goBack: () => void,
  ): void {
    if (!isPlatformBrowser(this.injector.get(PLATFORM_ID))) return;
    const rtl = () => this.dir.value === 'rtl';
    const detach = attachSwipeTracker(el, {
      orientation: 'horizontal',
      reversed: rtl,
      distance: () => el.clientWidth,
      snapPoints: () => (pages() ? [-1, 0] : [0]),
      progress: () => 0,
      // Only back; and not from content that scrolls the way the finger moves, or another page.
      canStart: (direction, target) => {
        const p = pages();
        return (
          direction === -1 &&
          !!p &&
          !this.swipe() &&
          (!target || p.moving.el.contains(target)) &&
          !scrollsAlong(target, el, 'x', rtl() ? -1 : 1)
        );
      },
      begin: () => {
        const p = pages();
        if (!p) return;
        if (this.current()) this.end();
        this.swipe.set({ ...p, progress: 0, settling: false });
      },
      update: (progress) => this.swipe.update((s) => s && { ...s, progress: Math.min(1, Math.max(0, -progress)) }),
      end: (_velocity, to) => this.settleSwipe(to < -0.5, goBack),
    });
    this.destroyRef.onDestroy(detach);
  }

  private swipeGoBack: (() => void) | null = null;

  /** end_swipe_cb: slide to the end (pop) or back (cancel); without motion, at once. */
  private settleSwipe(pop: boolean, goBack: () => void): void {
    const swipe = this.swipe();
    if (!swipe) return;
    this.swipeGoBack = pop ? goBack : null;
    const target = pop ? 1 : 0;
    if (swipe.progress === target) {
      this.swipeSettled();
      return;
    }
    const settling: NavigationSwipe = { ...swipe, progress: target, settling: true };
    this.swipe.set(settling);
    this.afterAnimations(swipe.moving.el, () => {
      if (this.swipe() === settling) this.swipeSettled();
    });
  }

  private swipeSettled(): void {
    this.clearSwipeTimer();
    const goBack = this.swipeGoBack;
    this.swipeGoBack = null;
    if (!this.swipe()) return;
    if (goBack) {
      // The page stays slid out until the stack changes (a routed view navigates asynchronously).
      this.swipePop = true;
      goBack();
      // Own code: a routed view navigates asynchronously and a guard may cancel it, so no
      // stack change is guaranteed to clear the slid-out state; give up on it after a second.
      this.swipeTimer = setTimeout(() => {
        this.swipePop = false;
        this.swipe.set(null);
      }, 1000);
    } else {
      this.swipe.set(null);
    }
  }

  private clearSwipeTimer(): void {
    if (this.swipeTimer !== null) clearTimeout(this.swipeTimer);
    this.swipeTimer = null;
  }

  /** The slide ended. */
  end(): void {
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


}

/**
 * A page-based navigation container (CpuiNavigationView): one page at a time,
 * pushed and popped with a slide. The first page is the root.
 *
 * ```html
 * <cpui-navigation-view #nav>
 *   <cpui-navigation-page title="Patients" tag="list">
 *     … <button (click)="nav.push('chart')">Open chart</button>
 *   </cpui-navigation-page>
 *   <cpui-navigation-page title="Chart" tag="chart">
 *     <ng-template cpuiNavigationPageContent>… created on push …</ng-template>
 *   </cpui-navigation-page>
 * </cpui-navigation-view>
 * ```
 *
 * `[(navigationStack)]` holds the tags from the root up (empty: the first page).
 * Keys: Escape (`popOnEscape`), Alt+Left (Alt+Right in RTL), the Back key and
 * the mouse's Back button pop the visible page unless its `canPop` is false.
 * Going forward (Alt+Right, Alt+Left in RTL, the Forward key and mouse button)
 * pushes the page whose tag is in `nextPage`, when set (CpuiNavigationView::get-next-page).
 * Focus moves into the new page; popping returns it to where it was.
 *
 * Router integration: give the pages `link`s. The stack is then the pages whose
 * links are part of the active route, in page order (`/patients`,
 * `/patients/42`): the browser's back button pops, and push / pop navigate.
 * The Back and Forward keys and mouse buttons are then left to the browser's
 * history, which the stack follows (decision 0024).
 */
@Component({
  selector: 'cpui-navigation-view',
  exportAs: 'cpuiNavigationView',
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: CPUI_NAVIGATION_HOST, useExisting: forwardRef(() => CpuiNavigationView) }],
  host: {
    class: 'cpui-navigation-view',
    '[class.transition-running]': 'transitions.current() !== null',
    '[class.swiping]': 'transitions.swipe() !== null',
    '[class.swipe-settling]': 'transitions.swipe()?.settling',
    '[style.--cpui-swipe-progress]': 'transitions.swipe()?.progress ?? null',
    '(keydown)': 'onKeydown($event)',
    '(mouseup)': 'onMouseup($event)',
  },
})
export class CpuiNavigationView implements CpuiNavigationHost {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiNavigationStyles);
  private readonly injector = inject(Injector);
  private readonly interactivity = inject(InteractivityChecker);
  private readonly dir = inject(Directionality);
  /** @internal */
  readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly transitions = new NavigationTransitions();

  /** Tags of the pages in the stack, root first (CpuiNavigationView:navigation-stack). Empty: the first page. */
  readonly navigationStack = model<readonly string[]>([]);
  /** Slide between pages (CpuiNavigationView:animate-transitions). Off with reduced motion. */
  readonly animateTransitions = input(true, { transform: booleanAttribute });
  /** Escape pops the visible page (CpuiNavigationView:pop-on-escape). */
  readonly popOnEscape = input(true, { transform: booleanAttribute });
  /**
   * Tag of the page that going forward pushes: Alt+Right (Alt+Left in RTL), the
   * Forward key and mouse button (CpuiNavigationView::get-next-page). Null: going
   * forward does nothing. Drop the page from your forward history in `pushed`,
   * not before, as libadwaita advises.
   */
  readonly nextPage = input<string | null>(null);

  /** A page was pushed (CpuiNavigationView::pushed). */
  readonly pushed = output<CpuiNavigationPage>();
  /** A page was popped (CpuiNavigationView::popped). */
  readonly popped = output<CpuiNavigationPage>();
  /**
   * The stack was replaced (CpuiNavigationView::replaced): by `replace()`, or by a
   * `navigationStack` / route change that is neither a push nor a pop. No slide;
   * neither `pushed` nor `popped` is emitted.
   */
  readonly replaced = output<void>();

  /** Every page the view knows (its children; GTK's page pool). */
  readonly pages = contentChildren(CpuiNavigationPage);

  /** The pages in the stack, root first. */
  readonly stack = computed<CpuiNavigationPage[]>(() => {
    const pages = this.pages();
    const found = this.navigationStack()
      .map((tag) => pages.find((p) => p.tag() === tag))
      .filter((p): p is CpuiNavigationPage => !!p);
    const unique = found.filter((p, i) => found.indexOf(p) === i);
    return unique.length > 0 ? unique : pages.slice(0, 1);
  });

  /** The visible page (CpuiNavigationView:visible-page). */
  readonly visiblePage = computed(() => this.stack().at(-1) ?? null);
  /** The visible page's tag (CpuiNavigationView:visible-page-tag). */
  readonly visiblePageTag = computed(() => this.visiblePage()?.tag() ?? null);

  private readonly routed = computed(() => this.pages().some((p) => p.link() !== null));
  private previous: CpuiNavigationPage[] | null = null;
  private replacing = false;

  constructor() {
    // Swipe back (touch): the visible page off the one below it, when it can be popped.
    this.transitions.enableSwipeBack(
      this.el,
      () => {
        const stack = this.stack();
        const moving = stack.at(-1);
        const below = stack.at(-2);
        return moving && below && this.canGoBack(moving) ? { moving, below } : null;
      },
      () => this.pop(),
    );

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
        const swiped = isPop && this.transitions.takeSwipePop();
        this.transitions.start(isPop ? 'pop' : 'push', from, to, !swiped && this.animateTransitions());
        if (isPop) {
          for (const page of previous.slice(stack.length).reverse()) this.popped.emit(page);
        } else {
          this.pushed.emit(to);
        }
      });
    });
  }

  /** Pushes the page with this tag, or the page itself (adw_navigation_view_push_by_tag). Ignored if already in the stack. */
  push(page: string | CpuiNavigationPage): void {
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
   * page's link instead: its stack follows the route (decision 0024).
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

  // CpuiNavigationHost

  canGoBack(page: CpuiNavigationPage): boolean {
    const stack = this.stack();
    return stack.length > 1 && stack.at(-1) === page && page.canPop();
  }

  goBack(page: CpuiNavigationPage): void {
    if (this.canGoBack(page)) this.pop();
  }

  backTitle(page: CpuiNavigationPage): string {
    const stack = this.stack();
    const index = stack.indexOf(page);
    return index > 0 ? stack[index - 1].title() : '';
  }

  pageState(page: CpuiNavigationPage): NavigationPageState {
    return this.transitions.stateOf(page, this.visiblePage() === page);
  }

  private setStack(stack: CpuiNavigationPage[]): boolean {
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
    const rtl = this.dir.value === 'rtl';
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
