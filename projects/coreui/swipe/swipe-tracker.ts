// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from libadwaita src/adw-swipe-tracker.c and src/adw-swipeable.c (LGPL-2.1-or-later),
// used under LGPL-3.0-or-later.

// adw-swipe-tracker.c constants (touch values; touchpads scroll natively on the web).
const EVENT_HISTORY_THRESHOLD_MS = 150;
const VELOCITY_THRESHOLD_TOUCH = 0.3;
const DECELERATION_TOUCH = 0.998;
const VELOCITY_CURVE_THRESHOLD = 2;
const DECELERATION_PARABOLA_MULTIPLIER = 0.35;
/** The edge strip an edge swipe starts in, px (CPUI_SWIPE_BORDER). */
export const SWIPE_BORDER = 32;
/** How far a touch moves before the swipe begins (DRAG_THRESHOLD_DISTANCE). */
export const SWIPE_DRAG_THRESHOLD = 16;
const EPSILON = 0.005;
const OVERSHOOT_DISTANCE_MULTIPLIER = 0.1;

/** A swipe's direction: 1 forward, -1 back (CpuiNavigationDirection), in reading order. */
export type SwipeDirection = 1 | -1;

/** What a swipeable widget tells the tracker (CpuiSwipeable), and the tracker's signals. */
export interface Swipeable {
  /** Along which axis swipes move. */
  readonly orientation: 'horizontal' | 'vertical';
  /** Swipe direction mirrored: right-to-left text for horizontal swipes (CpuiSwipeTracker:reversed). */
  reversed?(): boolean;
  /** How many px a progress of 1 is (adw_swipeable_get_distance). */
  distance(): number;
  /** The points a swipe can end at, ascending (adw_swipeable_get_snap_points). */
  snapPoints(): readonly number[];
  /** The progress when the swipe starts (adw_swipeable_get_progress). */
  progress(): number;
  /** Where a cancelled swipe returns to (adw_swipeable_get_cancel_progress). Default: the starting progress. */
  cancelProgress?(): number;
  /** Whether a swipe may go past the neighbouring snap points (CpuiSwipeTracker:allow-long-swipes). */
  readonly allowLongSwipes?: boolean;
  /** Whether a mouse drag swipes too, not only touch (CpuiSwipeTracker:allow-mouse-drag). */
  readonly allowMouseDrag?: boolean;
  /** Rubber-band past the first / last snap point (lower-overshoot / upper-overshoot). */
  lowerOvershoot?(): boolean;
  upperOvershoot?(): boolean;
  /**
   * Whether a swipe in `direction` may start from this element, at this point
   * (client coordinates; adw_swipeable_get_swipe_area): false hands the touch
   * back to the page (e.g. it is in something that scrolls that way).
   */
  canStart?(direction: SwipeDirection, target: Element | null, start: SwipeStart): boolean;

  /** A swipe in `direction` may start; set up what it reveals (CpuiSwipeTracker::prepare). */
  prepare?(direction: SwipeDirection): void;
  /** The swipe began: past the threshold (::begin-swipe). */
  begin?(): void;
  /** The progress changed (::update-swipe). */
  update(progress: number): void;
  /** The swipe ended; animate to `to` (::end-swipe). `velocity` is in px/ms, as upstream. */
  end(velocity: number, to: number): void;
}

type State = 'none' | 'pending' | 'scrolling' | 'rejected';

/** Where a drag started (client coordinates) and with what. */
export interface SwipeStart {
  x: number;
  y: number;
  pointer: 'touch' | 'mouse';
}

/**
 * CpuiSwipeTracker's logic, without input handling: feed it the offset of a
 * drag from its start and it emits prepare / begin / update / end on the
 * swipeable, with libadwaita's snapping, velocity projection and overshoot.
 * `attachSwipeTracker` connects it to touch (and mouse) events. Internal.
 */
export class SwipeTracker {
  private state: State = 'none';
  private initialProgress = 0;
  private currentProgress = 0;
  private prevOffset = 0;
  private cancelled = false;
  private history: { delta: number; time: number }[] = [];

  constructor(private readonly swipeable: Swipeable) {}

  /** Whether a swipe has begun (past the threshold) and not ended. */
  get swiping(): boolean {
    return this.state === 'scrolling';
  }

  /** Whether the tracker follows a drag (pending or swiping): its moves should not scroll the page. */
  get tracking(): boolean {
    return this.state === 'pending' || this.state === 'scrolling';
  }

