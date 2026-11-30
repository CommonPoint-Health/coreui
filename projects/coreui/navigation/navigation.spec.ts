// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, type OnDestroy, inject, signal } from '@angular/core';
import { TestKey } from '@angular/cdk/testing';
import { Dir } from '@angular/cdk/bidi';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { CpuiHeaderBar } from 'commonpoint-health-coreui/header-bar';
import { CpuiHeaderBarHarness } from 'commonpoint-health-coreui/header-bar/testing';
import { CpuiTooltipHarness } from 'commonpoint-health-coreui/tooltip/testing';
import { CPUI_NAVIGATION_PAGE, CpuiNavigationPage, CpuiNavigationPageContent } from './navigation-page';
import { CpuiNavigationSplitView } from './navigation-split-view';
import { CpuiNavigationView } from './navigation-view';
import { CpuiOverlaySplitView } from './overlay-split-view';
import { CPUI_SPLIT_VIEW_PANE, CpuiSplitContent, CpuiSplitSidebar } from './split-view-base';
import {
  CpuiNavigationSplitViewHarness,
  CpuiNavigationViewHarness,
  CpuiOverlaySplitViewHarness,
} from './testing/navigation-harness';

/** Stands in for a header bar: reads the page it is in (convergence hook). */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'test-header',
  template: `
    <header>
      @if (page.canGoBack()) {
        <button class="back" (click)="page.goBack()">Back</button>
      }
      <h2>{{ page.title() }}</h2>
      <span class="pane">{{ pane?.pane }}</span>
    </header>
  `,
})
class TestHeader {
  readonly page = inject(CPUI_NAVIGATION_PAGE);
  readonly pane = inject(CPUI_SPLIT_VIEW_PANE, { optional: true });
}

let created = 0;
let destroyed = 0;
@Component({ selector: 'test-lazy', template: 'Lazy details' })
class Lazy implements OnDestroy {
  constructor() {
    created++;
    inject(CpuiNavigationPage); // created inside its page
  }
  ngOnDestroy(): void {
    destroyed++;
  }
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiNavigationView, CpuiNavigationPage, CpuiNavigationPageContent, TestHeader, Lazy, Dir],
  template: `
    <cpui-navigation-view #nav [(navigationStack)]="stack" [animateTransitions]="false" [nextPage]="next()" [dir]="dir()"
                         (pushed)="events.push('pushed ' + $event.tag())" (popped)="events.push('popped ' + $event.tag())"
                         (replaced)="events.push('replaced')">
      <cpui-navigation-page title="Patients" tag="list"
                           (showing)="pageEvents.push('showing list')" (shown)="pageEvents.push('shown list')"
                           (hiding)="pageEvents.push('hiding list')" (hidden)="pageEvents.push('hidden list')">
        <test-header />
        <button class="open" (click)="nav.push('chart')">Open</button>
      </cpui-navigation-page>
      <cpui-navigation-page title="Chart" tag="chart"
                           (showing)="pageEvents.push('showing chart')" (shown)="pageEvents.push('shown chart')"
                           (hiding)="pageEvents.push('hiding chart')" (hidden)="pageEvents.push('hidden chart')">
        <test-header />
        <button class="first">Orders</button>
      </cpui-navigation-page>
      <cpui-navigation-page title="Details" tag="details" [canPop]="canPop()">
        <test-header />
        <ng-template cpuiNavigationPageContent><test-lazy /></ng-template>
      </cpui-navigation-page>
    </cpui-navigation-view>
  `,
})
class ViewHost {
  readonly stack = signal<readonly string[]>([]);
  readonly canPop = signal(true);
  readonly next = signal<string | null>(null);
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly events: string[] = [];
  readonly pageEvents: string[] = [];
}

/** A one-finger touch moving horizontally by `xs` px from 0 on `target`, `dt` ms apart. */
function swipe(target: Element, xs: number[], dt = 16, end: 'touchend' | null = 'touchend', from = 0) {
  const send = (type: string, x: number, time: number) => {
    const t = { identifier: 7, clientX: from + x, clientY: 0, target } as unknown as Touch;
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperties(event, {
      touches: { value: type === 'touchstart' || type === 'touchmove' ? [t] : [] },
      changedTouches: { value: [t] },
      timeStamp: { value: time },
    });
    target.dispatchEvent(event);
  };
  send('touchstart', 0, 0);
  xs.forEach((x, i) => send('touchmove', x, (i + 1) * dt));
  const release = () => send('touchend', xs.at(-1) ?? 0, (xs.length + 1) * dt);
  if (end) release();
  return release;
}

