// SPDX-License-Identifier: LGPL-3.0-or-later
import { SwipeTracker, attachSwipeTracker, type Swipeable } from './swipe-tracker';

/** A swipeable recording its signals: 300 px per unit of progress, snap points as given. */
function swipeable(points: number[], extra: Partial<Swipeable> = {}) {
  const log: string[] = [];
  const s: Swipeable & { log: string[]; last: { velocity: number; to: number } | null; progressValue: number } = {
    orientation: 'horizontal',
    distance: () => 300,
    snapPoints: () => points,
    progress: () => s.progressValue,
    progressValue: 0,
    log,
    last: null,
    prepare: (d) => void log.push(`prepare ${d}`),
    begin: () => void log.push('begin'),
    update: (p) => void log.push(`update ${p.toFixed(3)}`),
    end: (velocity, to) => {
      s.last = { velocity, to };
      log.push(`end ${to}`);
    },
    ...extra,
  };
  return s;
}

/** Drags by `dx` in steps of `step` px every `dt` ms, starting at t = 0. */
function drag(tracker: SwipeTracker, dx: number, step: number, dt: number, dy = 0): number {
  let t = 0;
  let x = 0;
  while (Math.abs(x) < Math.abs(dx)) {
    x += Math.sign(dx) * step;
    t += dt;
    tracker.move(x, dy, t);
  }
  return t;
}

describe('SwipeTracker', () => {
  it('waits for the 16 px threshold, then follows the finger in progress units', () => {
    const s = swipeable([-1, 0]);
    const tracker = new SwipeTracker(s);
    expect(tracker.move(10, 0, 10)).toBe(true); // finger right = back (-1)
    expect(s.log).toEqual(['prepare -1']);
    tracker.move(20, 0, 20);
    expect(s.log).toEqual(['prepare -1', 'begin']);
    tracker.move(80, 0, 30); // 60 px past the threshold point
    expect(s.log.at(-1)).toBe('update -0.200');
  });

  it('rejects a drag along the other axis, or one that would only overshoot', () => {
    const s = swipeable([-1, 0]);
    const tracker = new SwipeTracker(s);
    expect(tracker.move(2, 10, 10)).toBe(false);
    expect(s.log).toEqual([]);
    tracker.release(20);
    // Finger left = forward, but there is nothing past 0 and no overshoot.
    expect(tracker.move(-10, 0, 10)).toBe(true);
    expect(tracker.move(-20, 0, 20)).toBe(false);
    expect(s.log.at(-1)).toBe('end 0');
  });

  it('mirrors the direction when reversed (RTL)', () => {
    const s = swipeable([-1, 0], { reversed: () => true });
    const tracker = new SwipeTracker(s);
    tracker.move(-10, 0, 10);
    expect(s.log).toEqual(['prepare -1']);
  });

  it('asks canStart, so content that scrolls keeps the drag', () => {
    const s = swipeable([-1, 0], { canStart: () => false });
    expect(new SwipeTracker(s).move(10, 0, 10)).toBe(false);
  });

  it('snaps a slow release to the closest point', () => {
    const s = swipeable([-1, 0]);
    const tracker = new SwipeTracker(s);
    const t = drag(tracker, 100, 2, 20); // slow: 0.1 px/ms
    tracker.release(t);
    expect(s.last!.to).toBe(0); // 84 px past the threshold is less than half of 300
    const s2 = swipeable([-1, 0]);
    const tracker2 = new SwipeTracker(s2);
    tracker2.release(drag(tracker2, 220, 2, 20));
    expect(s2.last!.to).toBe(-1);
  });

  it('a fast fling leaves the starting point even when short', () => {
    const s = swipeable([-1, 0]);
    const tracker = new SwipeTracker(s);
    const t = drag(tracker, 60, 10, 10); // 1 px/ms
    tracker.release(t);
    expect(s.last!.velocity).toBeLessThan(-0.3);
    expect(s.last!.to).toBe(-1);
  });

  it('a cancelled swipe returns to its cancel progress', () => {
    const s = swipeable([-1, 0], { cancelProgress: () => 0 });
    const tracker = new SwipeTracker(s);
    drag(tracker, 250, 10, 10);
    tracker.cancel(500);
    expect(s.last!.to).toBe(0);
  });

  it('stops at the bounds without overshoot and rubber-bands with it', () => {
    const s = swipeable([-1, 0]);
    const tracker = new SwipeTracker(s);
    drag(tracker, 500, 10, 10);
    expect(s.log.at(-1)).toBe('update -1.000');
    const s2 = swipeable([0, 1], { upperOvershoot: () => true });
    const tracker2 = new SwipeTracker(s2);
    drag(tracker2, -500, 10, 10);
    const last = Number(s2.log.at(-1)!.split(' ')[1]);
    expect(last).toBeGreaterThan(1);
    expect(last).toBeLessThan(1.1);
  });

  it('without long swipes, only reaches the neighbouring snap points', () => {
    const s = swipeable([0, 1, 2, 3]);
    s.progressValue = 1;
    const tracker = new SwipeTracker(s);
    drag(tracker, -1000, 10, 10);
    expect(s.log.at(-1)).toBe('update 2.000');
  });
});

describe('attachSwipeTracker', () => {
  const touch = (type: string, el: HTMLElement, x: number, y = 0, time = 0) => {
    const t = { identifier: 1, clientX: x, clientY: y, target: el } as unknown as Touch;
    const event = new Event(type, { bubbles: true, cancelable: true }) as TouchEvent;
    Object.defineProperties(event, {
      touches: { value: type === 'touchend' ? [] : [t] },
      changedTouches: { value: [t] },
      timeStamp: { value: time },
    });
    el.dispatchEvent(event);
    return event;
  };

  it('stops scrolling once a touch is a swipe, and leaves other touches alone', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    const s = swipeable([-1, 0]);
    const off = attachSwipeTracker(el, s);
    touch('touchstart', el, 0);
    expect(touch('touchmove', el, 5, 0, 10).defaultPrevented).toBe(true);
    touch('touchmove', el, 100, 0, 20);
    touch('touchend', el, 100, 0, 30);
    expect(s.log).toContain('begin');
    expect(s.log.at(-1)).toMatch(/^end/);

    s.log.length = 0;
    touch('touchstart', el, 0);
    expect(touch('touchmove', el, 1, 8, 10).defaultPrevented).toBe(false); // vertical: the page scrolls
    touch('touchend', el, 1, 8, 20);
    // The next touch swipes again (the rejected one did not stick).
    touch('touchstart', el, 0);
    expect(touch('touchmove', el, 5, 0, 10).defaultPrevented).toBe(true);
    off();
    el.remove();
  });
});
