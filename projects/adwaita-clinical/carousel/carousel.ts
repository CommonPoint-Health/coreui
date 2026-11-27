// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from libadwaita src/adw-carousel.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { Directionality } from '@angular/cdk/bidi';
import { ContentObserver } from '@angular/cdk/observers';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  PLATFORM_ID,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { __observeResize, __loadStyles } from 'adwaita-clinical';
import { __SwipeTracker, type __Swipeable } from 'adwaita-clinical/swipe';
import { __AdwCarouselStyles } from './carousel-styles';

/** adw-carousel.c SCROLL_TIMEOUT_DURATION: one wheel step per this many ms. */
const SCROLL_TIMEOUT_DURATION = 150;
/** Fallback for browsers without `scrollend`: the page settles after this quiet time. */
const SETTLE_DELAY = 120;
/** A pause in wheel events longer than this starts a new wheel gesture. */
const WHEEL_GESTURE_GAP = 200;
/**
 * A new touchpad swipe after a pause of at least this many ms starts with small steps (measured
 * on a MacBook trackpad in Chromium: 2–11 px after 40–75 ms), while momentum after a lift starts
 * large and then decays at one event per ~16 ms.
 */
const SWIPE_RESTART_GAP = 30;
const SWIPE_RESTART_MAX_DELTA = 12;
/**
 * Chromium scrolls before the page sees a wheel event, about one event ahead: the limit looks this
 * many steps ahead so a fast flick stops on the next page instead of overshooting and jumping back
 * (measured: up to a quarter page with no look-ahead).
 */
const SWIPE_LOOKAHEAD = 2;
/** A held swipe is released once its wheel events (momentum included) pause this long. */
const SWIPE_RELEASE_DELAY = 120;

interface WheelGesture {
  kind: 'wheel' | 'touchpad';
  last: number;
  /** Touchpad: the page the swipe started on; it may move one page either way. */
  startPage: number;
  /** Touchpad: the last step along the carousel, in px (signed, logical direction). */
  lastDelta: number;
  /** Touchpad: the swipe reached the next page and is held there until its momentum ends. */
  held: boolean;
}

const slideRole = () => $localize`:@@adw.carousel.slide-roledescription:slide`;
const slideLabel = (n: number, count: number) => $localize`:@@adw.carousel.slide-label:${n}:n: of ${count}:count:`;

function isEditable(el: EventTarget | null): boolean {
  return (
    el instanceof HTMLElement &&
    (el.isContentEditable || el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement)
  );
}

/**
 * A paginated scrolling widget (AdwCarousel): each child is a page.
 *
 * ```html
 * <adw-carousel #c label="Patient summary">
 *   <adw-status-page title="Allergies" /> <adw-status-page title="Medications" />
 * </adw-carousel>
 * <adw-carousel-indicator-dots [carousel]="c" />
 * ```
 *
 * Touch, touchpad and the scroll bar scroll natively with CSS scroll snapping;
 * a mouse drags it through the shared swipe tracker (decision 0036). Every
 * swipe, flick, drag and wheel step moves at most one page (decision 0048). Keys: the
 * arrows along its orientation (mirrored in RTL), Page Up / Page Down, Home / End.
 */
