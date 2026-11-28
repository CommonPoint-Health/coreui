// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { type StatusVariant } from 'adwaita-clinical';
import { AdwLevelBar, LevelBarOffsets } from './level-bar';
import { AdwLevelBarHarness } from './testing/level-bar-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwLevelBar],
  template: `
    <adw-level-bar aria-label="Strength" [value]="strength()" />
    <adw-level-bar aria-label="Pain" mode="discrete" [min]="0" [max]="10" [value]="pain()" [offsets]="painOffsets" />
  `,
})
class Host {
  readonly strength = signal(0.6);
  readonly pain = signal(7);
  readonly painOffsets: LevelBarOffsets = { low: 3, high: 7, full: 10 };
}

describe('AdwLevelBar', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('is a meter with its range', async () => {
    const { fixture } = setup();
    const el = fixture.nativeElement.querySelector('adw-level-bar') as HTMLElement;
    expect(el.getAttribute('role')).toBe('meter');
    expect(el.getAttribute('aria-valuenow')).toBe('0.6');
    expect(el.getAttribute('aria-valuemin')).toBe('0');
    expect(el.getAttribute('aria-valuemax')).toBe('1');
  });

  it('names the fill level from the offsets, as GTK does', async () => {
    const { host, loader } = setup();
    const bar = await loader.getHarness(AdwLevelBarHarness.with({ label: 'Strength' }));
    expect(await bar.getLevel()).toBe('high');
    host.strength.set(0.2);
    expect(await bar.getLevel()).toBe('low');
    host.strength.set(0.25);
    expect(await bar.getLevel()).toBe('low');
    host.strength.set(1);
    expect(await bar.getLevel()).toBe('full');
    host.strength.set(0);
    expect(await bar.getFilledBlockCount()).toBe(0);
    host.strength.set(5);
    expect(await bar.getValue()).toBe(1);
  });

  it('draws one block per unit in discrete mode', async () => {
    const { host, loader } = setup();
    const bar = await loader.getHarness(AdwLevelBarHarness.with({ label: 'Pain' }));
    expect(await bar.getBlockCount()).toBe(10);
    expect(await bar.getFilledBlockCount()).toBe(7);
    expect(await bar.getLevel()).toBe('high');
    host.pain.set(2);
    expect(await bar.getFilledBlockCount()).toBe(2);
    expect(await bar.getLevel()).toBe('low');
  });
});

describe('AdwLevelBar variant', () => {
  @Component({
    imports: [AdwLevelBar],
    template: `<adw-level-bar aria-label="Potassium" [value]="0.6" [variant]="variant()" />`,
  })
  class StatusHost {
    readonly variant = signal<StatusVariant | null>(null);
  }

  it('colours the fill with a status, keeping the offset level', async () => {
    const fixture = TestBed.createComponent(StatusHost);
    fixture.detectChanges();
    const bar = await TestbedHarnessEnvironment.loader(fixture).getHarness(AdwLevelBarHarness);
    expect(await bar.getVariant()).toBeNull();
    fixture.componentInstance.variant.set('critical');
    expect(await bar.getVariant()).toBe('critical');
    expect(await bar.getLevel()).toBe('high');
  });
});
