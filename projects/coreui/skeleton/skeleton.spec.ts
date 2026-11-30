// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiSkeleton } from './skeleton';
import { CpuiSkeletonHarness } from './testing/skeleton-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiSkeleton],
  template: `
    <cpui-skeleton id="one" [delay]="0" />
    <cpui-skeleton id="three" lines="3" [delay]="0" />
    <cpui-skeleton id="circle" shape="circle" [delay]="0" />
    <cpui-skeleton id="delayed" delay="300" />
  `,
})
class Host {}

describe('CpuiSkeleton', () => {
  afterEach(() => vi.useRealTimers());

  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return { fixture, el: fixture.nativeElement as HTMLElement, skeleton: (id: string) => loader.getHarness(CpuiSkeletonHarness.with({ selector: `#${id}` })) };
  }

  it('draws one line box per line, the last line of a paragraph shorter', async () => {
    const { el, skeleton } = setup();
    expect(await (await skeleton('one')).getLineCount()).toBe(1);
    expect(await (await skeleton('three')).getLineCount()).toBe(3);
    const widths = [...el.querySelectorAll<HTMLElement>('#three .skeleton')].map((s) => parseFloat(s.style.inlineSize));
    expect(widths[2]).toBeLessThan(widths[0]!);
    expect(widths[2]).toBeLessThan(widths[1]!);
  });

  it('is a shape with no lines for circles and rectangles', async () => {
    const { el, skeleton } = setup();
    expect(await (await skeleton('circle')).getLineCount()).toBe(0);
    expect(el.querySelector('#circle')!.classList).toContain('circle');
    expect(el.querySelector('#circle')!.classList).toContain('skeleton');
  });

  it('is hidden from assistive technology', () => {
    const { el } = setup();
    expect([...el.querySelectorAll('cpui-skeleton')].every((s) => s.getAttribute('aria-hidden') === 'true')).toBe(true);
  });

  it('keeps its space but draws nothing until the delay has passed', async () => {
    vi.useFakeTimers();
    const { fixture, skeleton } = setup();
    await fixture.whenStable();
    const delayed = await skeleton('delayed');
    expect(await delayed.isShown()).toBe(false);
    vi.advanceTimersByTime(300);
    fixture.detectChanges();
    expect(await delayed.isShown()).toBe(true);
  });
});
