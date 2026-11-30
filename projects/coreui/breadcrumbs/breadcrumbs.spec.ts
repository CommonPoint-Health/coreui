// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { CpuiBreadcrumbs, type CpuiBreadcrumb } from './breadcrumbs';
import { CpuiBreadcrumbsHarness } from './testing/breadcrumbs-harness';

const PATH: CpuiBreadcrumb[] = [
  { label: 'Patients', link: '/patients', icon: 'people-symbolic' },
  { label: 'Alvarez, Rosa', link: ['/patients', '100482'] },
  { label: 'Encounters', href: '/encounters' },
  { label: '2026-11-24 office visit' },
];

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiBreadcrumbs],
  template: `<nav cpui-breadcrumbs [items]="items()"></nav>`,
})
class Host {
  readonly items = signal<readonly CpuiBreadcrumb[]>(PATH);
}

@Component({ template: '' })
class Empty {}

describe('CpuiBreadcrumbs', () => {
  const original = globalThis.ResizeObserver;
  let resized: ResizeObserverCallback[] = [];

  beforeEach(() => {
    resized = [];
    globalThis.ResizeObserver = class {
      constructor(callback: ResizeObserverCallback) {
        resized.push(callback);
      }
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    } as unknown as typeof ResizeObserver;
  });

  afterEach(() => {
    globalThis.ResizeObserver = original;
  });

  function setup() {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', component: Empty }])] });
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const el = fixture.nativeElement.querySelector('nav') as HTMLElement;
    return { fixture, el, crumbs: () => loader.getHarness(CpuiBreadcrumbsHarness) };
  }

  /** Lays the path out in a bar of `available` px, each location 100 px wide (jsdom has no layout). */
  function layOut(fixture: { detectChanges(): void }, el: HTMLElement, available: number): void {
    Object.defineProperty(el, 'clientWidth', { configurable: true, value: available });
    Object.defineProperty(el, 'getClientRects', { configurable: true, value: () => ({ length: 1 }) });
    const rows = el.querySelectorAll<HTMLElement>('.cpui-breadcrumbs-measure > li');
    rows.forEach((row, i) => {
      // Locations 100 px; the icon-only first one and the overflow button 30 px.
      row.getBoundingClientRect = () => ({ width: i < rows.length - 2 ? 100 : 30 }) as DOMRect;
    });
    const entries = [{ target: el } as unknown as ResizeObserverEntry];
    for (const callback of resized) callback(entries, {} as ResizeObserver);
    fixture.detectChanges();
  }

  it('is a named nav landmark with an ordered list and the current location last', async () => {
    const { el, crumbs } = setup();
    expect(el.getAttribute('aria-label')).toBe('Breadcrumb');
    expect(el.querySelector('ol > li')).not.toBeNull();
    const harness = await crumbs();
    expect(await harness.getLocations()).toEqual(PATH.map((p) => p.label));
    expect(await harness.getCurrent()).toBe('2026-11-24 office visit');
    expect(el.querySelector('[aria-current="page"]')?.tagName).toBe('SPAN');
    expect([...el.querySelectorAll('.cpui-breadcrumbs-list:not(.cpui-breadcrumbs-measure) .separator')].every((s) => s.getAttribute('aria-hidden') === 'true')).toBe(true);
  });

  it('resolves router links and plain hrefs', () => {
    const { el } = setup();
    const links = [...el.querySelectorAll<HTMLAnchorElement>('.cpui-breadcrumbs-list:not(.cpui-breadcrumbs-measure) a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/patients', '/patients/100482', '/encounters']);
  });

  it('navigates in the app on a plain click of a router link', async () => {
    const { crumbs } = setup();
    const router = TestBed.inject(Router);
    await (await crumbs()).clickLocation('Alvarez, Rosa');
    await new Promise((r) => setTimeout(r));
    expect(router.url).toBe('/patients/100482');
  });

  it('folds middle locations oldest first, then shrinks the first to its icon', async () => {
    const { fixture, el, crumbs } = setup();
    // All four fit in 400 px.
    layOut(fixture, el, 400);
    expect(await (await crumbs()).getOverflowButton()).toBeNull();
    // 330 px: Alvarez folds (first 100 + "…" 30 + Encounters 100 + current 100).
    layOut(fixture, el, 330);
    let harness = await crumbs();
    expect(await harness.getLocations()).toEqual(['Patients', 'Encounters', '2026-11-24 office visit']);
    const overflow = (await harness.getOverflowButton())!;
    expect(await (await overflow.host()).getAttribute('aria-label')).toBe('Show 1 hidden locations');
    // 230 px: both middle locations fold.
    layOut(fixture, el, 230);
    harness = await crumbs();
    expect(await harness.getLocations()).toEqual(['Patients', '2026-11-24 office visit']);
    // 170 px: the first shows only its icon, named by its label.
    layOut(fixture, el, 170);
    harness = await crumbs();
    expect(await harness.getLocations()).toEqual(['Patients', '2026-11-24 office visit']);
    const first = el.querySelector('.cpui-breadcrumbs-list:not(.cpui-breadcrumbs-measure) a')!;
    expect(first.getAttribute('aria-label')).toBe('Patients');
    expect(first.querySelector('.label')).toBeNull();
    const current = () => el.querySelector('.cpui-breadcrumbs-list:not(.cpui-breadcrumbs-measure) [aria-current] .label')!;
    expect(current().getAttribute('title')).toBeNull();
    // 140 px: nothing left to fold; the current location is cut and shows its full name on hover.
    layOut(fixture, el, 140);
    expect(current().getAttribute('title')).toBe('2026-11-24 office visit');
    layOut(fixture, el, 400);
    expect(current().getAttribute('title')).toBeNull();
  });

  it('lists the folded locations in the overflow menu', async () => {
    const { fixture, el, crumbs } = setup();
    layOut(fixture, el, 230);
    const overflow = (await (await crumbs()).getOverflowButton())!;
    await overflow.open();
    const menu = (await overflow.getMenu())!;
    const items = await menu.getItems();
    expect(await Promise.all(items.map((i) => i.getText()))).toEqual(['Alvarez, Rosa', 'Encounters']);
  });
});
