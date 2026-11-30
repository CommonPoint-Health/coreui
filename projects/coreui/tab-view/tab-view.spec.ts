// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { Dir } from '@angular/cdk/bidi';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiMenuItem, CpuiPopoverMenu } from 'commonpoint-health-coreui/menu';
import { CdkDropList } from '@angular/cdk/drag-drop';
import { CpuiTabBar, CpuiTabPage, CpuiTabView, type TabPageReorder, type TabPageTransfer } from './tab-view';
import { CpuiTabBarHarness, CpuiTabViewHarness } from './testing/tab-view-harness';

interface Chart {
  id: string;
  title: string;
  pinned?: boolean;
  loading?: boolean;
  attention?: boolean;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiTabView, CpuiTabPage, CpuiTabBar, Dir],
  template: `
    <div [dir]="dir()">
      <cpui-tab-bar [view]="view" aria-label="Charts" [autohide]="autohide()" />
      <cpui-tab-view #view [(selected)]="selected" (closePage)="close($event.name())">
        @for (chart of charts(); track chart.id) {
          <cpui-tab-page [name]="chart.id" [title]="chart.title" [pinned]="!!chart.pinned" [loading]="!!chart.loading"
                        [needsAttention]="!!chart.attention" iconName="person-symbolic">
            <p class="content">{{ chart.title }} chart</p>
          </cpui-tab-page>
        }
      </cpui-tab-view>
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

describe('CpuiTabView / CpuiTabBar', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return {
      fixture,
      host: fixture.componentInstance,
      el: fixture.nativeElement as HTMLElement,
      bar: () => loader.getHarness(CpuiTabBarHarness.with({ label: 'Charts' })),
      view: () => loader.getHarness(CpuiTabViewHarness),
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
    expect(titles.every((t) => t.matches('cpui-fading-label'))).toBe(true);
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
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiTabView, CpuiTabPage, CpuiTabBar, CpuiPopoverMenu, CpuiMenuItem],
  template: `
    <cpui-tab-bar [view]="view" aria-label="Charts" />
    <cpui-tab-view #view [(selected)]="selected" [menu]="withMenu() ? menu : null"
                  (closePage)="close($event.name())" (pageReordered)="reorder($event)"
                  (setupMenu)="setups.push($event?.name() ?? null)">
      @for (chart of charts(); track chart.id) {
        <cpui-tab-page [name]="chart.id" [title]="chart.title" [pinned]="!!chart.pinned">{{ chart.title }}</cpui-tab-page>
      }
    </cpui-tab-view>
    <cpui-popover-menu #menu aria-label="Tab">
      <button cpui-menu-item class="close-others" (activated)="view.closeOtherPages(view.menuPage()!)">Close Other Tabs</button>
      <button cpui-menu-item class="move-right" (activated)="view.reorderForward(view.menuPage()!)">Move Right</button>
    </cpui-popover-menu>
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

describe('CpuiTabView page management', () => {
  function setup() {
    const fixture = TestBed.createComponent(ManageHost);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const view = fixture.debugElement.query((d) => d.componentInstance instanceof CpuiTabView)
      .componentInstance as CpuiTabView;
    const page = (name: string) => view.pages().find((p) => p.name() === name)!;
    const ids = () => fixture.componentInstance.charts().map((c) => c.id);
    return { fixture, host: fixture.componentInstance, view, page, ids, bar: () => loader.getHarness(CpuiTabBarHarness) };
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
    const menuEl = document.querySelector('.cpui-popover-menu')!;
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

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiTabView, CpuiTabPage, CpuiTabBar],
  template: `
    @for (side of sides; track side) {
      <cpui-tab-bar [view]="view" [aria-label]="side" [extraDropTypes]="['text/plain']" (extraDrop)="extra.push($event.page.name())" />
      <cpui-tab-view #view [attr.data-side]="side" (pageReordered)="reorder(side, $event)" (pageTransferred)="transfer($event)">
        @for (chart of lists()[side]; track chart.id) {
          <cpui-tab-page [name]="chart.id" [title]="chart.title" [pinned]="!!chart.pinned" />
        }
      </cpui-tab-view>
    }
  `,
})
class DragHost {
  readonly sides = ['left', 'right'] as const;
  readonly lists = signal<Record<'left' | 'right', Chart[]>>({
    left: [
      { id: 'p', title: 'Pinned', pinned: true },
      { id: 'a', title: 'Ada' },
      { id: 'b', title: 'Ben' },
    ],
    right: [{ id: 'c', title: 'Cy' }],
  });
  readonly transfers: TabPageTransfer[] = [];
  readonly extra: string[] = [];
  reorder(side: 'left' | 'right', event: TabPageReorder): void {
    this.lists.update((lists) => ({
      ...lists,
      [side]: [...lists[side]].sort((x, y) => event.order.indexOf(x.id) - event.order.indexOf(y.id)),
    }));
  }
  transfer(event: TabPageTransfer): void {
    this.transfers.push(event);
    const from = event.from.__element.dataset['side'] as 'left' | 'right';
    const to = event.to.__element.dataset['side'] as 'left' | 'right';
    this.lists.update((lists) => {
      const item = lists[from].find((c) => c.id === event.page.name())!;
      const target = [...lists[to]];
      target.splice(event.position, 0, item);
      return { ...lists, [from]: lists[from].filter((c) => c !== item), [to]: target };
    });
  }
}

