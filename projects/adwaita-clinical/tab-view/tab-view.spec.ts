// SPDX-License-Identifier: LGPL-3.0-or-later
import { Component, signal } from '@angular/core';
import { Dir } from '@angular/cdk/bidi';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwMenuItem, AdwPopoverMenu } from 'adwaita-clinical/menu';
import { AdwTabBar, AdwTabPage, AdwTabView, type TabPageReorder } from './tab-view';
import { AdwTabBarHarness, AdwTabViewHarness } from './testing/tab-view-harness';

interface Chart {
  id: string;
  title: string;
  pinned?: boolean;
  loading?: boolean;
  attention?: boolean;
}

@Component({
  imports: [AdwTabView, AdwTabPage, AdwTabBar, Dir],
  template: `
    <div [dir]="dir()">
      <adw-tab-bar [view]="view" label="Charts" [autohide]="autohide()" />
      <adw-tab-view #view [(selected)]="selected" (closePage)="close($event.name())">
        @for (chart of charts(); track chart.id) {
          <adw-tab-page [name]="chart.id" [title]="chart.title" [pinned]="!!chart.pinned" [loading]="!!chart.loading"
                        [needsAttention]="!!chart.attention" iconName="person-symbolic">
            <p class="content">{{ chart.title }} chart</p>
          </adw-tab-page>
        }
      </adw-tab-view>
    </div>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly autohide = signal(false);
  readonly selected = signal<string | null>('b');
  readonly charts = signal<Chart[]>([
    { id: 'a', title: 'Ada' },
    { id: 'b', title: 'Ben', attention: true },
    { id: 'c', title: 'Cy', loading: true },
    { id: 'p', title: 'Pinned', pinned: true },
  ]);
  close(id: string): void {
    this.charts.update((charts) => charts.filter((c) => c.id !== id));
  }
}

describe('AdwTabView / AdwTabBar', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return {
      fixture,
      host: fixture.componentInstance,
      el: fixture.nativeElement as HTMLElement,
      bar: () => loader.getHarness(AdwTabBarHarness.with({ label: 'Charts' })),
      view: () => loader.getHarness(AdwTabViewHarness),
    };
  }

  it('shows pinned tabs first, as tabs controlling tab panels', async () => {
    const { el, bar } = setup();
    const tabs = await (await bar()).getTabs();
    expect(await Promise.all(tabs.map((t) => t.getTitle()))).toEqual(['Pinned', 'Ada', 'Ben', 'Cy']);
    expect(await tabs[0]!.isPinned()).toBe(true);
    expect(await tabs[3]!.isLoading()).toBe(true);
    expect(await tabs[2]!.needsAttention()).toBe(true);
    expect(el.querySelector('.tabbox')!.getAttribute('role')).toBe('tablist');
    const selected = el.querySelector('.tab[aria-selected="true"]')!;
    expect(el.querySelector(`#${selected.getAttribute('aria-controls')}`)!.getAttribute('role')).toBe('tabpanel');
    // Pinned tabs have no close button and no "removable" hint.
    expect(tabs.length).toBe(4);
    expect(el.querySelectorAll('.tab-close-button').length).toBe(3);
    expect(el.querySelector('.tab.pinned')!.hasAttribute('aria-describedby')).toBe(false);
  });

  it('shows titles in fading labels (adw-tab.ui) with the full title as text', async () => {
    const { el } = setup();
    const titles = [...el.querySelectorAll('.tab .tab-title')];
    expect(titles.every((t) => t.matches('adw-fading-label'))).toBe(true);
    expect(titles.map((t) => t.textContent?.trim())).toEqual(['Ada', 'Ben', 'Cy']);
  });

  it('selects on click and shows the page', async () => {
    const { host, bar, view } = setup();
    expect(await (await view()).getSelectedPageTitle()).toBe('Ben');
    await (await bar()).select('Ada');
    expect(host.selected()).toBe('a');
    expect(await (await view()).getSelectedPageTitle()).toBe('Ada');
  });

  it('moves focus with the arrows (manual activation) and selects with Enter', async () => {
    const { fixture, host, bar } = setup();
    const b = await bar();
    const ben = (await b.getTabs({ title: 'Ben' }))[0]!;
    expect(await ben.isTabStop()).toBe(true);
    await ben.focus();
    await ben.press('right');
    const cy = (await b.getTabs({ title: 'Cy' }))[0]!;
    expect(await cy.isFocused()).toBe(true);
    expect(host.selected()).toBe('b');
    await cy.press('enter');
    expect(host.selected()).toBe('c');
    await cy.press('home');
    expect(await (await b.getTabs({ title: 'Pinned' }))[0]!.isFocused()).toBe(true);
    host.dir.set('rtl');
    fixture.detectChanges();
    await (await b.getTabs({ title: 'Pinned' }))[0]!.press('left');
    expect(await (await b.getTabs({ title: 'Ada' }))[0]!.isFocused()).toBe(true);
  });

  it('closes with the close button, Delete or a middle click; the neighbour gets selected', async () => {
    const { fixture, host, el, bar } = setup();
    const b = await bar();
    await (await b.getTabs({ title: 'Ben' }))[0]!.close();
    expect(host.charts().map((c) => c.id)).toEqual(['a', 'c', 'p']);
    fixture.detectChanges();
    expect(host.selected()).toBe('c'); // the next tab took Ben's place
    await (await b.getTabs({ title: 'Cy' }))[0]!.press('delete');
    fixture.detectChanges();
    expect(host.charts().map((c) => c.id)).toEqual(['a', 'p']);
    expect(host.selected()).toBe('a'); // no next: the previous one
    // Pinned tabs cannot be closed.
    await (await b.getTabs({ title: 'Pinned' }))[0]!.press('delete');
    expect(host.charts().length).toBe(2);
    el.querySelector('.tab:not(.pinned)')!.dispatchEvent(new MouseEvent('auxclick', { button: 1, bubbles: true }));
    expect(host.charts().map((c) => c.id)).toEqual(['p']);
  });

  it('switches with the view shortcuts', async () => {
    const { fixture, host, el } = setup();
    const press = (init: KeyboardEventInit) => {
      el.querySelector('.content')!.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, ...init }));
      fixture.detectChanges();
    };
    press({ key: 'PageDown', ctrlKey: true });
    expect(host.selected()).toBe('c');
    press({ key: 'PageDown', ctrlKey: true }); // no wrap
    expect(host.selected()).toBe('c');
    press({ key: 'Home', ctrlKey: true });
    expect(host.selected()).toBe('p');
    press({ key: '1', code: 'Digit2', altKey: true });
    expect(host.selected()).toBe('a');
    press({ key: '0', code: 'Digit0', altKey: true });
    expect(host.selected()).toBe('c');
  });

  it('hides the bar with autohide and a single tab', async () => {
    const { fixture, host, bar } = setup();
    host.autohide.set(true);
    host.charts.set([{ id: 'a', title: 'Ada' }]);
    fixture.detectChanges();
    expect(await (await bar()).isRevealed()).toBe(false);
    host.charts.set([{ id: 'a', title: 'Ada', pinned: true }]);
    fixture.detectChanges();
    expect(await (await bar()).isRevealed()).toBe(true);
  });
});

