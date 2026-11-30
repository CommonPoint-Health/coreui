// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiTabButton, CpuiTabOverview, snapshotTabPage, tabPageMatches } from './tab-overview';
import { CpuiTabPage, CpuiTabView } from './tab-view';
import { CpuiTabButtonHarness, CpuiTabOverviewHarness } from './testing/tab-overview-harness';

interface Chart {
  id: string;
  title: string;
  keyword?: string;
  pinned?: boolean;
  attention?: boolean;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiTabView, CpuiTabPage, CpuiTabOverview, CpuiTabButton],
  template: `
    <cpui-tab-overview #overview [view]="view" [(open)]="open" enableNewTab (createTab)="add()">
      <div>
        <button cpui-tab-button id="tabs" [view]="view" [overview]="overview"></button>
        <cpui-tab-view #view [(selected)]="selected" (closePage)="close($event.name())" style="display: block; inline-size: 400px; block-size: 300px">
          @for (chart of charts(); track chart.id) {
            <cpui-tab-page [name]="chart.id" [title]="chart.title" [keyword]="chart.keyword ?? ''" [pinned]="!!chart.pinned"
                          [needsAttention]="!!chart.attention">
              <p class="content" id="c-{{ chart.id }}">{{ chart.title }} chart</p>
            </cpui-tab-page>
          }
        </cpui-tab-view>
      </div>
    </cpui-tab-overview>
  `,
})
class Host {
  readonly open = signal(false);
  readonly selected = signal<string | null>('b');
  readonly charts = signal<Chart[]>([
    { id: 'a', title: 'Ada Lovelace', keyword: 'MRN 0042' },
    { id: 'b', title: 'Ben Okafor' },
    { id: 'c', title: 'Cy Tanaka', attention: true },
    { id: 'p', title: 'Ward list', pinned: true },
  ]);
  created = 0;
  add(): void {
    this.created++;
    this.charts.update((c) => [...c, { id: `n${this.created}`, title: 'New chart' }]);
  }
  close(id: string): void {
    this.charts.update((charts) => charts.filter((c) => c.id !== id));
  }
}

