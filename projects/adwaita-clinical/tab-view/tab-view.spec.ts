// SPDX-License-Identifier: LGPL-3.0-or-later
import { Component, signal } from '@angular/core';
import { Dir } from '@angular/cdk/bidi';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwTabBar, AdwTabPage, AdwTabView } from './tab-view';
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
