// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { breakpointLengthToPx } from 'commonpoint-health-coreui';
import { CpuiClamp, clampChildSize } from './clamp';
import { CpuiClampHarness } from './testing/clamp-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiClamp],
  template: `
    <cpui-clamp [maximumSize]="max()" [unit]="unit()" [orientation]="orientation()">
      <div class="child">Content</div>
    </cpui-clamp>
  `,
})
class Host {
  readonly max = signal(600);
  readonly unit = signal<'px' | 'pt' | 'sp'>('sp');
  readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
}

describe('CpuiClamp', () => {
  describe('clampChildSize (adw-clamp-layout.c child_size_from_clamp)', () => {
    it('gives the whole size up to the tightening threshold', () => {
      expect(clampChildSize(300, 600, 400)).toEqual({ size: 300, sizeClass: 'small' });
      expect(clampChildSize(400, 600, 400)).toEqual({ size: 400, sizeClass: 'small' });
    });

    it('eases towards the maximum, reached at lower + 3 × (max − lower)', () => {
      const mid = clampChildSize(500, 600, 400);
      expect(mid.sizeClass).toBe('medium');
      // progress 100 / 600 → ease-out-cubic 1 − (5/6)³ = 0.4213 → 400 + 200 × 0.4213 = 484
      expect(mid.size).toBe(484);
      expect(clampChildSize(999, 600, 400)).toEqual({ size: 599, sizeClass: 'medium' });
      expect(clampChildSize(1000, 600, 400)).toEqual({ size: 600, sizeClass: 'large' });
      expect(clampChildSize(2000, 600, 400)).toEqual({ size: 600, sizeClass: 'large' });
    });

    it('uses the maximum as the threshold when the threshold is larger', () => {
      expect(clampChildSize(500, 400, 600)).toEqual({ size: 400, sizeClass: 'large' });
      expect(clampChildSize(300, 400, 600)).toEqual({ size: 300, sizeClass: 'small' });
    });
  });

  it('converts units as adw-length-unit.c (sp and pt follow the text size)', () => {
    expect(breakpointLengthToPx(1, 'px', 20)).toBe(1);
    expect(breakpointLengthToPx(1, 'sp', 16)).toBe(1);
    expect(breakpointLengthToPx(1, 'sp', 20)).toBe(1.25);
    expect(breakpointLengthToPx(1, 'pt', 16)).toBeCloseTo(1.3333, 3);
    expect(breakpointLengthToPx(1, 'pt', 20)).toBeCloseTo(1.6667, 3);
  });

  it('caps the children at the maximum in the given unit before measuring', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const clamp = await loader.getHarness(CpuiClampHarness);
    expect(await clamp.getMaximumSize()).toBe('calc(600 * 1rem / 16)');
    fixture.componentInstance.unit.set('px');
    fixture.componentInstance.max.set(400);
    expect(await clamp.getMaximumSize()).toBe('400px');
    expect(await clamp.getOrientation()).toBe('horizontal');
    fixture.componentInstance.orientation.set('vertical');
    expect(await clamp.getOrientation()).toBe('vertical');
  });
});