describe('CpuiNavigationView', () => {
  function setup() {
    const fixture = TestBed.createComponent(ViewHost);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const el = fixture.nativeElement as HTMLElement;
    const nav = fixture.debugElement.children[0]!.injector.get(CpuiNavigationView);
    return { fixture, el, nav, host: fixture.componentInstance, view: () => loader.getHarness(CpuiNavigationViewHarness) };
  }

  it('shows the first page as the root; pages are groups named by their title', async () => {
    const { el, view } = setup();
    expect(await (await view()).getShownPageTitles()).toEqual(['Patients']);
    expect(el.querySelector('.cpui-navigation-page')!.getAttribute('role')).toBe('group');
    // The root has no back button.
    expect(el.querySelector('.back')).toBeNull();
  });

  it('pushes and pops by tag, emits pushed / popped and updates the stack', async () => {
    const { fixture, el, host, nav, view } = setup();
    el.querySelector<HTMLButtonElement>('.open')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.stack()).toEqual(['list', 'chart']);
    expect(await (await view()).getVisiblePageTitle()).toBe('Chart');
    expect(host.events).toEqual(['pushed chart']);
    nav.push('details');
    nav.push('details'); // already in the stack: ignored
    fixture.detectChanges();
    expect(host.stack()).toEqual(['list', 'chart', 'details']);
    expect(nav.popToTag('list')).toBe(true);
    fixture.detectChanges();
    expect(host.stack()).toEqual(['list']);
    expect(host.events).toEqual(['pushed chart', 'pushed details', 'popped details', 'popped chart']);
  });

  function widen(nav: CpuiNavigationView) {
    Object.defineProperty(nav.el, 'clientWidth', { configurable: true, value: 400 });
  }

  it('swipes back: the page follows the finger, then pops without a second slide', async () => {
    const { fixture, el, host, nav } = setup();
    widen(nav);
    nav.push('chart');
    fixture.detectChanges();
    host.events.length = 0;
    const chart = el.querySelector<HTMLElement>('[tag="chart"] .first')!;
    // Slow, past half the width: snaps to the previous page.
    swipe(chart, [5, 20, 60, 120, 180, 240, 260], 100, null);
    fixture.detectChanges();
    expect(nav.el.classList.contains('swiping')).toBe(true);
    expect(Number(nav.el.style.getPropertyValue('--cpui-swipe-progress'))).toBeCloseTo(0.6, 1);
    const page = el.querySelector<HTMLElement>('.cpui-navigation-page[tag="chart"]')!;
    expect(page.classList.contains('leaving')).toBe(true);
    const t = { identifier: 7, clientX: 260, clientY: 0, target: chart } as unknown as Touch;
    const up = new Event('touchend', { bubbles: true });
    Object.defineProperties(up, { touches: { value: [] }, changedTouches: { value: [t] }, timeStamp: { value: 900 } });
    chart.dispatchEvent(up);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.stack()).toEqual(['list']);
    expect(host.events).toEqual(['popped chart']);
    expect(nav.el.classList.contains('swiping')).toBe(false);
  });

  it('a short slow swipe goes back to the page; the root and canPop false do not swipe', async () => {
    const { fixture, el, host, nav } = setup();
    widen(nav);
    swipe(el.querySelector('.open')!, [10, 40, 120]); // the root: nothing below it
    fixture.detectChanges();
    expect(nav.el.classList.contains('swiping')).toBe(false);
    nav.push('chart');
    fixture.detectChanges();
    swipe(el.querySelector('[tag="chart"] .first')!, [5, 20, 40, 60], 200);
    fixture.detectChanges();
    expect(host.stack()).toEqual(['list', 'chart']);
    expect(nav.el.classList.contains('swiping')).toBe(false);
    host.canPop.set(false);
    nav.push('details');
    fixture.detectChanges();
    swipe(el.querySelector('[tag="details"]')!, [10, 100, 300]);
    fixture.detectChanges();
    expect(host.stack()).toEqual(['list', 'chart', 'details']);
  });

  it('swipes back the other way in RTL, and a fast short fling pops', async () => {
    const { fixture, el, host, nav } = setup();
    widen(nav);
    host.dir.set('rtl');
    nav.push('chart');
    fixture.detectChanges();
    const chart = el.querySelector('[tag="chart"] .first')!;
    swipe(chart, [10, 30, 60]); // the wrong way in RTL
    fixture.detectChanges();
    expect(host.stack()).toEqual(['list', 'chart']);
    swipe(chart, [-10, -30, -50, -70], 10); // 2 px/ms
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.stack()).toEqual(['list']);
  });

  it('gives the header a back button on pushed pages (convergence hook)', async () => {
    const { fixture, el, host, nav } = setup();
    nav.push('chart');
    fixture.detectChanges();
    const visible = [...el.querySelectorAll<HTMLElement>('.cpui-navigation-page')].find((p) => !p.hidden)!;
    expect(visible.querySelector('h2')!.textContent).toBe('Chart');
    visible.querySelector<HTMLButtonElement>('.back')!.click();
    fixture.detectChanges();
    expect(host.stack()).toEqual(['list']);
  });

  it('moves focus into the pushed page and back on pop', async () => {
    const { fixture, el, nav } = setup();
    const open = el.querySelector<HTMLButtonElement>('.open')!;
    document.body.appendChild(fixture.nativeElement);
    open.focus();
    open.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.activeElement?.classList).toContain('back');
    nav.pop();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.activeElement).toBe(open);
    fixture.nativeElement.remove();
  });

  it('pops with Escape and Alt+Left unless the page cannot be popped', async () => {
    const { fixture, host, nav, view } = setup();
    nav.push('chart');
    fixture.detectChanges();
    const v = await view();
    await v.pressEscape();
    expect(host.stack()).toEqual(['list']);
    nav.replace(['list', 'chart', 'details']);
    fixture.detectChanges();
    await v.pressAltLeft();
    expect(host.stack()).toEqual(['list', 'chart']);
    nav.push('details');
    host.canPop.set(false);
    fixture.detectChanges();
    await v.pressEscape();
    expect(host.stack()).toEqual(['list', 'chart', 'details']);
    expect(nav.canGoBack(nav.visiblePage()!)).toBe(false);
  });

  it('emits showing / hiding as a switch starts and shown / hidden after it', async () => {
    const { fixture, host, nav } = setup();
    nav.push('chart');
    fixture.detectChanges();
    expect(host.pageEvents).toEqual(['hiding list', 'showing chart', 'hidden list', 'shown chart']);
    host.pageEvents.length = 0;
    nav.pop();
    fixture.detectChanges();
    expect(host.pageEvents).toEqual(['hiding chart', 'showing list', 'hidden chart', 'shown list']);
  });

  it('replaces the stack without push / pop and emits replaced', async () => {
    const { fixture, host, nav, view } = setup();
    nav.replace(['list', 'details']);
    fixture.detectChanges();
    expect(host.stack()).toEqual(['list', 'details']);
    expect(await (await view()).getVisiblePageTitle()).toBe('Details');
    // A navigationStack change that is neither a push nor a pop is a replace too.
    host.stack.set(['list', 'chart']);
    fixture.detectChanges();
    expect(host.events).toEqual(['replaced', 'replaced']);
    expect(host.pageEvents).toEqual(['hiding list', 'hidden list', 'showing chart', 'shown chart']);
    // Replacing with the same visible page still emits replaced.
    nav.replace(['chart']);
    fixture.detectChanges();
    expect(host.events).toEqual(['replaced', 'replaced', 'replaced']);
  });

  it('goes forward to nextPage with Alt+Right and the Forward mouse button (get-next-page)', async () => {
    const { fixture, host, view } = setup();
    const v = await view();
    await v.pressAltRight();
    expect(host.stack()).toEqual([]); // no nextPage: nothing
    host.next.set('chart');
    fixture.detectChanges();
    await v.pressAltRight();
    expect(host.stack()).toEqual(['list', 'chart']);
    expect(host.events).toEqual(['pushed chart']);
    await v.pressAltRight(); // already in the stack
    expect(host.stack()).toEqual(['list', 'chart']);
    await v.releaseMouseButton('back');
    expect(host.stack()).toEqual(['list']);
    await v.releaseMouseButton('forward');
    expect(host.stack()).toEqual(['list', 'chart']);
  });

  it('mirrors Alt+Left / Alt+Right in RTL', async () => {
    const { fixture, host, view } = setup();
    host.dir.set('rtl');
    host.next.set('chart');
    fixture.detectChanges();
    const v = await view();
    await v.pressAltLeft();
    expect(host.stack()).toEqual(['list', 'chart']);
    await v.pressAltRight();
    expect(host.stack()).toEqual(['list']);
  });

  it('creates lazy content on push and destroys it on pop', async () => {
    const { fixture, el, nav } = setup();
    created = destroyed = 0;
    expect(el.querySelector('test-lazy')).toBeNull();
    nav.replace(['list', 'details']);
    fixture.detectChanges();
    expect(el.querySelector('test-lazy')?.textContent).toBe('Lazy details');
    expect(created).toBe(1);
    nav.pop();
    fixture.detectChanges();
    expect(el.querySelector('test-lazy')).toBeNull();
    expect(destroyed).toBe(1);
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiNavigationSplitView, CpuiNavigationPage, CpuiSplitSidebar, CpuiSplitContent, TestHeader, Dir],
  template: `
    <cpui-navigation-split-view [collapsed]="collapsed()" [(showContent)]="showContent" [animateTransitions]="false"
                               [minSidebarWidth]="200" [sidebarWidthFraction]="0.3" [resizable]="resizable()"
                               [(sidebarWidth)]="sidebarWidth" [sidebarPosition]="position()" [dir]="dir()">
      <cpui-navigation-page cpuiSplitSidebar title="Patients"><test-header /></cpui-navigation-page>
      <cpui-navigation-page cpuiSplitContent title="Chart"><test-header /></cpui-navigation-page>
    </cpui-navigation-split-view>
  `,
})
class SplitHost {
  readonly collapsed = signal(false);
  readonly showContent = signal(false);
  readonly resizable = signal(false);
  readonly sidebarWidth = signal<number | null>(null);
  readonly position = signal<'start' | 'end'>('start');
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
}

