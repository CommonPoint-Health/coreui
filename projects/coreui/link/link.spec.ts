// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiLink } from './link';
import { CpuiLinkHarness } from './testing/link-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiLink],
  template: `
    <p>See the <a cpui-link id="inline" href="#r" [disabled]="disabled()" (click)="clicks.set(clicks() + 1)">results</a>.</p>
    <a cpui-link standalone id="standalone" href="#s">Standalone</a>
    <button cpui-link id="button" [visited]="visited()" [disabled]="disabled()">Show all</button>
  `,
})
class Host {
  readonly disabled = signal(false);
  readonly visited = signal(false);
  readonly clicks = signal(0);
}

describe('CpuiLink', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('keeps native semantics', async () => {
    const { fixture, loader } = setup();
    const inline = await loader.getHarness(CpuiLinkHarness.with({ text: 'results' }));
    expect(await inline.getHref()).toBe('#r');
    expect(await inline.isStandalone()).toBe(false);
    const button = fixture.nativeElement.querySelector('#button') as HTMLButtonElement;
    expect(button.type).toBe('button');
    expect(button.getAttribute('role')).toBeNull();
  });

  it('gives buttons and standalone links a button box', async () => {
    const { loader } = setup();
    expect(await (await loader.getHarness(CpuiLinkHarness.with({ selector: '#standalone' }))).isStandalone()).toBe(true);
    expect(await (await loader.getHarness(CpuiLinkHarness.with({ selector: '#button' }))).isStandalone()).toBe(true);
  });

  it('reflects visited', async () => {
    const { host, loader } = setup();
    const button = await loader.getHarness(CpuiLinkHarness.with({ text: 'Show all' }));
    expect(await button.isVisited()).toBe(false);
    host.visited.set(true);
    expect(await button.isVisited()).toBe(true);
  });

  it('disables links with aria-disabled and blocks activation', async () => {
    const { fixture, host, loader } = setup();
    const inline = await loader.getHarness(CpuiLinkHarness.with({ text: 'results' }));
    await inline.click();
    expect(host.clicks()).toBe(1);
    host.disabled.set(true);
    fixture.detectChanges();
    expect(await inline.isDisabled()).toBe(true);
    expect((await loader.getAllHarnesses(CpuiLinkHarness.with({ disabled: true }))).length).toBe(2);
    const a = fixture.nativeElement.querySelector('#inline') as HTMLAnchorElement;
    expect(a.getAttribute('tabindex')).toBe('-1');
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    a.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(host.clicks()).toBe(1);
  });
});