describe('CpuiTabBar drag and drop (decision 0040)', () => {
  function setup() {
    const fixture = TestBed.createComponent(DragHost);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const views = fixture.debugElement
      .queryAll((d) => d.componentInstance instanceof CpuiTabView)
      .map((d) => d.componentInstance as CpuiTabView);
    const lists = fixture.debugElement
      .queryAll((d) => d.providerTokens.includes(CdkDropList))
      .map((d) => d.injector.get(CdkDropList));
    const ids = (side: 'left' | 'right') => fixture.componentInstance.lists()[side].map((c) => c.id);
    const bar = (label: string) => loader.getHarness(CpuiTabBarHarness.with({ label }));
    return { fixture, host: fixture.componentInstance, views, lists, ids, bar };
  }

  it('moves the focused tab with Shift+arrows, Page Up / Down, Home / End, and keeps focus on it', async () => {
    const { fixture, ids, bar } = setup();
    const [ada] = await (await bar('left')).getTabs({ title: 'Ada' });
    await ada!.focus();
    await ada!.pressReorder('right');
    fixture.detectChanges();
    expect(ids('left')).toEqual(['p', 'b', 'a']);
    await new Promise((r) => setTimeout(r));
    expect(document.activeElement?.textContent).toContain('Ada');
    const [ada2] = await (await bar('left')).getTabs({ title: 'Ada' });
    await ada2!.pressReorder('home');
    fixture.detectChanges();
    expect(ids('left')).toEqual(['p', 'a', 'b']); // first after the pinned tab
    await ada2!.pressReorder('page-down');
    fixture.detectChanges();
    expect(ids('left')).toEqual(['p', 'b', 'a']);
  });

  it('moves the selected page with Ctrl+Shift+Page Up / Down / Home / End anywhere in the view', () => {
    const { fixture, views, ids } = setup();
    views[0]!.selected.set('b');
    fixture.detectChanges();
    const key = (k: string) =>
      views[0]!.__element.dispatchEvent(new KeyboardEvent('keydown', { key: k, ctrlKey: true, shiftKey: true, bubbles: true }));
    key('PageUp');
    fixture.detectChanges();
    expect(ids('left')).toEqual(['p', 'b', 'a']);
    key('End');
    fixture.detectChanges();
    expect(ids('left')).toEqual(['p', 'a', 'b']);
  });

  it('connects every tab bar, reorders on a drop in the same bar and transfers to another', () => {
    const { fixture, host, views, lists, ids } = setup();
    expect(lists.length).toBe(2);
    expect(lists[0]!.connectedTo).toEqual([lists[1]]);
    const page = (view: CpuiTabView, name: string) => view.pages().find((p) => p.name() === name)!;
    const drop = (from: number, to: number, name: string, previousIndex: number, currentIndex: number) =>
      lists[to]!.dropped.emit({
        item: { data: page(views[from]!, name) },
        container: lists[to],
        previousContainer: lists[from],
        previousIndex,
        currentIndex,
        isPointerOverContainer: true,
        distance: { x: 0, y: 0 },
        dropPoint: { x: 0, y: 0 },
        event: new MouseEvent('mouseup'),
      } as never);
    drop(0, 0, 'b', 2, 1);
    fixture.detectChanges();
    expect(ids('left')).toEqual(['p', 'b', 'a']);
    drop(0, 1, 'a', 2, 0);
    fixture.detectChanges();
    expect(host.transfers.length).toBe(1);
    expect(host.transfers[0]!.to).toBe(views[1]);
    expect(ids('left')).toEqual(['p', 'b']);
    expect(ids('right')).toEqual(['a', 'c']);
    expect(views[1]!.selectedPage()?.name()).toBe('a');
  });

  it('keeps pinned pages and a view’s last page from leaving it', () => {
    const { views } = setup();
    const page = (view: CpuiTabView, name: string) => view.pages().find((p) => p.name() === name)!;
    expect(views[1]!.transferPage(page(views[0]!, 'p'), views[0]!, 0)).toBe(false);
    expect(views[0]!.transferPage(page(views[1]!, 'c'), views[1]!, 0)).toBe(false);
    expect(views[0]!.transferPage(page(views[0]!, 'a'), views[0]!, 0)).toBe(false);
  });

  it('takes content drops on tabs (extra-drag-drop)', () => {
    const { fixture, host } = setup();
    const tab = (fixture.nativeElement as HTMLElement).querySelectorAll('.tab')[1]!;
    for (const type of ['dragenter', 'drop']) {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'dataTransfer', {
        value: { types: ['text/plain'], dropEffect: 'none', getData: () => 'x', files: [] },
      });
      tab.dispatchEvent(event);
    }
    expect(host.extra).toEqual(['a']);
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiTabView, CpuiTabPage, CpuiTabBar],
  template: `
    <cpui-tab-bar [view]="view" aria-label="Media" />
    <cpui-tab-view #view [(selected)]="selected" (indicatorActivated)="activated.push($event.name())">
      <cpui-tab-page name="pin" title="Pinned" pinned iconName="person-symbolic"
                    indicatorIcon="bell-no-symbolic" indicatorTooltip="Alerts muted" indicatorActivatable />
      <cpui-tab-page name="a" title="Ada" iconName="person-symbolic"
                    indicatorIcon="bell-symbolic" indicatorTooltip="Alerts on" [indicatorActivatable]="activatable()" />
      <cpui-tab-page name="b" title="Ben" />
    </cpui-tab-view>
  `,
})
class IndicatorHost {
  readonly selected = signal<string | null>('b');
  readonly activatable = signal(true);
  readonly activated: string[] = [];
}

