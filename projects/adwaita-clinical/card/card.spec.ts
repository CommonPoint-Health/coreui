// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwCard } from './card';
import { AdwFrame } from './frame';
import { AdwSeparator } from './separator';
import { AdwCardHarness } from './testing/card-harness';
import { AdwFrameHarness } from './testing/frame-harness';
import { AdwSeparatorHarness } from './testing/separator-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwCard, AdwFrame, AdwSeparator],
  template: `
    <button adw-card id="b" [disabled]="disabled()" (click)="clicks = clicks + 1">Results</button>
    <button adw-card id="t" [(active)]="pinned">Pinned</button>
    <a adw-card id="a" href="#x" osd [disabled]="disabled()" (click)="clicks = clicks + 1">Orders</a>
    <adw-frame id="f1" label="Allergies"><p>None known</p></adw-frame>
    <adw-frame id="f2"><p>Unlabelled</p></adw-frame>
    <hr adw-separator id="s1" />
    <hr adw-separator id="s2" orientation="vertical" />
    <hr adw-separator id="s3" spacer />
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

  describe('AdwCard', () => {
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
      await (await loader.getHarness(AdwCardHarness.with({ text: 'Results' }))).click();
      await (await loader.getHarness(AdwCardHarness.with({ text: 'Orders' }))).click();
      expect(host.clicks).toBe(2);
    });

    it('blocks activation while disabled, natively or with aria-disabled', async () => {
      const { host, fixture, loader } = setup();
      host.disabled.set(true);
      fixture.detectChanges();
      const b = await loader.getHarness(AdwCardHarness.with({ text: 'Results' }));
      const a = await loader.getHarness(AdwCardHarness.with({ text: 'Orders' }));
      expect(await b.isDisabled()).toBe(true);
      expect(await a.isDisabled()).toBe(true);
      const link = fixture.nativeElement.querySelector('#a') as HTMLAnchorElement;
      expect(link.getAttribute('tabindex')).toBe('-1');
      await a.click();
      expect(host.clicks).toBe(0);
    });

    it('is a toggle card with active: aria-pressed, flipped by a click', async () => {
      const { host, loader } = setup();
      const plain = await loader.getHarness(AdwCardHarness.with({ text: 'Results' }));
      const toggle = await loader.getHarness(AdwCardHarness.with({ text: 'Pinned' }));
      expect(await plain.isToggle()).toBe(false);
      expect(await toggle.isToggle()).toBe(true);
      expect(await toggle.isActive()).toBe(false);
      await toggle.click();
      expect(await toggle.isActive()).toBe(true);
      expect(host.pinned()).toBe(true);
    });
  });

  describe('AdwFrame', () => {
    it('is a group named by its label', async () => {
      const { fixture, loader } = setup();
      const frame = await loader.getHarness(AdwFrameHarness.with({ label: 'Allergies' }));
      expect(await frame.getRole()).toBe('group');
      const el = fixture.nativeElement.querySelector('#f1') as HTMLElement;
      const label = el.querySelector('.adw-frame-label') as HTMLElement;
      expect(el.getAttribute('aria-labelledby')).toBe(label.id);
    });

    it('has no role without a label', async () => {
      const { loader } = setup();
      const frame = await loader.getHarness(AdwFrameHarness.with({ selector: '#f2' }));
      expect(await frame.getLabel()).toBeNull();
      expect(await frame.getRole()).toBeNull();
    });
  });

  describe('AdwSeparator', () => {
    it('keeps the native separator role and states the vertical orientation', async () => {
      const { fixture, loader } = setup();
      const [h, v, spacer] = await loader.getAllHarnesses(AdwSeparatorHarness);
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
