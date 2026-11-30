// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiPaginator, pageItems } from './paginator';
import { CpuiPaginatorHarness } from './testing/paginator-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiPaginator],
  template: `<cpui-paginator [length]="length()" [(page)]="page" [(pageSize)]="size" [compact]="compact()" />`,
})
class Host {
  readonly length = signal(312);
  readonly page = signal(2);
  readonly size = signal(25);
  readonly compact = signal(false);
}

describe('pageItems', () => {
  it('shows the ends, the current page and its neighbours, with gaps', () => {
    expect(pageItems(2, 13)).toEqual([1, 2, 3, '…', 13]);
    expect(pageItems(7, 13)).toEqual([1, '…', 6, 7, 8, '…', 13]);
    expect(pageItems(13, 13)).toEqual([1, '…', 12, 13]);
    expect(pageItems(1, 1)).toEqual([1]);
  });

  it('never hides a single page behind a gap', () => {
    expect(pageItems(4, 13)).toEqual([1, 2, 3, 4, 5, '…', 13]);
    expect(pageItems(10, 13)).toEqual([1, '…', 9, 10, 11, 12, 13]);
  });
});

describe('CpuiPaginator', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return { fixture, host: fixture.componentInstance, paginator: () => loader.getHarness(CpuiPaginatorHarness) };
  }

  it('shows the range, the page buttons and a nav landmark', async () => {
    const { fixture, paginator } = setup();
    const p = await paginator();
    expect(await p.getRangeLabel()).toBe('26–50 of 312');
    expect(await p.getPageItems()).toEqual(['1', '2', '3', '…', '13']);
    expect(await p.getPage()).toBe(2);
    const nav = (fixture.nativeElement as HTMLElement).querySelector('nav')!;
    expect(nav.getAttribute('aria-label')).toBe('Pages');
    expect(nav.querySelector('[aria-current="page"]')?.getAttribute('aria-label')).toBe('Page 2');
  });

  it('moves between pages, announces them and disables the arrows at the ends', async () => {
    const { host, paginator } = setup();
    const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
    const p = await paginator();
    await p.goToPreviousPage();
    expect(host.page()).toBe(1);
    expect(await p.isPreviousDisabled()).toBe(true);
    expect(announce).toHaveBeenCalledWith('Page 1 of 13', 'polite');
    await p.goToPage(13);
    expect(host.page()).toBe(13);
    expect(await p.isNextDisabled()).toBe(true);
    expect(await p.getRangeLabel()).toBe('301–312 of 312');
  });

  it('keeps the first row in view when the page size changes', async () => {
    const { host, paginator } = setup();
    host.page.set(5); // rows 101–125
    const dropdown = (await (await paginator()).getPageSizeDropdown())!;
    await dropdown.open();
    await (await dropdown.getOptions({ text: '50' }))[0]!.click();
    expect(host.size()).toBe(50);
    expect(host.page()).toBe(3); // rows 101–150
  });

  it('has a compact layout with "Page n of m"', async () => {
    const { fixture, host, paginator } = setup();
    host.compact.set(true);
    fixture.detectChanges();
    const p = await paginator();
    expect(await p.getRangeLabel()).toBeNull();
    expect(await p.getPageItems()).toEqual([]);
    expect(await p.getPage()).toBe(2);
    expect((fixture.nativeElement as HTMLElement).querySelector('.cpui-paginator-status')?.textContent).toBe('Page 2 of 13');
  });

  it('has one page for an empty list', async () => {
    const { fixture, host, paginator } = setup();
    host.length.set(0);
    host.page.set(1);
    fixture.detectChanges();
    const p = await paginator();
    expect(await p.getRangeLabel()).toBe('0–0 of 0');
    expect(await p.isNextDisabled()).toBe(true);
  });
});