describe('CpuiTabPage indicator', () => {
  function setup() {
    const fixture = TestBed.createComponent(IndicatorHost);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return { fixture, host: fixture.componentInstance, el: fixture.nativeElement as HTMLElement, bar: () => loader.getHarness(CpuiTabBarHarness) };
  }

  it('shows the indicator at the start, describes the tab with its tooltip and emits indicatorActivated', async () => {
    const { fixture, host, el, bar } = setup();
    const [pinned, ada, ben] = await (await bar()).getTabs();
    expect(await ada!.getIndicatorTooltip()).toBe("Alerts on");
    expect(await ben!.getIndicatorTooltip()).toBeNull();
    const adaTab = el.querySelectorAll<HTMLElement>('.tab')[1]!;
    const described = adaTab.getAttribute('aria-describedby')!.split(' ');
    expect(el.querySelector(`#${described[0]}`)?.textContent).toBe("Alerts on");
    expect(described).toHaveLength(2);
    expect(await ada!.isIndicatorActivatable()).toBe(true);
    await ada!.clickIndicator();
    expect(host.activated).toEqual(['a']);
    // The click does not select the tab.
    expect(host.selected()).toBe('b');
    // Not activatable: the click selects the tab instead.
    host.activatable.set(false);
    fixture.detectChanges();
    expect(await ada!.isIndicatorActivatable()).toBe(false);
    await ada!.clickIndicator();
    expect(host.activated).toEqual(['a']);
    expect(host.selected()).toBe('a');
    // A pinned tab shows the indicator instead of its icon; activatable only while selected.
    const pinnedTab = el.querySelectorAll<HTMLElement>('.tab')[0]!;
    expect(pinnedTab.querySelector('.tab-icon')).toBeNull();
    expect(await pinned!.isIndicatorActivatable()).toBe(false);
    await pinned!.click();
    expect(await pinned!.isIndicatorActivatable()).toBe(true);
    await pinned!.clickIndicator();
    expect(host.activated).toEqual(['a', 'pin']);
  });
});
