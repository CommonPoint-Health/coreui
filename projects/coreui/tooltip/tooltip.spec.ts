// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiTooltip } from './tooltip';
import { CpuiTooltipHarness } from './testing/tooltip-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiTooltip],
  template: `
    <button id="a" [cpuiTooltip]="text()" [cpuiTooltipShowDelay]="10" [cpuiTooltipDisabled]="off()">Print</button>
    <button id="b" aria-label="Search" cpuiTooltip="Search" [cpuiTooltipShowDelay]="10">S</button>
    <button id="c" cpuiTooltip="" [cpuiTooltipShowDelay]="10">No tooltip</button>
  `,
})
class Host {
  readonly text = signal('Print the summary');
  readonly off = signal(false);
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('CpuiTooltip', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('shows on hover and hides when the pointer leaves', async () => {
    const { loader } = setup();
    const tip = await loader.getHarness(CpuiTooltipHarness.with({ selector: '#a' }));
    expect(await tip.isOpen()).toBe(false);
    await tip.show();
    expect(await tip.getText()).toBe('Print the summary');
    await tip.hide();
    expect(await tip.isOpen()).toBe(false);
  });

  it('gives the element its text as a description, unless it repeats the aria-label', async () => {
    const { fixture, host, loader } = setup();
    const a = await loader.getHarness(CpuiTooltipHarness.with({ selector: '#a' }));
    expect(await a.getDescription()).toBe('Print the summary');
    host.text.set('Print');
    fixture.detectChanges();
    expect(await a.getDescription()).toBe('Print');
    const b = fixture.nativeElement.querySelector('#b') as HTMLElement;
    expect(b.hasAttribute('aria-describedby')).toBe(false);
  });

  it('closes on Escape', async () => {
    const { loader } = setup();
    const tip = await loader.getHarness(CpuiTooltipHarness.with({ selector: '#a' }));
    await tip.show();
    await tip.pressEscape();
    expect(await tip.isOpen()).toBe(false);
  });

  it('stays open while the pointer is over the tooltip', async () => {
    const { loader } = setup();
    const tip = await loader.getHarness(CpuiTooltipHarness.with({ selector: '#a' }));
    await tip.show();
    const panel = document.querySelector('.cpui-tooltip') as HTMLElement;
    (await tip.host()).mouseAway();
    panel.dispatchEvent(new PointerEvent('pointerenter'));
    await wait(200);
    expect(await tip.isOpen()).toBe(true);
    panel.dispatchEvent(new PointerEvent('pointerleave'));
    await wait(200);
    expect(await tip.isOpen()).toBe(false);
  });

  it('does nothing when empty or disabled', async () => {
    const { fixture, host, loader } = setup();
    const empty = await loader.getHarness(CpuiTooltipHarness.with({ selector: '#c' }));
    await (await empty.host()).hover();
    await wait(60);
    expect(await empty.isOpen()).toBe(false);
    host.off.set(true);
    fixture.detectChanges();
    const a = await loader.getHarness(CpuiTooltipHarness.with({ selector: '#a' }));
    await (await a.host()).hover();
    await wait(60);
    expect(await a.isOpen()).toBe(false);
    expect(await a.getDescription()).toBe('');
  });
});
