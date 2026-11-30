// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiCard } from './card';
import { CpuiFrame } from './frame';
import { CpuiSeparator } from './separator';
import { CpuiCardHarness } from './testing/card-harness';
import { CpuiFrameHarness } from './testing/frame-harness';
import { CpuiSeparatorHarness } from './testing/separator-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiCard, CpuiFrame, CpuiSeparator],
  template: `
    <button cpui-card id="b" [disabled]="disabled()" (click)="clicks = clicks + 1">Results</button>
    <button cpui-card id="t" [(active)]="pinned">Pinned</button>
    <a cpui-card id="a" href="#x" osd [disabled]="disabled()" (click)="clicks = clicks + 1">Orders</a>
    <cpui-frame id="f1" label="Allergies"><p>None known</p></cpui-frame>
    <cpui-frame id="f2"><p>Unlabelled</p></cpui-frame>
    <hr cpui-separator id="s1" />
    <hr cpui-separator id="s2" orientation="vertical" />
    <hr cpui-separator id="s3" spacer />
  `,
})
class Host {
  readonly disabled = signal(false);
  readonly pinned = signal(false);
  clicks = 0;
}

describe('card entry point', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  describe('CpuiCard', () => {
    it('is an activatable card on a native button (type button) or link', async () => {
      const { fixture } = setup();
      const b = fixture.nativeElement.querySelector('#b') as HTMLButtonElement;
      expect(b.type).toBe('button');
      expect(b.classList).toContain('card');
      expect(b.classList).toContain('activatable');
      const a = fixture.nativeElement.querySelector('#a') as HTMLAnchorElement;
      expect(a.hasAttribute('type')).toBe(false);
      expect(a.classList).toContain('osd');
    });

    it('activates on click', async () => {
      const { host, loader } = setup();
      await (await loader.getHarness(CpuiCardHarness.with({ text: 'Results' }))).click();
      await (await loader.getHarness(CpuiCardHarness.with({ text: 'Orders' }))).click();
      expect(host.clicks).toBe(2);
    });

    it('blocks activation while disabled, natively or with aria-disabled', async () => {
      const { host, fixture, loader } = setup();
      host.disabled.set(true);
      fixture.detectChanges();
      const b = await loader.getHarness(CpuiCardHarness.with({ text: 'Results' }));
      const a = await loader.getHarness(CpuiCardHarness.with({ text: 'Orders' }));
      expect(await b.isDisabled()).toBe(true);
      expect(await a.isDisabled()).toBe(true);
      const link = fixture.nativeElement.querySelector('#a') as HTMLAnchorElement;
      expect(link.getAttribute('tabindex')).toBe('-1');
      await a.click();
      expect(host.clicks).toBe(0);
    });

    it('is a toggle card with active: aria-pressed, flipped by a click', async () => {
      const { host, loader } = setup();
      const plain = await loader.getHarness(CpuiCardHarness.with({ text: 'Results' }));
      const toggle = await loader.getHarness(CpuiCardHarness.with({ text: 'Pinned' }));
      expect(await plain.isToggle()).toBe(false);
      expect(await toggle.isToggle()).toBe(true);
      expect(await toggle.isActive()).toBe(false);
      await toggle.click();
      expect(await toggle.isActive()).toBe(true);
      expect(host.pinned()).toBe(true);
    });
  });

  describe('CpuiFrame', () => {
    it('is a group named by its label', async () => {
      const { fixture, loader } = setup();
      const frame = await loader.getHarness(CpuiFrameHarness.with({ label: 'Allergies' }));
      expect(await frame.getRole()).toBe('group');
      const el = fixture.nativeElement.querySelector('#f1') as HTMLElement;
      const label = el.querySelector('.cpui-frame-label') as HTMLElement;
      expect(el.getAttribute('aria-labelledby')).toBe(label.id);
    });

    it('has no role without a label', async () => {
      const { loader } = setup();
      const frame = await loader.getHarness(CpuiFrameHarness.with({ selector: '#f2' }));
      expect(await frame.getLabel()).toBeNull();
      expect(await frame.getRole()).toBeNull();
    });
  });

  describe('CpuiSeparator', () => {
    it('keeps the native separator role and states the vertical orientation', async () => {
      const { fixture, loader } = setup();
      const [h, v, spacer] = await loader.getAllHarnesses(CpuiSeparatorHarness);
      expect(await h.getOrientation()).toBe('horizontal');
      expect(await v.getOrientation()).toBe('vertical');
      expect(await spacer.isSpacer()).toBe(true);
      const el = (id: string) => fixture.nativeElement.querySelector(id) as HTMLElement;
      expect(el('#s1').hasAttribute('aria-orientation')).toBe(false);
      expect(el('#s2').getAttribute('aria-orientation')).toBe('vertical');
      expect(el('#s3').getAttribute('role')).toBe('none');
    });
  });
});
