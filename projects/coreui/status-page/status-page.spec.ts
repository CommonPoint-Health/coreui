// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiStatusPage, CpuiStatusPageImage } from './status-page';
import { CpuiStatusPageHarness } from './testing/status-page-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiStatusPage, CpuiStatusPageImage],
  template: `
    <cpui-status-page iconName="patient-search-symbolic" title="No Patients Found" description="Try another name.">
      <button>New Search</button>
    </cpui-status-page>
    <cpui-status-page title="Loading" spinner compact [headingLevel]="3" />
    <cpui-status-page title="All Done" iconName="patient-search-symbolic">
      <img cpuiStatusPageImage alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />
      <p>Below</p>
    </cpui-status-page>
  `,
})
class Host {}

describe('CpuiStatusPage', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return { fixture, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('shows the icon, a heading title, the description and the content', async () => {
    const { fixture, loader } = setup();
    const page = await loader.getHarness(CpuiStatusPageHarness.with({ title: 'No Patients Found' }));
    expect(await page.getIconName()).toBe('patient-search-symbolic');
    expect(await page.getDescription()).toBe('Try another name.');
    const el = fixture.nativeElement.querySelector('cpui-status-page') as HTMLElement;
    const title = el.querySelector('.title') as HTMLElement;
    expect(title.getAttribute('role')).toBe('heading');
    expect(title.getAttribute('aria-level')).toBe('2');
    expect(el.getAttribute('aria-labelledby')).toBe(title.id);
    expect(el.querySelector('button')?.textContent).toBe('New Search');
    expect(el.querySelector('cpui-icon')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows an image in place of the icon (paintable)', async () => {
    const { fixture, loader } = setup();
    const page = await loader.getHarness(CpuiStatusPageHarness.with({ title: 'All Done' }));
    expect(await page.hasImage()).toBe(true);
    expect(await page.getIconName()).toBeNull();
    const el = fixture.nativeElement.querySelectorAll('cpui-status-page')[2] as HTMLElement;
    const img = el.querySelector('img')!;
    expect(img.parentElement!.classList).toContain('icon');
    // The rest of the content stays below the labels.
    expect(el.querySelector('.box > p')?.textContent).toBe('Below');
    const other = await loader.getHarness(CpuiStatusPageHarness.with({ title: 'No Patients Found' }));
    expect(await other.hasImage()).toBe(false);
  });

  it('spinner and compact variants', async () => {
    const { fixture, loader } = setup();
    const page = await loader.getHarness(CpuiStatusPageHarness.with({ title: 'Loading' }));
    expect(await page.hasSpinner()).toBe(true);
    expect(await page.isCompact()).toBe(true);
    const el = fixture.nativeElement.querySelectorAll('cpui-status-page')[1] as HTMLElement;
    expect(el.getAttribute('aria-busy')).toBe('true');
    expect(el.querySelector('.title')?.getAttribute('aria-level')).toBe('3');
  });
});