  /**
   * The pointer moved by (dx, dy) px from where the drag started, at `time` ms.
   * Returns false when the drag is not a swipe (wrong axis, not allowed here):
   * leave the event to the page.
   */
  move(dx: number, dy: number, time: number, target: Element | null = null, start: SwipeStart = { x: 0, y: 0, pointer: 'touch' }): boolean {
    if (this.state === 'rejected') return false;
    const vertical = this.swipeable.orientation === 'vertical';
    let offset = vertical ? dy : dx;
    if (!this.swipeable.reversed?.()) offset = -offset;
    const delta = offset - this.prevOffset;
    this.prevOffset = offset;
    const offsetVertical = Math.abs(dy) > Math.abs(dx);
    this.appendToHistory(delta, time);

    if (this.state === 'none') {
      const direction: SwipeDirection = offset > 0 ? 1 : -1;
      if (vertical !== offsetVertical || offset === 0 || this.swipeable.canStart?.(direction, target, start) === false) {
        this.state = 'rejected';
        return false;
      }
      this.swipeable.prepare?.(direction);
      this.initialProgress = this.swipeable.progress();
      this.currentProgress = this.initialProgress;
      this.state = 'pending';
    }

    if (this.state === 'pending') {
      if (Math.hypot(dx, dy) < SWIPE_DRAG_THRESHOLD) return true;
      const points = this.swipeable.snapPoints();
      const first = points[0] ?? 0;
      const last = points[points.length - 1] ?? 0;
      const overLower = offset < 0 && this.currentProgress <= first;
      const overUpper = offset > 0 && this.currentProgress >= last;
      if (
        first === last ||
        (!this.swipeable.lowerOvershoot?.() && overLower) ||
        (!this.swipeable.upperOvershoot?.() && overUpper)
      ) {
        this.cancel(time);
        this.state = 'rejected';
        return false;
      }
      this.state = 'scrolling';
      this.swipeable.begin?.();
      // The threshold's distance does not move the content (gesture_begin resets prev_offset).
      this.prevOffset = offset;
      return true;
    }

    this.update(delta / (this.swipeable.distance() || 1));
    return true;
  }

  /** The drag ended (touch lifted, mouse released). */
  release(time: number): void {
    if (this.state === 'scrolling') this.finish(time);
    else if (this.state === 'pending') this.cancel(time);
    this.reset();
  }

  /** The drag was taken away (touchcancel, pointercancel): back to where it started. */
  cancel(time: number): void {
    if (this.state === 'pending' || this.state === 'scrolling') {
      this.cancelled = true;
      this.finish(time);
    }
    this.reset();
  }

  private update(delta: number): void {
    const [lower, upper] = this.bounds();
    let progress = this.currentProgress + delta;
    this.currentProgress = progress;
    if (progress < lower) {
      if (this.swipeable.lowerOvershoot?.()) progress = lower - this.adjustForOvershoot(lower - progress);
      else progress = this.currentProgress = lower;
    }
    if (progress > upper) {
      if (this.swipeable.upperOvershoot?.()) progress = upper + this.adjustForOvershoot(progress - upper);
      else progress = this.currentProgress = upper;
    }
    this.swipeable.update(progress);
  }

  private finish(time: number): void {
    this.trimHistory(time);
    const velocity = this.velocity();
    this.swipeable.end(velocity, this.endProgress(velocity));
  }

  private reset(): void {
    this.state = 'none';
    this.prevOffset = 0;
    this.initialProgress = 0;
    this.currentProgress = 0;
    this.history = [];
    this.cancelled = false;
  }

  /** get_bounds / get_range: how far this swipe may go. */
  private bounds(): [number, number] {
    const points = this.swipeable.snapPoints();
    if (this.swipeable.allowLongSwipes) return [points[0] ?? 0, points[points.length - 1] ?? 0];
    const pos = this.initialProgress;
    const closest = closestPoint(points, pos);
    let prev: number;
    let next: number;
    if (Math.abs(points[closest]! - pos) < EPSILON) {
      prev = next = closest;
    } else {
      prev = previousPoint(points, pos);
      next = nextPoint(points, pos);
    }
    return [points[Math.max(prev - 1, 0)]!, points[Math.min(next + 1, points.length - 1)]!];
  }

  private adjustForOvershoot(amount: number): number {
    const d = this.swipeable.distance() * OVERSHOOT_DISTANCE_MULTIPLIER;
    return (1 - 1 / (1 + amount * d)) / d;
  }

  private appendToHistory(delta: number, time: number): void {
    this.trimHistory(time);
    this.history.push({ delta, time });
  }

