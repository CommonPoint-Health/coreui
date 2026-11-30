// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiFadingLabel } from './fading-label';
import { CpuiFadingLabelHarness } from './testing/fading-label-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiFadingLabel],
  template: `<cpui-fading-label [label]="label()" [align]="align()" />`,
})
class Host {
  readonly label = signal('Benjamin Franklin-Montgomery');
  readonly align = signal<number>(0);
}

describe('CpuiFadingLabel', () => {
  // jsdom does no layout: the label is 300px wide, the line `line` px.
  let line = 100;
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('label') ? 300 : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('cpui-fading-label') ? line : 0;
    });
  });
  afterEach(() => vi.restoreAllMocks());

  async function setup(width: number, align = 0) {
    line = width;
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.align.set(align);
    fixture.detectChanges();
    await fixture.whenStable();
    const harness = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiFadingLabelHarness);
    return { fixture, harness, el: fixture.nativeElement.querySelector('cpui-fading-label') as HTMLElement };
  }

  it('keeps the whole text, takes its direction from it and places it by align', async () => {
    const { harness, el, fixture } = await setup(400, 0.5);
    expect(await harness.getLabel()).toBe('Benjamin Franklin-Montgomery');
    expect(el.getAttribute('dir')).toBe('auto');
    expect(el.style.getPropertyValue('--cpui-fading-label-align')).toBe('0.5');
    fixture.componentInstance.align.set(7);
    fixture.detectChanges();
    expect(el.style.getPropertyValue('--cpui-fading-label-align')).toBe('1');
  });

  it('does not fade a label that fits', async () => {
    const { harness } = await setup(400);
    expect(await harness.isClipped()).toBe(false);
    expect(await harness.getTooltip()).toBeNull();
  });

  it('fades the end, the start or both edges of a cut label, by align, with the text as tooltip', async () => {
    expect(await (await setup(100, 0)).harness.getFadedEdges()).toEqual(['end']);
    expect(await (await setup(100, 1)).harness.getFadedEdges()).toEqual(['start']);
    const { harness } = await setup(100, 0.5);
    expect(await harness.getFadedEdges()).toEqual(['start', 'end']);
    expect(await harness.getTooltip()).toBe('Benjamin Franklin-Montgomery');
  });
});
