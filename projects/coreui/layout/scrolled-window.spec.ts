// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiScrolledWindow, type UndershootEdge } from './scrolled-window';
import { CpuiScrolledWindowHarness } from './testing/scrolled-window-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiScrolledWindow],
  template: `
    <div cpuiScrolledWindow id="a" undershoot="bottom top"></div>
    <div cpuiScrolledWindow id="b" [undershoot]="edges()"></div>
    <div cpuiScrolledWindow id="c"></div>
  `,
})
class Host {
  readonly edges = signal<readonly UndershootEdge[]>(['end']);
}

describe('CpuiScrolledWindow', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('sets the undershoot classes from a string or a list', async () => {
    const { fixture, loader } = setup();
    const harness = (id: string) => loader.getHarness(CpuiScrolledWindowHarness.with({ selector: `#${id}` }));
    expect(await (await harness('a')).getUndershoot()).toEqual(['top', 'bottom']);
    expect(await (await harness('b')).getUndershoot()).toEqual(['end']);
    expect(await (await harness('c')).getUndershoot()).toEqual([]);
    fixture.componentInstance.edges.set(['start', 'top']);
    fixture.detectChanges();
    expect(await (await harness('b')).getUndershoot()).toEqual(['top', 'start']);
  });
});
