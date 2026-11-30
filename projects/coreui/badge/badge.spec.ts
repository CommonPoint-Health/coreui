// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiBadge } from './badge';
import { CpuiIndicatorBin } from './indicator-bin';
import { CpuiBadgeHarness, CpuiIndicatorBinHarness } from './testing/badge-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiBadge, CpuiIndicatorBin],
  template: `
    <cpui-badge>Draft</cpui-badge>
    <cpui-badge variant="critical" iconName="dialog-warning-symbolic">Critical</cpui-badge>

    <cpui-indicator-bin id="basket" [badgeNumber]="count()" [max]="max()" [needsAttention]="attention()">
      <button id="basket-button" aria-describedby="hint">In basket</button>
    </cpui-indicator-bin>
    <span id="hint">Opens the in basket</span>
    <cpui-indicator-bin id="dot" [needsAttention]="attention()"><button>Notifications</button></cpui-indicator-bin>
    <cpui-indicator-bin id="plain" [badgeNumber]="3"><span>Results</span></cpui-indicator-bin>
  `,
})
class Host {
  readonly count = signal(12);
  readonly max = signal(999);
  readonly attention = signal(true);
}

describe('CpuiBadge', () => {
  it('shows its label with the variant as a class', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const [draft, critical] = await loader.getAllHarnesses(CpuiBadgeHarness);
    expect(await draft!.getText()).toBe('Draft');
    expect(await draft!.getVariant()).toBe('neutral');
    expect(await critical!.getVariant()).toBe('critical');
    expect((fixture.nativeElement as HTMLElement).querySelector('.cpui-badge.critical cpui-icon')?.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('CpuiIndicatorBin', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const bin = (id: string) => loader.getHarness(CpuiIndicatorBinHarness.with({ selector: `#${id}` }));
    return { fixture, host: fixture.componentInstance, bin };
  }

  it('shows the number, capped at max', async () => {
    const { fixture, host, bin } = setup();
    const basket = await bin('basket');
    expect(await basket.getLabel()).toBe('12');
    host.max.set(99);
    host.count.set(120);
    fixture.detectChanges();
    expect(await basket.getLabel()).toBe('99+');
    host.count.set(0);
    host.max.set(999);
    fixture.detectChanges();
    // needsAttention alone: a dot.
    expect(await basket.isShown()).toBe(true);
    expect(await basket.getLabel()).toBe('');
  });

  it('shows a dot for attention and nothing otherwise', async () => {
    const { fixture, host, bin } = setup();
    const dot = await bin('dot');
    expect(await dot.isShown()).toBe(true);
    host.attention.set(false);
    fixture.detectChanges();
    expect(await dot.isShown()).toBe(false);
  });

  it('describes the badge on the focusable content, keeping its own description', async () => {
    const { fixture, host, bin } = setup();
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('#basket-button')!;
    const ids = button.getAttribute('aria-describedby')!.split(' ');
    expect(ids[0]).toBe('hint');
    expect(document.getElementById(ids[1]!)?.textContent).toBe('Has a badge: 12. Attention requested.');
    expect(await (await bin('basket')).getDescription()).toBe('Has a badge: 12. Attention requested.');
    host.count.set(0);
    host.attention.set(false);
    // Leaves only the app's own description once nothing shows.
    fixture.detectChanges();
    await fixture.whenStable();
    expect(button.getAttribute('aria-describedby')).toBe('hint');
  });

  it('adds nothing when the content has no focusable element', async () => {
    const { bin } = setup();
    expect(await (await bin('plain')).getDescription()).toBe('');
  });
});