/** jsdom has no layout: gives the view and its sidebar widths (px) for the resize handle to measure. */
function stubWidths(el: HTMLElement, view: string, total: number, sidebar: number): void {
  Object.defineProperty(el.querySelector(view)!, 'clientWidth', { value: total, configurable: true });
  el.querySelector<HTMLElement>('.cpui-split-sidebar')!.getBoundingClientRect = () => ({ width: sidebar }) as DOMRect;
}

/** A pointer event of `type` at `clientX` on `target`. */
function pointer(target: Element, type: string, clientX: number): void {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, button: 0 });
  Object.defineProperty(event, 'pointerId', { value: 1 });
  target.dispatchEvent(event);
}

describe('CpuiNavigationSplitView', () => {
  function setup() {
    const fixture = TestBed.createComponent(SplitHost);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, host: fixture.componentInstance, split: () => loader.getHarness(CpuiNavigationSplitViewHarness) };
  }

  it('shows both panes side by side with the pane classes and the sidebar width', async () => {
    const { el, split } = setup();
    const s = await split();
    expect(await s.isCollapsed()).toBe(false);
    expect(await s.getShownPageTitles()).toEqual(['Patients', 'Chart']);
    expect(el.querySelector('.cpui-split-sidebar')!.classList).toContain('sidebar-pane');
    expect(el.querySelector('.cpui-split-content')!.classList).toContain('content-pane');
    const host = el.querySelector<HTMLElement>('.cpui-navigation-split-view')!;
    expect(host.style.getPropertyValue('--cpui-sidebar-width')).toBe('clamp(12.5rem, 30%, 17.5rem)');
    expect([...el.querySelectorAll('.pane')].map((p) => p.textContent)).toEqual(['sidebar', 'content']);
    expect(el.querySelector('.back')).toBeNull();
  });

  it('collapsed: one pane at a time; the content has a back button and Escape', async () => {
    const { fixture, el, host, split } = setup();
    host.collapsed.set(true);
    fixture.detectChanges();
    const s = await split();
    expect(await s.getShownPageTitles()).toEqual(['Patients']);
    expect(el.querySelector('.cpui-split-sidebar')!.classList).not.toContain('sidebar-pane');
    host.showContent.set(true);
    fixture.detectChanges();
    expect(await s.getShownPageTitles()).toEqual(['Chart']);
    el.querySelector<HTMLButtonElement>('.back')!.click();
    fixture.detectChanges();
    expect(host.showContent()).toBe(false);
    host.showContent.set(true);
    fixture.detectChanges();
    await s.pressEscape();
    expect(host.showContent()).toBe(false);
  });

  describe('resizable (decision 0049)', () => {
    function resizable(position: 'start' | 'end' = 'start', dir: 'ltr' | 'rtl' = 'ltr') {
      const env = setup();
      env.host.position.set(position);
      env.host.dir.set(dir);
      env.fixture.detectChanges();
      stubWidths(env.el, '.cpui-navigation-split-view', 1000, 250);
      env.host.resizable.set(true);
      env.fixture.detectChanges();
      TestBed.tick(); // the handle measures after render
      const view = env.el.querySelector<HTMLElement>('.cpui-navigation-split-view')!;
      return { ...env, view, handle: () => env.el.querySelector<HTMLElement>('.sidebar-handle')! };
    }

    it('is off by default: no handle, the fraction sets the width', async () => {
      const { split } = setup();
      const s = await split();
      expect(await s.isResizable()).toBe(false);
      expect(await s.getSidebarHandle()).toBeNull();
    });

    it('has a separator over the sidebar edge: share in percent, limits, label, controls', async () => {
      const { el, split, handle } = resizable();
      const s = await split();
      expect(await s.isResizable()).toBe(true);
      const h = handle();
      expect(h.getAttribute('role')).toBe('separator');
      expect(h.getAttribute('tabindex')).toBe('0');
      expect(h.getAttribute('aria-orientation')).toBe('vertical');
      expect(h.getAttribute('aria-label')).toBe('Resize Sidebar');
      expect(await s.getSidebarHandleValue()).toBe(25);
      expect(h.getAttribute('aria-valuemin')).toBe('20'); // 200 of 1000
      expect(h.getAttribute('aria-valuemax')).toBe('28'); // 280 of 1000
      expect(h.getAttribute('aria-valuetext')).toBe('25% (250px)');
      const controls = h.getAttribute('aria-controls')!;
      expect(el.querySelector(`#${controls}`)!.classList).toContain('cpui-split-sidebar');
    });

    it('arrows move it 1px, Ctrl / Page 75px, Home / End to the limits, Escape restores', async () => {
      const { fixture, host, view, split, handle } = resizable();
      const s = await split();
      await s.pressSidebarHandleKey(TestKey.RIGHT_ARROW);
      expect(host.sidebarWidth()).toBe(251);
      expect(view.style.getPropertyValue('--cpui-sidebar-width')).toBe('clamp(12.5rem, 15.6875rem, 17.5rem)');
      await s.pressSidebarHandleKey(TestKey.LEFT_ARROW, { control: true });
      expect(host.sidebarWidth()).toBe(200); // 176, kept at the minimum
      await s.pressSidebarHandleKey(TestKey.PAGE_DOWN);
      expect(host.sidebarWidth()).toBe(275);
      await s.pressSidebarHandleKey(TestKey.PAGE_DOWN);
      expect(host.sidebarWidth()).toBe(280); // max
      await s.pressSidebarHandleKey(TestKey.HOME);
      expect(host.sidebarWidth()).toBe(200);
      await s.pressSidebarHandleKey(TestKey.END);
      expect(host.sidebarWidth()).toBe(280);
      // Escape puts back the width the handle had when it got focus.
      const h = handle();
      h.blur();
      h.focus();
      const key = (k: string) => h.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
      key('ArrowLeft');
      key('ArrowLeft');
      expect(host.sidebarWidth()).toBe(278);
      key('Escape');
      expect(host.sidebarWidth()).toBe(280);
      // Unset (null), the fraction gives the width again.
      host.sidebarWidth.set(null);
      fixture.detectChanges();
      expect(view.style.getPropertyValue('--cpui-sidebar-width')).toBe('clamp(12.5rem, 30%, 17.5rem)');
    });

    it('arrows follow the screen: mirrored in RTL and for a sidebar at the end', async () => {
      const rtl = resizable('start', 'rtl');
      await (await rtl.split()).pressSidebarHandleKey(TestKey.LEFT_ARROW);
      expect(rtl.host.sidebarWidth()).toBe(251);
      rtl.fixture.destroy();
      const end = resizable('end');
      await (await end.split()).pressSidebarHandleKey(TestKey.LEFT_ARROW);
      expect(end.host.sidebarWidth()).toBe(251);
      await (await end.split()).pressSidebarHandleKey(TestKey.HOME);
      expect(end.host.sidebarWidth()).toBe(200); // Home: the sidebar's minimum
    });

    it('follows a pointer drag within the limits', () => {
      const { fixture, host, view, handle } = resizable();
      view.getBoundingClientRect = () => ({ left: 0, right: 1000, width: 1000 }) as DOMRect;
      const h = handle();
      pointer(h, 'pointerdown', 255); // 5px right of the edge
      fixture.detectChanges();
      expect(view.classList).toContain('resizing');
      expect(h.classList).toContain('pointer-focus'); // no focus ring for a press
      pointer(h, 'pointermove', 225);
      expect(host.sidebarWidth()).toBe(220);
      pointer(h, 'pointermove', 50);
      expect(host.sidebarWidth()).toBe(200);
      pointer(h, 'pointerup', 50);
      fixture.detectChanges();
      expect(view.classList).not.toContain('resizing');
      h.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      fixture.detectChanges();
      expect(h.classList).not.toContain('pointer-focus'); // a key shows it again
    });

    it('has no handle while collapsed; a set width is ignored unless resizable', async () => {
      const { fixture, host, view, split } = resizable();
      host.collapsed.set(true);
      fixture.detectChanges();
      expect(await (await split()).getSidebarHandle()).toBeNull();
      host.collapsed.set(false);
      host.sidebarWidth.set(250);
      host.resizable.set(false);
      fixture.detectChanges();
      expect(view.style.getPropertyValue('--cpui-sidebar-width')).toBe('clamp(12.5rem, 30%, 17.5rem)');
    });
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiOverlaySplitView, CpuiSplitSidebar, CpuiSplitContent],
  template: `
    <cpui-overlay-split-view [collapsed]="collapsed()" [(showSidebar)]="showSidebar" [pinSidebar]="pin()"
      [enableShowGesture]="gestures()" [resizable]="resizable()" [(sidebarWidth)]="sidebarWidth">
      <nav cpuiSplitSidebar aria-label="Sections"><button class="in-sidebar">Section</button></nav>
      <main cpuiSplitContent><button class="toggle" (click)="showSidebar.set(true)">Show</button></main>
    </cpui-overlay-split-view>
  `,
})
class OverlayHost {
  readonly collapsed = signal(false);
  readonly showSidebar = signal(true);
  readonly pin = signal(false);
  readonly gestures = signal(true);
  readonly resizable = signal(false);
  readonly sidebarWidth = signal<number | null>(null);
}

