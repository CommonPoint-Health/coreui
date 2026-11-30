// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiPaned, CpuiPanedEnd, CpuiPanedStart, panedComputePosition } from './paned';
import { CpuiPanedHarness } from './testing/paned-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiPaned, CpuiPanedStart, CpuiPanedEnd],
  template: `
    <cpui-paned [orientation]="orientation()" [wideHandle]="wide()" [aria-label]="label()">
      <nav cpuiPanedStart>List</nav>
      <section cpuiPanedEnd>Details</section>
    </cpui-paned>
  `,
})
class Host {
  readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
  readonly wide = signal(false);
  readonly label = signal('');
}

const base = {
  allocation: 600,
  lastAllocation: 0,
  position: null,
  startMin: 100,
  endMin: 200,
  resizeStart: true,
  resizeEnd: true,
  shrinkStart: true,
  shrinkEnd: true,
};

describe('CpuiPaned', () => {
  describe('panedComputePosition (gtkpaned.c gtk_paned_compute_position)', () => {
    it('without a position: by the minimum sizes, or the side that does not resize', () => {
      expect(panedComputePosition(base).position).toBe(200); // 600 × 100 / 300
      expect(panedComputePosition({ ...base, startMin: 0, endMin: 0 }).position).toBe(300);
      expect(panedComputePosition({ ...base, resizeEnd: false }).position).toBe(400); // 600 − 200
      expect(panedComputePosition({ ...base, resizeStart: false }).position).toBe(100);
    });

    it('keeps the offset or the ratio when the size changes', () => {
      const resized = { ...base, allocation: 800, lastAllocation: 600, position: 150 };
      expect(panedComputePosition(resized).position).toBe(200); // both resize: ratio
      expect(panedComputePosition({ ...resized, resizeEnd: false }).position).toBe(350); // start takes the change
      expect(panedComputePosition({ ...resized, resizeStart: false }).position).toBe(150); // end takes it
    });

    it('limits the position by the children that may not shrink', () => {
      const r = panedComputePosition({ ...base, position: 20, lastAllocation: 600, shrinkStart: false, shrinkEnd: false });
      expect(r).toEqual({ position: 100, min: 100, max: 400 });
      expect(panedComputePosition({ ...base, position: 590, lastAllocation: 600, shrinkEnd: false }).position).toBe(400);
      expect(panedComputePosition({ ...base, position: 590, lastAllocation: 600 })).toEqual({ position: 590, min: 0, max: 600 });
    });
  });

  it('has a focusable separator (APG Window Splitter) controlling the start pane', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const paned = await loader.getHarness(CpuiPanedHarness);
    const handle = await paned.getHandle();
    expect(await handle.getAttribute('role')).toBe('separator');
    expect(await handle.getAttribute('tabindex')).toBe('0');
    expect(await handle.getAttribute('aria-orientation')).toBe('vertical');
    expect(await handle.getAttribute('aria-valuemin')).toBe('0');
    expect(await handle.getAttribute('aria-valuemax')).toBe('100');
    expect(await paned.getValue()).toBe(50);
    expect(await paned.getHandleLabel()).toBe('Resize Panes');
    const controls = await handle.getAttribute('aria-controls');
    expect(fixture.nativeElement.querySelector(`#${controls}`).textContent).toBe('List');
  });

  it('follows orientation, wide handle and label', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const paned = await loader.getHarness(CpuiPanedHarness);
    fixture.componentInstance.orientation.set('vertical');
    fixture.componentInstance.wide.set(true);
    fixture.componentInstance.label.set('Resize patient list');
    expect(await paned.getOrientation()).toBe('vertical');
    expect(await paned.isWideHandle()).toBe(true);
    expect(await (await paned.getHandle()).getAttribute('aria-orientation')).toBe('horizontal');
    expect(await paned.getHandleLabel()).toBe('Resize patient list');
  });
});
