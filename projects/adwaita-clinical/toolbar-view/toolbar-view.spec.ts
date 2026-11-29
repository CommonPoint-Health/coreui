// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { AdwActionBar, AdwActionBarEnd, AdwActionBarStart } from './action-bar';
import { AdwSearchBar } from './search-bar';
import {
  AdwActionBarHarness,
  AdwSearchBarHarness,
  AdwToolbarHarness,
  AdwToolbarViewHarness,
} from './testing/toolbar-view-harness';
import { AdwToolbar } from './toolbar';
import { AdwBottomBar, AdwToolbarView, AdwTopBar, type ToolbarStyle } from './toolbar-view';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdwToolbarView, AdwTopBar, AdwBottomBar, AdwToolbar, AdwActionBar, AdwActionBarStart, AdwActionBarEnd, AdwSearchBar, FormsModule],
  template: `
    <button id="outside">Outside</button>
    <div id="page" #pageEl tabindex="-1">
      <adw-toolbar-view [topBarStyle]="top()" [bottomBarStyle]="bottom()" [revealTopBars]="revealTop()"
                        [extendContentToTopEdge]="extend()">
        <div adwTopBar class="bar-1">Header</div>
        <adw-search-bar adwTopBar showCloseButton [(searchModeEnabled)]="searching" [keyCaptureWidget]="pageEl">
          <input type="search" aria-label="Search" [(ngModel)]="query" />
        </adw-search-bar>
        <p class="body">Content</p>
        <adw-action-bar adwBottomBar [revealed]="actions()">
          <button adwActionBarStart>All</button>
          <span>2 selected</span>
          <button adwActionBarEnd>Delete</button>
        </adw-action-bar>
      </adw-toolbar-view>
    </div>
    <adw-toolbar osd aria-label="Image"><button>Zoom</button></adw-toolbar>
  `,
})
class Host {
  readonly top = signal<ToolbarStyle>('flat');
  readonly bottom = signal<ToolbarStyle>('flat');
  readonly revealTop = signal(true);
  readonly extend = signal(false);
  readonly actions = signal(true);
  readonly searching = signal(false);
  query = '';
}

describe('AdwToolbarView and its bars', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    fixture.autoDetectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('stacks top and bottom bars around the content (role group)', async () => {
    const { loader, fixture } = setup();
    const view = await loader.getHarness(AdwToolbarViewHarness);
    expect(await (await view.host()).getAttribute('role')).toBe('group');
    expect(await view.getTopBars()).toHaveLength(2);
    expect(await view.getBottomBars()).toHaveLength(1);
    expect(await (await view.getContent()).text()).toBe('Content');
    const el = fixture.nativeElement.querySelector('adw-toolbar-view') as HTMLElement;
    expect(el.classList).toContain('flat-top');
  });

  it('sets the bar styles and reveals bars', async () => {
    const { host, loader, fixture } = setup();
    const view = await loader.getHarness(AdwToolbarViewHarness);
    expect(await view.getTopBarStyle()).toBe('flat');
    host.top.set('raised');
    host.bottom.set('raised-border');
    expect(await view.getTopBarStyle()).toBe('raised');
    expect(await view.getBottomBarStyle()).toBe('raised-border');
    const el = fixture.nativeElement.querySelector('adw-toolbar-view') as HTMLElement;
    expect(el.classList).not.toContain('flat-top');
    host.revealTop.set(false);
    expect(await view.areTopBarsRevealed()).toBe(false);
    const top = el.querySelector(':scope > .top-bar')!;
    expect(top.hasAttribute('inert')).toBe(true);
    expect(top.getAttribute('aria-hidden')).toBe('true');
    host.top.set('flat');
    host.extend.set(true);
    fixture.detectChanges();
    expect(el.classList).toContain('extend-top');
    expect(el.classList).not.toContain('flat-top');
  });

  it('action bar: start, centre and end; slides away', async () => {
    const { host, loader, fixture } = setup();
    const bar = await loader.getHarness(AdwActionBarHarness);
    expect(await Promise.all((await bar.getStartItems()).map((e) => e.text()))).toEqual(['All']);
    expect(await Promise.all((await bar.getCenterItems()).map((e) => e.text()))).toEqual(['2 selected']);
    expect(await Promise.all((await bar.getEndItems()).map((e) => e.text()))).toEqual(['Delete']);
    expect(await bar.isRevealed()).toBe(true);
    host.actions.set(false);
    expect(await bar.isRevealed()).toBe(false);
    expect(fixture.nativeElement.querySelector('adw-action-bar').getAttribute('aria-hidden')).toBe('true');
  });

  it('search bar: role search, focuses the field when opened, Escape closes and clears it', async () => {
    const { host, loader, fixture } = setup();
    const bar = await loader.getHarness(AdwSearchBarHarness);
    const el = fixture.nativeElement.querySelector('adw-search-bar') as HTMLElement;
    const input = el.querySelector('input')!;
    expect(el.getAttribute('role')).toBe('search');
    expect(await bar.isSearchModeEnabled()).toBe(false);
    const outside = fixture.nativeElement.querySelector('#outside') as HTMLElement;
    outside.focus();
    host.searching.set(true);
    await fixture.whenStable();
    expect(await bar.isSearchModeEnabled()).toBe(true);
    expect(document.activeElement).toBe(input);
    input.value = 'warfarin';
    input.dispatchEvent(new Event('input'));
    expect(host.query).toBe('warfarin');
    await bar.pressEscape();
    await fixture.whenStable();
    expect(host.searching()).toBe(false);
    expect(host.query).toBe('');
    expect(document.activeElement).toBe(outside);
  });

  it('search bar: the close button closes it; typing in the key capture widget opens it', async () => {
    const { host, loader, fixture } = setup();
    const bar = await loader.getHarness(AdwSearchBarHarness);
    expect(await bar.hasCloseButton()).toBe(true);
    const page = fixture.nativeElement.querySelector('#page') as HTMLElement;
    page.focus();
    const field = fixture.nativeElement.querySelector('adw-search-bar input') as HTMLInputElement;
    let started = 0;
    field.addEventListener('adw-search-started', () => started++);
    page.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', bubbles: true }));
    // adw-search-entry turns this into searchStarted (GtkSearchEntry::search-started).
    expect(started).toBe(1);
    await fixture.whenStable();
    expect(host.searching()).toBe(true);
    expect(document.activeElement).toBe(fixture.nativeElement.querySelector('adw-search-bar input'));
    // The key is forwarded to the field (gtk_event_controller_key_forward).
    expect(host.query).toBe('w');
    // Modifier shortcuts are not captured.
    await bar.close();
    expect(host.searching()).toBe(false);
    page.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, bubbles: true }));
    expect(host.searching()).toBe(false);
  });

  it('toolbar: OSD, named by its label', async () => {
    const { loader } = setup();
    const toolbar = await loader.getHarness(AdwToolbarHarness);
    expect(await toolbar.isOsd()).toBe(true);
    expect(await toolbar.getLabel()).toBe('Image');
    expect(await (await toolbar.host()).getAttribute('role')).toBe('group');
  });
});
