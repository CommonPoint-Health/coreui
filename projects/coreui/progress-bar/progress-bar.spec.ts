// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, LOCALE_ID, signal, viewChild } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeDe from '@angular/common/locales/de';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { type StatusVariant } from 'commonpoint-health-coreui';
import { CpuiProgressBar } from './progress-bar';
import { CpuiProgressBarHarness } from './testing/progress-bar-harness';

registerLocaleData(localeDe);

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiProgressBar],
  template: `
    <cpui-progress-bar aria-label="Upload" [fraction]="fraction()" showText [text]="text()" />
    <cpui-progress-bar aria-label="Loading" indeterminate />
    <cpui-progress-bar #syncing aria-label="Syncing" [fraction]="syncFraction()" [pulseStep]="0.4" />
  `,
})
class Host {
  readonly syncing = viewChild.required<CpuiProgressBar>('syncing');
  readonly syncFraction = signal(0);
  readonly fraction = signal(0.42);
  readonly text = signal<string | null>(null);
}

describe('CpuiProgressBar', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('is a progressbar with a percentage', async () => {
    const { fixture, host, loader } = setup();
    const el = fixture.nativeElement.querySelector('cpui-progress-bar') as HTMLElement;
    expect(el.getAttribute('role')).toBe('progressbar');
    const upload = await loader.getHarness(CpuiProgressBarHarness.with({ label: 'Upload' }));
    expect(await upload.getValue()).toBe(42);
    expect(await upload.getText()).toBe('42%');
    host.fraction.set(2);
    expect(await upload.getValue()).toBe(100);
  });

  it('shows custom text as the value text', async () => {
    const { fixture, host, loader } = setup();
    host.text.set('3 of 7 files');
    const upload = await loader.getHarness(CpuiProgressBarHarness.with({ label: 'Upload' }));
    expect(await upload.getText()).toBe('3 of 7 files');
    expect((fixture.nativeElement.querySelector('cpui-progress-bar') as HTMLElement).getAttribute('aria-valuetext')).toBe('3 of 7 files');
  });

  it('drops the value in indeterminate mode and sets aria-busy', async () => {
    const { loader } = setup();
    const loading = await loader.getHarness(CpuiProgressBarHarness.with({ label: 'Loading' }));
    expect(await loading.isIndeterminate()).toBe(true);
    expect(await loading.getValue()).toBeNull();
  });

  it('formats the percentage for the app locale', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'de' }] });
    const { loader } = setup();
    expect(await (await loader.getHarness(CpuiProgressBarHarness.with({ label: 'Upload' }))).getText()).toBe('42\u00a0%');
  });

  describe('pulse()', () => {
    function block(fixture: { nativeElement: HTMLElement }): HTMLElement {
      return fixture.nativeElement.querySelector('[aria-label="Syncing"] .cpui-progress-bar-progress') as HTMLElement;
    }

    it('enters stepped activity mode: busy, no value', async () => {
      const { fixture, host, loader } = setup();
      const syncing = await loader.getHarness(CpuiProgressBarHarness.with({ label: 'Syncing' }));
      expect(await syncing.isIndeterminate()).toBe(false);
      host.syncing().pulse();
      fixture.detectChanges();
      expect(await syncing.isIndeterminate()).toBe(true);
      expect(await syncing.getValue()).toBeNull();
      expect(block(fixture).classList).toContain('stepped');
      expect(block(fixture).style.getPropertyValue('--cpui-pulse-pos')).toBe('0');
    });

    it('moves one pulseStep per call and bounces at either end', () => {
      const { fixture, host } = setup();
      const positions: string[] = [];
      for (let i = 0; i < 6; i++) {
        host.syncing().pulse();
        fixture.detectChanges();
        positions.push(block(fixture).style.getPropertyValue('--cpui-pulse-pos'));
      }
      // Start 0, then 0.4, 0.8, the end (1), back 0.6, 0.2 (GTK clamps at the end and turns).
      expect(positions.map(Number).map((n) => Math.round(n * 10) / 10)).toEqual([0, 0.4, 0.8, 1, 0.6, 0.2]);
    });

    it('leaves activity mode when the fraction changes', async () => {
      const { fixture, host, loader } = setup();
      host.syncing().pulse();
      fixture.detectChanges();
      host.syncFraction.set(0.5);
      fixture.detectChanges();
      const syncing = await loader.getHarness(CpuiProgressBarHarness.with({ label: 'Syncing' }));
      expect(await syncing.isIndeterminate()).toBe(false);
      expect(await syncing.getValue()).toBe(50);
    });
  });
});

describe('CpuiProgressBar variant', () => {
  @Component({
    imports: [CpuiProgressBar],
    template: `<cpui-progress-bar aria-label="Transfusion" [fraction]="0.5" [variant]="variant()" />`,
  })
  class StatusHost {
    readonly variant = signal<StatusVariant | null>('urgent');
  }

  it('colours the fill with a status', async () => {
    const fixture = TestBed.createComponent(StatusHost);
    fixture.detectChanges();
    const bar = await TestbedHarnessEnvironment.loader(fixture).getHarness(CpuiProgressBarHarness);
    expect(await bar.getVariant()).toBe('urgent');
    fixture.componentInstance.variant.set(null);
    expect(await bar.getVariant()).toBeNull();
  });
});
