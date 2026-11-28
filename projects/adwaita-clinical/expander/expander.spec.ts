// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwExpander, AdwExpanderLabel } from './expander';
import { AdwExpanderHarness } from './testing/expander-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwExpander, AdwExpanderLabel],
  template: `
    <adw-expander label="History" [(expanded)]="open"><p>Admitted 2024</p></adw-expander>
    <adw-expander disabled><b adwExpanderLabel>Locked</b><p>Hidden</p></adw-expander>
    <adw-expander label="Allergies" expanded (expandedChange)="changes.push($event)"><p>None known</p></adw-expander>
  `,
})
class Host {
  readonly open = signal(false);
  readonly changes: boolean[] = [];
}

describe('AdwExpander', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('is a disclosure button controlling its content', async () => {
    const { host, fixture, loader } = setup();
    const ex = await loader.getHarness(AdwExpanderHarness.with({ label: 'History' }));
    expect(await ex.isExpanded()).toBe(false);
    expect(await ex.getContentText()).toBe('');
    await ex.toggle();
    expect(host.open()).toBe(true);
    expect(await ex.getContentText()).toBe('Admitted 2024');
    const button = fixture.nativeElement.querySelector('.adw-expander .title') as HTMLButtonElement;
    expect(button.type).toBe('button');
    expect(document.getElementById(button.getAttribute('aria-controls')!)?.textContent?.trim()).toBe('Admitted 2024');
  });

  it('follows the model and ignores clicks while disabled', async () => {
    const { host, loader } = setup();
    host.open.set(true);
    expect(await (await loader.getHarness(AdwExpanderHarness.with({ label: 'History' }))).isExpanded()).toBe(true);
    const locked = await loader.getHarness(AdwExpanderHarness.with({ label: 'Locked' }));
    expect(await locked.isDisabled()).toBe(true);
    await locked.toggle();
    expect(await locked.isExpanded()).toBe(false);
  });

  it('uses until-found for find-in-page and expands on beforematch', () => {
    const { fixture } = setup();
    const el = fixture.nativeElement as HTMLElement;
    const content = el.querySelector('adw-expander .child') as HTMLElement;
    expect(content.getAttribute('hidden')).toBe('until-found');
    content.dispatchEvent(new Event('beforematch'));
    fixture.detectChanges();
    expect(content.hasAttribute('hidden')).toBe(false);
  });

  it('takes expanded as a bare attribute and emits expandedChange for a change from inside', async () => {
    const { host, loader } = setup();
    const ex = await loader.getHarness(AdwExpanderHarness.with({ label: 'Allergies' }));
    expect(await ex.isExpanded()).toBe(true);
    await ex.toggle();
    expect(await ex.isExpanded()).toBe(false);
    expect(host.changes).toEqual([false]);
  });
});