describe('CpuiOverlaySplitView', () => {
  function setup() {
    const fixture = TestBed.createComponent(OverlayHost);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, host: fixture.componentInstance, split: () => loader.getHarness(CpuiOverlaySplitViewHarness) };
  }

  it('side by side: the sidebar is a sidebar pane and can be hidden', async () => {
    const { fixture, el, host, split } = setup();
    const s = await split();
    expect(await s.isSidebarShown()).toBe(true);
    expect(el.querySelector('.cpui-split-sidebar')!.classList).toContain('sidebar-pane');
    expect(await s.isContentInert()).toBe(false);
    host.showSidebar.set(false);
    fixture.detectChanges();
    expect(await s.isSidebarInert()).toBe(true);
  });

  it('resizable: a handle while side by side and shown, which sets sidebarWidth', async () => {
    const { fixture, el, host, split } = setup();
    stubWidths(el, '.cpui-overlay-split-view', 1000, 250);
    host.resizable.set(true);
    fixture.detectChanges();
    TestBed.tick(); // the handle measures after render
    const s = await split();
    expect(await s.getSidebarHandleValue()).toBe(25);
    await s.pressSidebarHandleKey(TestKey.RIGHT_ARROW, { control: true });
    expect(host.sidebarWidth()).toBe(280); // 325, kept at the 280sp maximum
    host.showSidebar.set(false);
    fixture.detectChanges();
    expect(await s.getSidebarHandle()).toBeNull();
    host.showSidebar.set(true);
    host.collapsed.set(true);
    fixture.detectChanges();
    expect(await s.getSidebarHandle()).toBeNull();
  });

  it('collapsing hides the sidebar and expanding shows it, unless pinned', async () => {
    const { fixture, host } = setup();
    host.collapsed.set(true);
    fixture.detectChanges();
    expect(host.showSidebar()).toBe(false);
    host.collapsed.set(false);
    fixture.detectChanges();
    expect(host.showSidebar()).toBe(true);
    host.pin.set(true);
    host.collapsed.set(true);
    fixture.detectChanges();
    expect(host.showSidebar()).toBe(true);
  });

  it('collapsed: overlays the inert content; the shield and Escape hide it', async () => {
    const { fixture, el, host, split } = setup();
    host.collapsed.set(true);
    fixture.detectChanges();
    host.showSidebar.set(true);
    fixture.detectChanges();
    const s = await split();
    expect(el.querySelector('.cpui-split-sidebar')!.classList).toContain('overlay-pane');
    expect(await s.isContentInert()).toBe(true);
    await s.clickShield();
    expect(host.showSidebar()).toBe(false);
    expect(await s.isContentInert()).toBe(false);
    host.showSidebar.set(true);
    fixture.detectChanges();
    await s.pressEscape();
    expect(host.showSidebar()).toBe(false);
  });

  /** A collapsed view 600 px wide at x = 0 with a 200 px sidebar. */
  function collapsedSetup(showSidebar: boolean) {
    const t = setup();
    t.host.collapsed.set(true);
    t.fixture.detectChanges();
    t.host.showSidebar.set(showSidebar);
    t.fixture.detectChanges();
    const view = t.el.querySelector<HTMLElement>('.cpui-overlay-split-view')!;
    view.getBoundingClientRect = () => new DOMRect(0, 0, 600, 400);
    Object.defineProperty(t.el.querySelector('.cpui-split-sidebar'), 'offsetWidth', { configurable: true, value: 200 });
    return { ...t, view, content: t.el.querySelector('main')! };
  }

  it('collapsed: an edge swipe shows the sidebar, following the finger', () => {
    const { fixture, host, view, content } = collapsedSetup(false);
    const release = swipe(content, [10, 30, 90, 150], 100, null); // from x = 0, inside the 32 px strip
    fixture.detectChanges();
    expect(view.classList).toContain('swiping');
    // 120 px past where the 16 px threshold was crossed, of a 200 px sidebar.
    expect(Number(view.style.getPropertyValue('--cpui-show-progress'))).toBeCloseTo(0.6, 2);
    release();
    fixture.detectChanges();
    expect(host.showSidebar()).toBe(true);
    expect(view.classList).not.toContain('swiping');
  });

  it('collapsed: a swipe on the sidebar hides it; a short slow one snaps back', () => {
    const { fixture, host, el } = collapsedSetup(true);
    const sidebar = el.querySelector('.in-sidebar')!;
    swipe(sidebar, [-5, -10, -20, -30], 200, 'touchend', 150);
    fixture.detectChanges();
    expect(host.showSidebar()).toBe(true);
    swipe(sidebar, [-10, -40, -100, -160], 16, 'touchend', 150);
    fixture.detectChanges();
    expect(host.showSidebar()).toBe(false);
  });

  it('no swipe away from the edge, side by side, or with the gesture off', () => {
    const { fixture, host, content } = collapsedSetup(false);
    swipe(content, [10, 60, 160], 16, 'touchend', 100); // from x = 100: not the edge
    fixture.detectChanges();
    expect(host.showSidebar()).toBe(false); // away from the edge
    host.gestures.set(false);
    fixture.detectChanges();
    swipe(content, [10, 60, 160]);
    fixture.detectChanges();
    expect(host.showSidebar()).toBe(false); // gesture off
    host.gestures.set(true);
    host.collapsed.set(false);
    fixture.detectChanges();
    host.showSidebar.set(false);
    fixture.detectChanges();
    swipe(content, [10, 60, 160]);
    fixture.detectChanges();
    expect(host.showSidebar()).toBe(false);
  });
});