@Component({
  imports: [AdwTabView, AdwTabPage, AdwTabBar, AdwPopoverMenu, AdwMenuItem],
  template: `
    <adw-tab-bar [view]="view" label="Charts" />
    <adw-tab-view #view [(selected)]="selected" [menuModel]="withMenu() ? menu : null"
                  (closePage)="close($event.name())" (pageReordered)="reorder($event)"
                  (setupMenu)="setups.push($event?.name() ?? null)">
      @for (chart of charts(); track chart.id) {
        <adw-tab-page [name]="chart.id" [title]="chart.title" [pinned]="!!chart.pinned">{{ chart.title }}</adw-tab-page>
      }
    </adw-tab-view>
    <adw-popover-menu #menu aria-label="Tab">
      <button adw-menu-item class="close-others" (activated)="view.closeOtherPages(view.menuPage()!)">Close Other Tabs</button>
      <button adw-menu-item class="move-right" (activated)="view.reorderForward(view.menuPage()!)">Move Right</button>
    </adw-popover-menu>
  `,
})
class ManageHost {
  readonly selected = signal<string | null>('b');
  readonly withMenu = signal(true);
  readonly setups: (string | null)[] = [];
  readonly reorders: TabPageReorder[] = [];
  readonly charts = signal<Chart[]>([
    { id: 'p', title: 'Pinned', pinned: true },
    { id: 'q', title: 'Pinned 2', pinned: true },
    { id: 'a', title: 'Ada' },
    { id: 'b', title: 'Ben' },
    { id: 'c', title: 'Cy' },
    { id: 'd', title: 'Dee' },
  ]);
  close(id: string): void {
    this.charts.update((charts) => charts.filter((c) => c.id !== id));
  }
  reorder(event: TabPageReorder): void {
    this.reorders.push(event);
    this.charts.update((charts) => [...charts].sort((x, y) => event.order.indexOf(x.id) - event.order.indexOf(y.id)));
  }
}

