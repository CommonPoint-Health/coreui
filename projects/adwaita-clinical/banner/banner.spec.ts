// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwBanner } from './banner';
import { AdwBannerHarness } from './testing/banner-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwBanner],
  template: `
    <adw-banner title="Chart open elsewhere" buttonLabel="Take Over" buttonStyle="suggested"
                [revealed]="shown()" (buttonClicked)="clicks = clicks + 1" />
  `,
})
class Host {
  readonly shown = signal(false);
  clicks = 0;
}

describe('AdwBanner', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('is hidden and inert until revealed', async () => {
    const { host, fixture, loader } = setup();
    const banner = await loader.getHarness(AdwBannerHarness);
    expect(await banner.isRevealed()).toBe(false);
    const el = fixture.nativeElement.querySelector('adw-banner') as HTMLElement;
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelector('.revealer')?.hasAttribute('inert')).toBe(true);
    host.shown.set(true);
    expect(await banner.isRevealed()).toBe(true);
    expect(el.getAttribute('aria-hidden')).toBeNull();
    expect(document.getElementById(el.getAttribute('aria-labelledby')!)?.textContent).toBe('Chart open elsewhere');
  });

  it('emits buttonClicked; the button has the requested style', async () => {
    const { host, fixture, loader } = setup();
    host.shown.set(true);
    const banner = await loader.getHarness(AdwBannerHarness);
    expect((await banner.getButtonLabel())?.trim()).toBe('Take Over');
    await banner.clickButton();
    expect(host.clicks).toBe(1);
    expect(fixture.nativeElement.querySelector('adw-banner button').classList).toContain('suggested-action');
  });
});