@Component({ template: '' })
class Empty {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiNavigationView, CpuiNavigationPage],
  template: `
    <cpui-navigation-view #nav [animateTransitions]="false">
      <cpui-navigation-page title="Patients" tag="list" link="/patients">List</cpui-navigation-page>
      <cpui-navigation-page title="Chart" tag="chart" link="/patients/42">Chart</cpui-navigation-page>
    </cpui-navigation-view>
  `,
})
class RoutedHost {}

describe('CpuiNavigationView with the router', () => {
  it('follows the route and navigates on push / pop', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'patients', component: Empty, children: [{ path: '42', component: Empty }] }])],
    });
    await RouterTestingHarness.create('/patients/42');
    const fixture = TestBed.createComponent(RoutedHost);
    fixture.detectChanges();
    await fixture.whenStable();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const view = await loader.getHarness(CpuiNavigationViewHarness);
    expect(await view.getVisiblePageTitle()).toBe('Chart');
    const nav = fixture.debugElement.children[0]!.injector.get(CpuiNavigationView);
    nav.pop();
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/patients');
    expect(await view.getVisiblePageTitle()).toBe('Patients');
    nav.push('chart');
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/patients/42');
  });

  it('replaces and goes forward by navigating; leaves the mouse history buttons to the browser', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'patients', component: Empty, children: [{ path: '42', component: Empty }] }])],
    });
    await RouterTestingHarness.create('/patients/42');
    const fixture = TestBed.createComponent(RoutedNextHost);
    fixture.detectChanges();
    await fixture.whenStable();
    const router = TestBed.inject(Router);
    const nav = fixture.debugElement.children[0]!.injector.get(CpuiNavigationView);
    const view = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiNavigationViewHarness);
    nav.replace(['list']);
    await fixture.whenStable();
    expect(router.url).toBe('/patients');
    // Mouse Back / Forward: the browser's history, not the view.
    await view.releaseMouseButton('forward');
    await fixture.whenStable();
    expect(router.url).toBe('/patients');
    await view.pressAltRight();
    await fixture.whenStable();
    expect(router.url).toBe('/patients/42');
    expect(await view.getVisiblePageTitle()).toBe('Chart');
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiNavigationView, CpuiNavigationPage],
  template: `
    <cpui-navigation-view [animateTransitions]="false" nextPage="chart">
      <cpui-navigation-page title="Patients" tag="list" link="/patients">List</cpui-navigation-page>
      <cpui-navigation-page title="Chart" tag="chart" link="/patients/42">Chart</cpui-navigation-page>
    </cpui-navigation-view>
  `,
})
class RoutedNextHost {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiNavigationView, CpuiNavigationPage, CpuiNavigationSplitView, CpuiSplitSidebar, CpuiSplitContent, CpuiHeaderBar],
  template: `
    <cpui-navigation-view #nav [animateTransitions]="false">
      <cpui-navigation-page title="Patients" tag="list"><cpui-header-bar /></cpui-navigation-page>
      <cpui-navigation-page title="Chart" tag="chart"><cpui-header-bar /></cpui-navigation-page>
      <cpui-navigation-page tag="untitled"><cpui-header-bar /></cpui-navigation-page>
    </cpui-navigation-view>
    <cpui-navigation-split-view [collapsed]="collapsed()" [(showContent)]="showContent" [animateTransitions]="false">
      <cpui-navigation-page cpuiSplitSidebar title="Sections"><cpui-header-bar /></cpui-navigation-page>
      <cpui-navigation-page cpuiSplitContent title="Results"><cpui-header-bar /></cpui-navigation-page>
    </cpui-navigation-split-view>
  `,
})
class HeaderBarHost {
  readonly collapsed = signal(false);
  readonly showContent = signal(false);
}