describe('AdwTabView page management', () => {
  function setup() {
    const fixture = TestBed.createComponent(ManageHost);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const view = fixture.debugElement.query((d) => d.componentInstance instanceof AdwTabView)
      .componentInstance as AdwTabView;
    const page = (name: string) => view.pages().find((p) => p.name() === name)!;
    const ids = () => fixture.componentInstance.charts().map((c) => c.id);
    return { fixture, host: fixture.componentInstance, view, page, ids, bar: () => loader.getHarness(AdwTabBarHarness) };
  }

  it('closes other pages, pages before and pages after, never pinned ones', () => {
    const { fixture, view, page, ids } = setup();
    view.closePagesBefore(page('b'));
    fixture.detectChanges();
    expect(ids()).toEqual(['p', 'q', 'b', 'c', 'd']);
    view.closePagesAfter(page('c'));
    fixture.detectChanges();
    expect(ids()).toEqual(['p', 'q', 'b', 'c']);
    view.closeOtherPages(page('c'));
    fixture.detectChanges();
    expect(ids()).toEqual(['p', 'q', 'c']);
  });

  it('reorders within the pinned / unpinned groups and emits pageReordered', async () => {
    const { fixture, host, view, page, ids, bar } = setup();
    expect(view.reorderForward(page('a'))).toBe(true);
    fixture.detectChanges();
    expect(ids()).toEqual(['p', 'q', 'b', 'a', 'c', 'd']);
    expect(host.reorders[0]).toEqual(
      expect.objectContaining({ previousPosition: 2, position: 3, order: ['p', 'q', 'b', 'a', 'c', 'd'] }),
    );
    expect(await (await bar()).getTabTitles()).toEqual(['Pinned', 'Pinned 2', 'Ben', 'Ada', 'Cy', 'Dee']);
    expect(view.reorderLast(page('a'))).toBe(true);
    fixture.detectChanges();
    expect(ids()).toEqual(['p', 'q', 'b', 'c', 'd', 'a']);
    expect(view.reorderFirst(page('d'))).toBe(true); // first after the pinned pages
    fixture.detectChanges();
    expect(ids()).toEqual(['p', 'q', 'd', 'b', 'c', 'a']);
    expect(view.reorderBackward(page('d'))).toBe(false); // would pass a pinned page
    expect(view.reorderForward(page('q'))).toBe(false); // pinned stays among pinned
    expect(view.reorderPage(page('a'), 1)).toBe(false);
    expect(view.reorderPage(page('a'), 9)).toBe(false);
    expect(view.reorderLast(page('a'))).toBe(false); // already last
    expect(view.reorderBackward(page('q'))).toBe(true);
    fixture.detectChanges();
    expect(ids()).toEqual(['q', 'p', 'd', 'b', 'c', 'a']);
    expect(host.reorders.length).toBe(4);
  });

  it('opens the context menu for a tab with a right click or Shift+F10 (setup-menu)', async () => {
    const { fixture, host, view, ids, bar } = setup();
    const b = await bar();
    const [cy] = await b.getTabs({ title: 'Cy' });
    await cy!.openContextMenu('mouse');
    expect(view.menuPage()?.name()).toBe('c');
    expect(host.setups).toEqual(['c']);
    const menuEl = document.querySelector('.adw-popover-menu')!;
    menuEl.querySelector<HTMLButtonElement>('.close-others')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(ids()).toEqual(['p', 'q', 'c']);
    expect(view.menuPage()).toBeNull();
    expect(host.setups).toEqual(['c', null]);
    const [cy2] = await b.getTabs({ title: 'Cy' });
    await cy2!.focus();
    await cy2!.openContextMenu('keyboard');
    expect(view.menuPage()?.name()).toBe('c');
  });

  it('leaves the browser context menu alone without a menu model', async () => {
    const { fixture, host, bar } = setup();
    host.withMenu.set(false);
    fixture.detectChanges();
    const tab = (fixture.nativeElement as HTMLElement).querySelector('.tab')!;
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 });
    tab.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(host.setups).toEqual([]);
    expect(await (await bar()).getTabTitles()).toEqual(['Pinned', 'Pinned 2', 'Ada', 'Ben', 'Cy', 'Dee']);
  });
});