  private trimHistory(time: number): void {
    const threshold = time - EVENT_HISTORY_THRESHOLD_MS;
    const i = this.history.findIndex((r) => r.time >= threshold);
    this.history = i < 0 ? [] : this.history.slice(i);
  }

  /** calculate_velocity: px/ms over the last 150 ms, damped while overshooting. */
  private velocity(): number {
    if (this.history.length < 2) return 0;
    const first = this.history[0]!.time;
    const last = this.history[this.history.length - 1]!.time;
    if (first === last) return 0;
    const total = this.history.slice(1).reduce((sum, r) => sum + r.delta, 0);
    let velocity = total / (last - first);
    const [lower, upper] = this.bounds();
    const p = this.currentProgress;
    if (p <= lower) {
      if (this.swipeable.lowerOvershoot?.() && p > lower) velocity *= this.adjustForOvershoot(lower - p) / (lower - p);
      else if (velocity < 0) velocity = 0;
    }
    if (p >= upper) {
      if (this.swipeable.upperOvershoot?.() && p < upper) velocity *= this.adjustForOvershoot(p - upper) / (p - upper);
      else if (velocity > 0) velocity = 0;
    }
    return velocity;
  }

  /** get_end_progress: the snap point a release goes to, projecting a fast swipe forward. */
  private endProgress(velocity: number): number {
    if (this.cancelled) return this.swipeable.cancelProgress?.() ?? this.initialProgress;
    const points = this.swipeable.snapPoints();
    const [lower, upper] = this.bounds();
    const clamp = (v: number) => Math.min(Math.max(v, lower), upper);
    if (Math.abs(velocity) < VELOCITY_THRESHOLD_TOUCH) {
      return clamp(points[closestPoint(points, this.currentProgress)]!);
    }
    const slope = DECELERATION_TOUCH / (1 - DECELERATION_TOUCH) / 1000;
    let pos: number;
    const speed = Math.abs(velocity);
    if (speed > VELOCITY_CURVE_THRESHOLD) {
      const c = slope / 2 / DECELERATION_PARABOLA_MULTIPLIER;
      const x = speed - VELOCITY_CURVE_THRESHOLD + c;
      pos = DECELERATION_PARABOLA_MULTIPLIER * x * x - DECELERATION_PARABOLA_MULTIPLIER * c * c + slope * VELOCITY_CURVE_THRESHOLD;
    } else {
      pos = speed * slope;
    }
    pos = clamp(pos * Math.sign(velocity) + this.currentProgress);
    // find_point_for_projection: a fling always leaves the starting point.
    const initial = closestPoint(points, this.initialProgress);
    const prev = previousPoint(points, pos);
    const next = nextPoint(points, pos);
    const index = (velocity > 0 ? prev : next) === initial ? (velocity > 0 ? next : prev) : closestPoint(points, pos);
    return points[index] ?? clamp(pos);
  }
}

function closestPoint(points: readonly number[], pos: number): number {
  let min = 0;
  for (let i = 1; i < points.length; i++) if (Math.abs(points[i]! - pos) < Math.abs(points[min]! - pos)) min = i;
  return min;
}

function nextPoint(points: readonly number[], pos: number): number {
  return points.findIndex((p) => p >= pos);
}

function previousPoint(points: readonly number[], pos: number): number {
  for (let i = points.length - 1; i >= 0; i--) if (points[i]! <= pos) return i;
  return -1;
}

/**
 * Whether something between `target` and `root` can scroll along the swipe's
 * axis in the direction the finger moves (the page scrolls then, not the
 * swipe; GTK's scrolled windows take such drags first). `toward` is the sign of
 * the finger's movement in px (+1 right / down).
 */
export function scrollsAlong(target: Element | null, root: Element, axis: 'x' | 'y', toward: number): boolean {
  for (let el = target; el && el !== root.parentElement; el = el.parentElement) {
    // The element's own computed direction, not Directionality: it decides which way its scrollLeft runs.
    const rtl = axis === 'x' && getComputedStyle(el).direction === 'rtl';
    // Finger moving right / down scrolls toward the start (left in RTL: toward the start there too).
    const towardStart = rtl ? toward < 0 : toward > 0;
    const pos = Math.abs(axis === 'x' ? el.scrollLeft : el.scrollTop);
    // Scrolled away from the start: it can always scroll back.
    if (towardStart && pos >= 1) return true;
    if (!towardStart) {
      const size = axis === 'x' ? el.clientWidth : el.clientHeight;
      const scrollSize = axis === 'x' ? el.scrollWidth : el.scrollHeight;
      const overflow = getComputedStyle(el)[axis === 'x' ? 'overflowX' : 'overflowY'];
      if (scrollSize > size && (overflow === 'auto' || overflow === 'scroll') && pos + size < scrollSize - 1) return true;
    }
    if (el === root) break;
  }
  return false;
}

