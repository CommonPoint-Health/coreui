// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiIconLink } from './icon-link';
import { CpuiIconLinkHarness } from './testing/icon-link-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiIconLink],
  template: `
    <a cpui-icon-link iconName="document-open-symbolic" href="#summary" [disabled]="disabled()" (click)="clicks = clicks + 1">Discharge summary</a>
    <a cpui-icon-link external href="https://portal.example.org">Lab portal</a>
    <a cpui-icon-link iconName="go-next-symbolic" iconPosition="end" href="#next">Next</a>
  `,
})
class Host {
  readonly disabled = signal(false);
  clicks = 0;
}

describe('CpuiIconLink', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return { fixture, host: fixture.componentInstance, link: (text: string) => loader.getHarness(CpuiIconLinkHarness.with({ text })) };
  }

  it('is a native link with a decorative icon before the label', async () => {
    const { fixture, link } = setup();
    const summary = await link('Discharge summary');
    expect(await summary.getHref()).toBe('#summary');
    expect(await summary.getIconNames()).toEqual(['document-open-symbolic']);
    const a = (fixture.nativeElement as HTMLElement).querySelector('a')!;
    expect(a.querySelector('cpui-icon')?.getAttribute('aria-hidden')).toBe('true');
    expect(a.firstElementChild?.tagName).toBe('CPUI-ICON');
  });

  it('puts the icon after the label with iconPosition end', async () => {
    const { fixture } = setup();
    const a = (fixture.nativeElement as HTMLElement).querySelectorAll('a')[2]!;
    expect(a.lastElementChild?.tagName).toBe('CPUI-ICON');
  });

  it('opens external links in a new tab and says so', async () => {
    const { fixture, link } = setup();
    const portal = await link('Lab portal');
    expect(await portal.isExternal()).toBe(true);
    expect(await portal.getIconNames()).toEqual(['external-link-symbolic']);
    const a = (fixture.nativeElement as HTMLElement).querySelectorAll('a')[1]!;
    expect(a.getAttribute('rel')).toBe('noopener noreferrer');
    expect(a.querySelector('.label')!.textContent! + a.querySelector('.visually-hidden')!.textContent!).toBe('Lab portal (opens in a new tab)');
  });

  it('blocks a disabled link and takes it out of the tab order', async () => {
    const { fixture, host, link } = setup();
    host.disabled.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    const summary = await link('Discharge summary');
    expect(await summary.isDisabled()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).querySelector('a')!.getAttribute('tabindex')).toBe('-1');
    await summary.click();
    expect(host.clicks).toBe(0);
  });
});
