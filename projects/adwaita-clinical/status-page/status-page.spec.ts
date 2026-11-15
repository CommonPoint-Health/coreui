// SPDX-License-Identifier: LGPL-3.0-or-later
import { Component } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwStatusPage } from './status-page';
import { AdwStatusPageHarness } from './testing/status-page-harness';

@Component({
  imports: [AdwStatusPage],
  template: `
    <adw-status-page iconName="patient-search-symbolic" title="No Patients Found" description="Try another name.">
      <button>New Search</button>
    </adw-status-page>
    <adw-status-page title="Loading" spinner compact [headingLevel]="3" />
  `,
})
class Host {}

describe('AdwStatusPage', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('shows the icon, a heading title, the description and the content', async () => {
    const { fixture, loader } = setup();
    const page = await loader.getHarness(AdwStatusPageHarness.with({ title: 'No Patients Found' }));
    expect(await page.getIconName()).toBe('patient-search-symbolic');
    expect(await page.getDescription()).toBe('Try another name.');
    const el = fixture.nativeElement.querySelector('adw-status-page') as HTMLElement;
    const title = el.querySelector('.title') as HTMLElement;
    expect(title.getAttribute('role')).toBe('heading');
    expect(title.getAttribute('aria-level')).toBe('2');
    expect(el.getAttribute('aria-labelledby')).toBe(title.id);
    expect(el.querySelector('button')?.textContent).toBe('New Search');
    expect(el.querySelector('adw-icon')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('spinner and compact variants', async () => {
    const { fixture, loader } = setup();
    const page = await loader.getHarness(AdwStatusPageHarness.with({ title: 'Loading' }));
    expect(await page.hasSpinner()).toBe(true);
    expect(await page.isCompact()).toBe(true);
    const el = fixture.nativeElement.querySelectorAll('adw-status-page')[1] as HTMLElement;
    expect(el.getAttribute('aria-busy')).toBe('true');
    expect(el.querySelector('.title')?.getAttribute('aria-level')).toBe('3');
  });
});