/**
 * Connects a tracker to an element's touch events (and mouse drags when the
 * swipeable allows them). A touch that becomes a swipe stops the page from
 * scrolling from its first move; one that does not is left alone. Returns a
 * function that disconnects it. Browser only.
 */
export function attachSwipeTracker(element: HTMLElement, swipeable: Swipeable): () => void {
  const tracker = new SwipeTracker(swipeable);
  let touch: (SwipeStart & { id: number }) | null = null;
  let mouse: (SwipeStart & { id: number }) | null = null;

  const onTouchStart = (event: TouchEvent) => {
    if (event.touches.length !== 1 || mouse) {
      if (touch) tracker.cancel(event.timeStamp);
      touch = null;
      return;
    }
    const t = event.touches[0]!;
    touch = { id: t.identifier, x: t.clientX, y: t.clientY, pointer: 'touch' };
  };
  const onTouchMove = (event: TouchEvent) => {
    const start = touch;
    const t = start && Array.from(event.changedTouches).find((c) => c.identifier === start.id);
    if (!start || !t) return;
    const target = event.target instanceof Element ? event.target : null;
    // A swipeable inside this one took the touch first.
    if (event.defaultPrevented && !tracker.tracking) {
      tracker.cancel(event.timeStamp);
      touch = null;
      return;
    }
    if (tracker.move(t.clientX - start.x, t.clientY - start.y, event.timeStamp, target, start)) {
      if (event.cancelable) event.preventDefault();
    } else if (!tracker.tracking) {
      tracker.cancel(event.timeStamp); // not a swipe: ready for the next touch
      touch = null;
    }
  };
  const onTouchEnd = (event: TouchEvent) => {
    const start = touch;
    if (!start || !Array.from(event.changedTouches).some((c) => c.identifier === start.id)) return;
    touch = null;
    if (event.type === 'touchcancel') tracker.cancel(event.timeStamp);
    else tracker.release(event.timeStamp);
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || touch) return;
    mouse = { id: event.pointerId, x: event.clientX, y: event.clientY, pointer: 'mouse' };
  };
  const onPointerMove = (event: PointerEvent) => {
    if (!mouse || event.pointerId !== mouse.id) return;
    const target = event.target instanceof Element ? event.target : null;
    const wasSwiping = tracker.swiping;
    if (tracker.move(event.clientX - mouse.x, event.clientY - mouse.y, event.timeStamp, target, mouse)) {
      if (!wasSwiping && tracker.swiping) element.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    } else if (!tracker.tracking) {
      tracker.cancel(event.timeStamp);
      mouse = null;
    }
  };
  const onPointerUp = (event: PointerEvent) => {
    if (!mouse || event.pointerId !== mouse.id) return;
    mouse = null;
    const swiped = tracker.swiping;
    if (event.type === 'pointercancel') tracker.cancel(event.timeStamp);
    else tracker.release(event.timeStamp);
    // A drag that swiped is not also a click on what it started on.
    if (swiped) element.addEventListener('click', (e) => e.stopPropagation(), { capture: true, once: true });
  };

  element.addEventListener('touchstart', onTouchStart, { passive: true });
  element.addEventListener('touchmove', onTouchMove, { passive: false });
  element.addEventListener('touchend', onTouchEnd);
  element.addEventListener('touchcancel', onTouchEnd);
  if (swipeable.allowMouseDrag) {
    element.addEventListener('pointerdown', onPointerDown);
    element.addEventListener('pointermove', onPointerMove);
    element.addEventListener('pointerup', onPointerUp);
    element.addEventListener('pointercancel', onPointerUp);
  }
  return () => {
    element.removeEventListener('touchstart', onTouchStart);
    element.removeEventListener('touchmove', onTouchMove);
    element.removeEventListener('touchend', onTouchEnd);
    element.removeEventListener('touchcancel', onTouchEnd);
    element.removeEventListener('pointerdown', onPointerDown);
    element.removeEventListener('pointermove', onPointerMove);
    element.removeEventListener('pointerup', onPointerUp);
    element.removeEventListener('pointercancel', onPointerUp);
  };
}