@Component({
  selector: 'adw-carousel',
  exportAs: 'adwCarousel',
  template: `
    <div
      #viewport
      class="viewport"
      [attr.tabindex]="interactive() ? 0 : -1"
      aria-live="polite"
      (scroll)="onScroll()"
      (scrollend)="settle()"
      (wheel)="onWheel($event)"
    >
      <ng-content />
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-carousel',
    role: 'region',
    '[attr.aria-roledescription]': 'roleDescription',
    '[attr.aria-label]': 'label() || null',
    '[class.vertical]': 'orientation() === "vertical"',
    '[class.interactive]': 'interactive()',
    '[class.dragging]': 'dragging()',
    '[class.swipe-held]': 'swipeHeld()',
    '[style.--ac-carousel-spacing.px]': 'spacing()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class AdwCarousel {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwCarouselStyles);
  private readonly dir = inject(Directionality, { optional: true });
  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
  private readonly destroyRef = inject(DestroyRef);

  /** The carousel's accessible name (APG Carousel). */
  readonly label = input<string>('');
  /** `horizontal` (default) or `vertical` (give it a height). */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** Spacing between pages in px (AdwCarousel:spacing). */
  readonly spacing = input(0, { transform: numberAttribute });
  /** Whether it can be navigated by the user (AdwCarousel:interactive); `scrollTo` always works. */
  readonly interactive = input(true, { transform: booleanAttribute });
  /** Whether a mouse can drag it (AdwCarousel:allow-mouse-drag). */
  readonly allowMouseDrag = input(true, { transform: booleanAttribute });
  /** Whether the mouse wheel turns pages (AdwCarousel:allow-scroll-wheel). */
  readonly allowScrollWheel = input(true, { transform: booleanAttribute });

  /** A page was scrolled to and settled there (AdwCarousel::page-changed): its index. */
  readonly pageChanged = output<number>();

  private readonly positionSignal = signal(0);
  private readonly pageCount = signal(0);
  /** The scroll position in pages: 1 is one page (AdwCarousel:position). */
  readonly position = this.positionSignal.asReadonly();
  /** The number of pages (AdwCarousel:n-pages). */
  readonly nPages = this.pageCount.asReadonly();
  /** The page at the position, rounded. */
  readonly currentPage = computed(() => Math.min(Math.round(this.position()), Math.max(this.nPages() - 1, 0)));

  protected readonly roleDescription = $localize`:@@adw.carousel.roledescription:carousel`;
  protected readonly dragging = signal(false);
  private lastPage = 0;
  private wheelBlockedUntil = 0;
  /** The page an animated scroll is heading to, until it settles: steps count from it. */
  private targetPage: number | null = null;
  /** How the current wheel gesture is handled, decided on its first event and kept to its end. */
  private wheelGesture: WheelGesture | null = null;
  private releaseTimer: ReturnType<typeof setTimeout> | null = null;
  /** While a touchpad swipe is held on the next page, the viewport stops scrolling. */
  protected readonly swipeHeld = signal(false);
  private settleTimer: ReturnType<typeof setTimeout> | null = null;
  private snapTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly hasScrollEnd = isPlatformBrowser(inject(PLATFORM_ID)) && typeof window !== 'undefined' && 'onscrollend' in window;

  constructor() {
    const contentObserver = inject(ContentObserver);
    afterNextRender(() => {
      const viewport = this.viewport().nativeElement;
      this.updatePages();
      const sub = contentObserver.observe(viewport).subscribe(() => this.updatePages());
      this.destroyRef.onDestroy(() => sub.unsubscribe());
      __observeResize(viewport, () => this.onScroll(), this.destroyRef);
      this.attachMouseDrag(viewport);
    });
    this.destroyRef.onDestroy(() => {
      if (this.settleTimer) clearTimeout(this.settleTimer);
      if (this.snapTimer) clearTimeout(this.snapTimer);
      if (this.releaseTimer) clearTimeout(this.releaseTimer);
    });
  }

  /** The page elements. */
  pages(): HTMLElement[] {
    return Array.from(this.viewport().nativeElement.children).filter((c): c is HTMLElement => c instanceof HTMLElement);
  }

  /** Scroll to page `index` (adw_carousel_scroll_to); `animate` follows reduced motion. */
  scrollTo(index: number, animate = true): void {
    const clamped = Math.max(0, Math.min(index, this.nPages() - 1));
    const page = this.pages()[clamped];
    if (!page) return;
    const viewport = this.viewport().nativeElement;
    const vp = viewport.getBoundingClientRect();
    const rect = page.getBoundingClientRect();
    // A scripted smooth scroll ignores reduced motion; ask for it explicitly.
    const reduced = viewport.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? true;
    const behavior: ScrollBehavior = animate && !reduced ? 'smooth' : 'instant';
    const delta = this.vertical ? rect.top - vp.top : this.rtl ? rect.right - vp.right : rect.left - vp.left;
    if (Math.abs(delta) < 1) return;
    this.targetPage = behavior === 'smooth' ? clamped : null;
    // Chrome drops a smooth scroll towards negative offsets (RTL) while snapping is mandatory;
    // the target is a snap position anyway, so snapping waits until the scroll ends.
    if (behavior === 'smooth') this.suspendSnap(viewport);
    viewport.scrollBy(this.vertical ? { top: delta, behavior } : { left: delta, behavior });
  }

  private suspendSnap(viewport: HTMLElement): void {
    viewport.style.scrollSnapType = 'none';
    if (this.snapTimer) clearTimeout(this.snapTimer);
    // scrollend restores it; this is the fallback (and covers a scroll that never starts).
    this.snapTimer = setTimeout(() => this.restoreSnap(), 1000);
  }

  private restoreSnap(): void {
    if (this.snapTimer) clearTimeout(this.snapTimer);
    this.snapTimer = null;
    if (!this.dragging()) this.viewport().nativeElement.style.removeProperty('scroll-snap-type');
  }

  private get vertical(): boolean {
    return this.orientation() === 'vertical';
  }

  private get rtl(): boolean {
    return !this.vertical && (this.dir?.value ?? 'ltr') === 'rtl';
  }

  /** One page plus the spacing, in px. */
  private distance(): number {
    const viewport = this.viewport().nativeElement;
    return (this.vertical ? viewport.clientHeight : viewport.clientWidth) + this.spacing();
  }

  private updatePages(): void {
    const pages = this.pages();
    this.pageCount.set(pages.length);
    // APG Carousel: each slide is a group named "n of count" unless the app named it.
    pages.forEach((page, i) => {
      if (!page.hasAttribute('role') || page.dataset['acCarouselSlide'] !== undefined) {
        page.setAttribute('role', 'group');
        page.setAttribute('aria-roledescription', slideRole());
        page.dataset['acCarouselSlide'] = '';
      }
      if (page.dataset['acCarouselSlide'] !== undefined && !page.hasAttribute('aria-labelledby')) {
        page.setAttribute('aria-label', slideLabel(i + 1, pages.length));
      }
    });
    this.onScroll();
  }

  protected onScroll(): void {
    const viewport = this.viewport().nativeElement;
    const offset = Math.abs(this.vertical ? viewport.scrollTop : viewport.scrollLeft);
    const distance = this.distance();
    this.positionSignal.set(distance > 0 ? offset / distance : 0);
    this.checkSwipeLimit();
    if (!this.hasScrollEnd) {
      if (this.settleTimer) clearTimeout(this.settleTimer);
      this.settleTimer = setTimeout(() => this.settle(), SETTLE_DELAY);
    }
  }

  /** Scrolling stopped: report the page if it changed (page-changed fires once the animation ends). */
  protected settle(): void {
    if (this.dragging()) return;
    if (this.snapTimer) this.restoreSnap();
    this.targetPage = null;
    // WebKit does not re-snap when snapping comes back on after an animated scroll, and an
    // interrupted scroll can stop between pages: settle on the nearest page explicitly.
    const position = this.position();
    if (this.nPages() > 0 && Math.abs(position - Math.round(position)) * this.distance() >= 1) {
      this.scrollTo(Math.round(position));
      return;
    }
    const page = this.currentPage();
    if (page !== this.lastPage && this.nPages() > 0) {
      this.lastPage = page;
      this.pageChanged.emit(page);
    }
  }

  /** adw-carousel.c keynav_cb / keynav_bounds_cb. */
  protected onKeydown(event: KeyboardEvent): void {
    if (!this.interactive() || this.nPages() === 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    if (isEditable(event.target)) return;
    const current = this.targetPage ?? this.currentPage();
    let target: number | null = null;
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowRight':
        if (this.vertical) return;
        target = current + ((event.key === 'ArrowRight') !== this.rtl ? 1 : -1);
        break;
      case 'ArrowUp':
      case 'ArrowDown':
        if (!this.vertical) return;
        target = current + (event.key === 'ArrowDown' ? 1 : -1);
        break;
      case 'PageUp':
        target = current - 1;
        break;
      case 'PageDown':
        target = current + 1;
        break;
      case 'Home':
        target = 0;
        break;
      case 'End':
        target = this.nPages() - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    this.scrollTo(Math.max(0, Math.min(target, this.nPages() - 1)));
  }

  /**
   * adw-carousel.c scroll_cb: a mouse wheel turns one page per step, vertical wheels too.
   * Touchpads scroll natively. The browser does not say which device sent an event, so each
   * gesture is classified on its first event (line or page deltas, a large first step or a
   * legacy 120-unit wheel delta mean a wheel) and keeps that class until it pauses: a
   * touchpad flick's large momentum events must not turn into page turns half-way.
   */
  protected onWheel(event: WheelEvent): void {
    if (!this.interactive() || this.nPages() === 0 || event.ctrlKey) return;
    const delta = this.logicalDelta(event);
    let gesture = this.wheelGesture;
    if (!gesture || this.startsNewGesture(gesture, event, delta)) {
      this.releaseSwipe();
      gesture = this.wheelGesture = {
        kind: isWheelEvent(event) ? 'wheel' : 'touchpad',
        last: event.timeStamp,
        startPage: this.currentPage(),
        lastDelta: 0,
        held: false,
      };
    }
    gesture.last = event.timeStamp;
    if (delta !== 0) gesture.lastDelta = delta;
    if (gesture.kind === 'touchpad') {
      this.limitSwipe(event, gesture, delta);
      return;
    }
    if (!this.allowScrollWheel()) return;
    event.preventDefault();
    if (event.timeStamp < this.wheelBlockedUntil) return;
    let step = event.deltaY > 0 ? 1 : event.deltaY < 0 ? -1 : 0;
    if (step === 0 && !this.vertical) step = (event.deltaX > 0 ? 1 : event.deltaX < 0 ? -1 : 0) * (this.rtl ? -1 : 1);
    if (step === 0) return;
    this.wheelBlockedUntil = event.timeStamp + SCROLL_TIMEOUT_DURATION;
    this.scrollTo(Math.max(0, Math.min((this.targetPage ?? this.currentPage()) + step, this.nPages() - 1)));
  }

  /** A wheel event's step along the carousel in px, positive towards later pages; 0 if it is mostly across. */
  private logicalDelta(event: WheelEvent): number {
    const along = this.vertical ? event.deltaY : event.deltaX;
    const across = this.vertical ? event.deltaX : event.deltaY;
    if (Math.abs(across) > Math.abs(along)) return 0;
    return this.rtl ? -along : along;
  }

  private startsNewGesture(gesture: WheelGesture, event: WheelEvent, delta: number): boolean {
    const gap = event.timeStamp - gesture.last;
    if (gap > WHEEL_GESTURE_GAP) return true;
    if (gesture.kind !== 'touchpad' || delta === 0) return false;
    if (gesture.lastDelta !== 0 && Math.sign(delta) !== Math.sign(gesture.lastDelta)) return true;
    // A slow swipe pauses mid-way with small steps too: only a carousel resting on a page restarts.
    const position = this.position();
    const atRest = Math.abs(position - Math.round(position)) * this.distance() < 2;
    return atRest && gap >= SWIPE_RESTART_GAP && Math.abs(delta) <= SWIPE_RESTART_MAX_DELTA;
  }

  /**
   * One page per touchpad swipe (decision 0048). `scroll-snap-stop: always` does not stop trackpad
   * momentum in Chromium, so a swipe that would pass the neighbouring page is stopped on it: the
   * step is cancelled where the browser lets it be (Chromium only lets the first event of a scroll
   * be cancelled), and the viewport is held on that page until the swipe's momentum has ended.
   */
  private limitSwipe(event: WheelEvent, gesture: WheelGesture, delta: number): void {
    if (gesture.held) {
      if (event.cancelable) event.preventDefault();
      this.scheduleRelease();
      return;
    }
    if (delta === 0) return;
    const lo = Math.max(0, gesture.startPage - 1);
    const hi = Math.min(this.nPages() - 1, gesture.startPage + 1);
    const projected = this.position() + (SWIPE_LOOKAHEAD * delta) / this.distance();
    if (projected >= lo && projected <= hi) return;
    if (event.cancelable) event.preventDefault();
    this.holdSwipe(gesture, projected > hi ? hi : lo);
  }

  /** Native scrolling ran past the limit (an uncancellable step): hold the swipe on the limit page. */
  private checkSwipeLimit(): void {
    const gesture = this.wheelGesture;
    if (!gesture || gesture.kind !== 'touchpad' || gesture.held || this.dragging()) return;
    const lo = Math.max(0, gesture.startPage - 1);
    const hi = Math.min(this.nPages() - 1, gesture.startPage + 1);
    const position = this.position();
    if (position > hi) this.holdSwipe(gesture, hi);
    else if (position < lo) this.holdSwipe(gesture, lo);
  }

  private holdSwipe(gesture: WheelGesture, page: number): void {
    gesture.held = true;
    this.swipeHeld.set(true);
    this.scrollTo(page, false);
    this.scheduleRelease();
  }

  private scheduleRelease(): void {
    if (this.releaseTimer) clearTimeout(this.releaseTimer);
    this.releaseTimer = setTimeout(() => this.releaseSwipe(), SWIPE_RELEASE_DELAY);
  }

  private releaseSwipe(): void {
    if (this.releaseTimer) clearTimeout(this.releaseTimer);
    this.releaseTimer = null;
    if (this.wheelGesture) this.wheelGesture.held = false;
    this.swipeHeld.set(false);
  }

  /** Mouse drags go through the swipe tracker; touch stays native scrolling. */
  private attachMouseDrag(viewport: HTMLElement): void {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const carousel = this;
    const swipeable: __Swipeable = {
      // Read on every drag, so they follow the inputs.
      get orientation() {
        return carousel.orientation();
      },
      // One page per swipe, always: AdwCarousel:allow-long-swipes is not offered (decision 0048).
      allowLongSwipes: false,
      allowMouseDrag: true,
      reversed: () => this.rtl,
      distance: () => this.distance(),
      snapPoints: () => Array.from({ length: this.nPages() }, (_, i) => i),
      progress: () => this.position(),
      canStart: () => this.interactive() && this.allowMouseDrag() && this.nPages() > 1,
      begin: () => {
        // Snapping would pull every step of the drag back to a page.
        viewport.style.scrollSnapType = 'none';
        this.dragging.set(true);
      },
      update: (progress) => {
        const offset = progress * this.distance();
        if (this.vertical) viewport.scrollTop = offset;
        else viewport.scrollLeft = this.rtl ? -offset : offset;
      },
      end: (_velocity, to) => {
        this.dragging.set(false);
        // Scroll first, then let snapping back: turned on while the drag sits between pages, it
        // snaps to the nearer page (usually the one the drag left) before the animation starts,
        // so a short drag jumped back and then crossed the page again.
        this.scrollTo(Math.round(to));
        if (!this.snapTimer) this.restoreSnap();
      },
    };
    const tracker = new __SwipeTracker(swipeable);
    let start: { id: number; x: number; y: number } | null = null;

    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.button !== 0 || isEditable(event.target)) return;
      start = { id: event.pointerId, x: event.clientX, y: event.clientY };
    };
    const onMove = (event: PointerEvent) => {
      if (!start || event.pointerId !== start.id) return;
      const was = tracker.swiping;
      const target = event.target instanceof Element ? event.target : null;
      if (tracker.move(event.clientX - start.x, event.clientY - start.y, event.timeStamp, target, { ...start, pointer: 'mouse' })) {
        if (!was && tracker.swiping) viewport.setPointerCapture?.(event.pointerId);
        event.preventDefault();
      } else if (!tracker.tracking) {
        tracker.cancel(event.timeStamp);
        start = null;
      }
    };
    const onUp = (event: PointerEvent) => {
      if (!start || event.pointerId !== start.id) return;
      start = null;
      const swiped = tracker.swiping;
      if (event.type === 'pointercancel') tracker.cancel(event.timeStamp);
      else tracker.release(event.timeStamp);
      if (swiped) viewport.addEventListener('click', (e) => e.stopPropagation(), { capture: true, once: true });
    };
    viewport.addEventListener('pointerdown', onDown);
    viewport.addEventListener('pointermove', onMove);
    viewport.addEventListener('pointerup', onUp);
    viewport.addEventListener('pointercancel', onUp);
    this.destroyRef.onDestroy(() => {
      viewport.removeEventListener('pointerdown', onDown);
      viewport.removeEventListener('pointermove', onMove);
      viewport.removeEventListener('pointerup', onUp);
      viewport.removeEventListener('pointercancel', onUp);
    });
  }
}

/** Whether a gesture's first wheel event came from a mouse wheel rather than a touchpad. */
function isWheelEvent(event: WheelEvent): boolean {
  if (event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL) return true;
  if (Math.max(Math.abs(event.deltaX), Math.abs(event.deltaY)) >= 50) return true;
  // Chromium and WebKit still report the legacy wheelDelta: notches of 120 for a wheel.
  const legacy = (event as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY;
  return event.deltaX === 0 && typeof legacy === 'number' && legacy !== 0 && legacy % 120 === 0;
}
