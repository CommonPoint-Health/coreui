// SPDX-License-Identifier: LGPL-3.0-or-later
import { Directionality } from '@angular/cdk/bidi';
import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiCarousel } from './carousel';
import { CpuiCarouselIndicatorDots, CpuiCarouselIndicatorLines, carouselDots } from './carousel-indicators';
import { CpuiCarouselHarness } from './testing/carousel-harness';
import { CpuiCarouselIndicatorDotsHarness, CpuiCarouselIndicatorLinesHarness } from './testing/carousel-indicators-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiCarousel, CpuiCarouselIndicatorDots, CpuiCarouselIndicatorLines],
  template: `
    <cpui-carousel #c aria-label="Summary" [orientation]="orientation()" [interactive]="interactive()">
      <div>Allergies</div>
      <div aria-labelledby="meds">Medications <input /></div>
      <div role="tabpanel">Problems</div>
    </cpui-carousel>
    <cpui-carousel-indicator-dots [carousel]="c" />
    <cpui-carousel-indicator-lines [carousel]="c" />
  `,
})
class Host {
  readonly carousel = viewChild.required(CpuiCarousel);
  readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
  readonly interactive = signal(true);
}

async function setup(dir: 'ltr' | 'rtl' = 'ltr') {
  TestBed.configureTestingModule({ providers: [{ provide: Directionality, useValue: { value: dir, change: signal(dir) } }] });
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  await fixture.whenStable();
  const carousel = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiCarouselHarness);
  const scrollTo = vi.spyOn(fixture.componentInstance.carousel(), 'scrollTo').mockImplementation(() => undefined);
  return { fixture, host: fixture.componentInstance, carousel, scrollTo, el: fixture.nativeElement as HTMLElement };
}

describe('CpuiCarousel', () => {
  it('is a named carousel region whose pages are slides named "n of count" (APG Carousel)', async () => {
    const { carousel, el } = await setup();
    const host = el.querySelector('cpui-carousel')!;
    expect(host.getAttribute('role')).toBe('region');
    expect(host.getAttribute('aria-roledescription')).toBe('carousel');
    expect(await carousel.getLabel()).toBe('Summary');
    expect(await carousel.getPageCount()).toBe(3);
    const pages = el.querySelectorAll('.viewport > *');
    expect(pages[0]!.getAttribute('role')).toBe('group');
    expect(pages[0]!.getAttribute('aria-roledescription')).toBe('slide');
    // The app's own name and role are kept.
    expect(await carousel.getPageLabels()).toEqual(['1 of 3', null, null]);
    expect(pages[2]!.getAttribute('role')).toBe('tabpanel');
  });

  it('turns pages with the arrows, Page Up / Down and Home / End', async () => {
    const { carousel, scrollTo } = await setup();
    await carousel.pressKey(TestKey.RIGHT_ARROW);
    expect(scrollTo).toHaveBeenLastCalledWith(1);
    await carousel.pressKey(TestKey.END);
    expect(scrollTo).toHaveBeenLastCalledWith(2);
    await carousel.pressKey(TestKey.PAGE_DOWN);
    expect(scrollTo).toHaveBeenLastCalledWith(1);
    await carousel.pressKey(TestKey.HOME);
    expect(scrollTo).toHaveBeenLastCalledWith(0);
    await carousel.pressKey(TestKey.LEFT_ARROW);
    expect(scrollTo).toHaveBeenLastCalledWith(0);
  });

  it('turns the page from a mouse drag before snapping comes back', async () => {
    const { scrollTo, el } = await setup();
    const viewport = el.querySelector<HTMLElement>('.viewport')!;
    // Snapping back on while the drag sits between pages would pull it to the nearer page first.
    const snapAtScroll: string[] = [];
    scrollTo.mockImplementation(() => void snapAtScroll.push(viewport.style.scrollSnapType));
    const pointer = (type: string, x: number) =>
      viewport.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: 'mouse', button: 0, clientX: x, clientY: 0, bubbles: true, cancelable: true }));
    pointer('pointerdown', 200);
    for (let x = 180; x >= 20; x -= 20) pointer('pointermove', x);
    pointer('pointerup', 20);
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(snapAtScroll).toEqual(['none']);
  });

  it('mirrors the horizontal arrows in RTL', async () => {
    const { carousel, scrollTo } = await setup('rtl');
    await carousel.pressKey(TestKey.LEFT_ARROW);
    expect(scrollTo).toHaveBeenLastCalledWith(1);
  });

  it('uses Up / Down when vertical and ignores keys when not interactive or in a text field', async () => {
    const { fixture, host, carousel, scrollTo, el } = await setup();
    host.orientation.set('vertical');
    fixture.detectChanges();
    expect(await carousel.getOrientation()).toBe('vertical');
    await carousel.pressKey(TestKey.RIGHT_ARROW);
    expect(scrollTo).not.toHaveBeenCalled();
    await carousel.pressKey(TestKey.DOWN_ARROW);
    expect(scrollTo).toHaveBeenLastCalledWith(1);
    scrollTo.mockClear();
    el.querySelector('input')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    expect(scrollTo).not.toHaveBeenCalled();
    host.interactive.set(false);
    fixture.detectChanges();
    expect(await carousel.isInteractive()).toBe(false);
    await carousel.pressKey(TestKey.DOWN_ARROW);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('draws one decorative dot and line per page', async () => {
    const { el, fixture } = await setup();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const dots = await loader.getHarness(CpuiCarouselIndicatorDotsHarness);
    const lines = await loader.getHarness(CpuiCarouselIndicatorLinesHarness);
    expect(el.querySelector('cpui-carousel-indicator-dots')!.getAttribute('aria-hidden')).toBe('true');
    expect(await dots.getCount()).toBe(3);
    expect(await dots.getCurrentIndex()).toBe(0);
    expect(await dots.isEmpty()).toBe(false);
    expect(await lines.getCount()).toBe(3);
    expect(await lines.getOrientation()).toBe('horizontal');
  });

  it('sizes the dots as snapshot_dots does', () => {
    const start = carouselDots(0, 3);
    expect(start.map((d) => d.radius)).toEqual([4, 3, 3]);
    expect(start[0]!.opacity).toBeCloseTo(0.9);
    expect(start[1]!.opacity).toBeCloseTo(0.3);
    const half = carouselDots(0.5, 3);
    expect(half[0]!.radius).toBeCloseTo(3.5);
    expect(half[1]!.radius).toBeCloseTo(3.5);
    expect(half[1]!.opacity).toBeCloseTo(0.6);
    expect(carouselDots(2, 3)[2]!.radius).toBe(4);
  });
});