describe('CpuiHeaderBar in navigation pages', () => {
  function setup() {
    const fixture = TestBed.createComponent(HeaderBarHost);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const nav = fixture.debugElement.query((d) => d.componentInstance instanceof CpuiNavigationView)
      .componentInstance as CpuiNavigationView;
    return { fixture, loader, nav };
  }

  it('shows the page title and a back button on pushed pages that pops', async () => {
    const { fixture, loader, nav } = setup();
    const root = await loader.getHarness(CpuiHeaderBarHarness.with({ title: 'Patients' }));
    expect(await root.getBackButton()).toBeNull();
    nav.push('chart');
    fixture.detectChanges();
    const chart = await loader.getHarness(CpuiHeaderBarHarness.with({ title: 'Chart' }));
    const back = (await chart.getBackButton())!;
    expect(await back.getAttribute('aria-label')).toBe('Back');
    await back.click();
    expect(nav.stack().map((p) => p.tag())).toEqual(['list']);
  });

  it('describes the back button with the previous page title (adw-back-button.c)', async () => {
    const { fixture, loader, nav } = setup();
    nav.push('chart');
    fixture.detectChanges();
    const toChart = await loader.getHarness(CpuiTooltipHarness.with({ selector: 'button.back' }));
    expect(await toChart.getDescription()).toBe('Patients');
    nav.push('untitled');
    fixture.detectChanges();
    const toUntitled = await loader.getHarness(CpuiTooltipHarness.with({ selector: 'button.back' }));
    expect(await toUntitled.getDescription()).toBe('Chart');
  });

  it('collapsed split view: the content header bar gets a back button to the sidebar', async () => {
    const { fixture, loader } = setup();
    const content = await loader.getHarness(CpuiHeaderBarHarness.with({ title: 'Results' }));
    expect(await content.getBackButton()).toBeNull();
    fixture.componentInstance.collapsed.set(true);
    fixture.componentInstance.showContent.set(true);
    fixture.detectChanges();
    await (await content.getBackButton())!.click();
    expect(fixture.componentInstance.showContent()).toBe(false);
  });
});