describe('CpuiTabOverview / CpuiTabButton', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return {
      fixture,
      host: fixture.componentInstance,
      el: fixture.nativeElement as HTMLElement,
      overview: () => loader.getHarness(CpuiTabOverviewHarness),
      button: () => loader.getHarness(CpuiTabButtonHarness),
    };
  }

  it('counts the pages on the tab button, with a dot when another page needs attention', async () => {
    const { button, host } = setup();
    const b = await button();
    expect(await b.getCount()).toBe(4);
    expect(await b.needsAttention()).toBe(true);
    expect(await b.getAccessibleName()).toContain('4');
    host.selected.set('c');
    expect(await b.needsAttention()).toBe(false);
    host.charts.update((c) => [...c, ...Array.from({ length: 100 }, (_, i) => ({ id: `x${i}`, title: `X${i}` }))]);
    expect(await b.getCount()).toBeNull();
  });

  it('opens from the tab button with pinned thumbnails first and focus on the selected page', async () => {
    const { button, overview, el } = setup();
    await (await button()).click();
    const o = await overview();
    expect(await o.isOpen()).toBe(true);
    expect(el.querySelector('.child')!.hasAttribute('inert')).toBe(true);
    const thumbs = await o.getThumbnails();
    expect(await Promise.all(thumbs.map((t) => t.getTitle()))).toEqual(['Ward list', 'Ada Lovelace', 'Ben Okafor', 'Cy Tanaka']);
    expect(await thumbs[0]!.isPinned()).toBe(true);
    expect(await thumbs[2]!.isSelected()).toBe(true);
    expect(await thumbs[2]!.isTabStop()).toBe(true);
    expect(await thumbs[3]!.needsAttention()).toBe(true);
    await expect(thumbs[0]!.close()).rejects.toThrow();
  });

  it('shows a page from its thumbnail, closes the overview and returns focus', async () => {
    const { button, overview, host, el } = setup();
    const tabs = el.querySelector<HTMLElement>('#tabs')!;
    tabs.focus();
    await (await button()).click();
    const o = await overview();
    await (await o.getThumbnails({ title: 'Ada Lovelace' }))[0]!.activate();
    expect(host.selected()).toBe('a');
    expect(host.open()).toBe(false);
    expect(await o.isOpen()).toBe(false);
    await new Promise((r) => setTimeout(r));
    expect(document.activeElement).toBe(tabs);
  });

  it('copies pages into thumbnails without ids, inert and hidden', async () => {
    const { host, el, fixture } = setup();
    host.open.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    await vi.waitFor(() => expect(el.querySelectorAll('.overview .cpui-tab-snapshot').length).toBe(4));
    // Hidden pages are hidden again once copied.
    expect(el.querySelectorAll('cpui-tab-view > .cpui-tab-page[hidden]').length).toBe(3);
    expect(el.querySelector('.ac-measuring, [data-cpui-measuring]')).toBeNull();
    const shot = el.querySelector('.overview .cpui-tab-snapshot')!;
    expect(shot.getAttribute('aria-hidden')).toBe('true');
    expect(shot.hasAttribute('inert')).toBe(true);
    expect(shot.querySelector('[id]')).toBeNull();
    expect(el.querySelectorAll('#c-a').length).toBe(1);

    const page = document.createElement('div');
    page.id = 'x';
    page.hidden = true;
    page.innerHTML = '<input id="y" name="z">';
    const copy = snapshotTabPage(page);
    expect(copy.hidden).toBe(false);
    expect(copy.querySelector('input')!.hasAttribute('name')).toBe(false);
  });

  it('moves with the arrows and Home / End, closes with Delete and selects with Enter', async () => {
    const { host, overview, fixture } = setup();
    host.open.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    const o = await overview();
    let thumbs = await o.getThumbnails();
    await thumbs[2]!.focus();
    await thumbs[2]!.pressKey(TestKey.RIGHT_ARROW);
    expect(await thumbs[3]!.isFocused()).toBe(true);
    await thumbs[3]!.pressKey(TestKey.HOME);
    expect(await thumbs[0]!.isFocused()).toBe(true);
    await thumbs[0]!.pressKey(TestKey.DELETE);
    expect(host.charts().length).toBe(4);
    await thumbs[0]!.pressKey(TestKey.END);
    await thumbs[3]!.pressKey(TestKey.DELETE);
    expect(host.charts().map((c) => c.id)).toEqual(['a', 'b', 'p']);
    thumbs = await o.getThumbnails();
    expect(thumbs.length).toBe(3);
    expect(await thumbs[2]!.isTabStop()).toBe(true);
    await thumbs[1]!.focus();
    await thumbs[1]!.pressKey(TestKey.ENTER);
    expect(host.selected()).toBe('a');
    expect(await o.isOpen()).toBe(false);
  });

  it('searches titles and keywords; Escape closes the search, then the overview', async () => {
    const { host, overview, fixture } = setup();
    host.open.set(true);
    fixture.detectChanges();
    const o = await overview();
    await o.search('0042');
    expect(await Promise.all((await o.getThumbnails()).map((t) => t.getTitle()))).toEqual(['Ada Lovelace']);
    await o.search('nobody');
    expect(await o.getEmptyTitle()).toBe('No Tabs Found');
    await o.pressKey(TestKey.ESCAPE);
    expect(await o.isSearching()).toBe(false);
    expect((await o.getThumbnails()).length).toBe(4);
    await o.pressKey('f', { control: true });
    expect(await o.isSearching()).toBe(true);
    await o.pressKey(TestKey.ESCAPE);
    await o.pressKey(TestKey.ESCAPE);
    expect(host.open()).toBe(false);

    expect(tabPageMatches({ title: () => 'Ada', tooltip: () => '', keyword: () => '' } as never, ' ada ')).toBe(true);
  });

  it('adds a page with the new tab button and shows "No Open Tabs" without pages', async () => {
    const { host, overview, fixture } = setup();
    host.open.set(true);
    fixture.detectChanges();
    const o = await overview();
    expect(await o.hasNewTabButton()).toBe(true);
    await o.clickNewTab();
    expect(host.created).toBe(1);
    expect(host.open()).toBe(false);
    host.charts.set([]);
    host.open.set(true);
    expect(await o.getEmptyTitle()).toBe('No Open Tabs');
  });
});
