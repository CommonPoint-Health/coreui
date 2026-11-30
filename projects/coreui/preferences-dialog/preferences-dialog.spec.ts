// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiHeaderBar } from 'commonpoint-health-coreui/header-bar';
import { CpuiActionRow, CpuiExpanderRow, CpuiSwitchRow } from 'commonpoint-health-coreui/list';
import { CpuiToolbarView, CpuiTopBar } from 'commonpoint-health-coreui/toolbar-view';
import { CpuiPreferencesDialog, CpuiPreferencesSubpage } from './preferences-dialog';
import { CpuiPreferencesGroup, CpuiPreferencesPage } from 'commonpoint-health-coreui/preferences';

import { CpuiPreferencesDialogHarness } from './testing/preferences-dialog-harness';

/** Rows in a component's own view still belong to the page it is on. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'test-units',
  imports: [CpuiPreferencesGroup, CpuiSwitchRow],
  template: `<cpui-preferences-group title="Units"><cpui-switch-row title="Metric units" /></cpui-preferences-group>`,
})
class Units {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CpuiPreferencesDialog,
    CpuiPreferencesSubpage,
    CpuiPreferencesPage,
    CpuiPreferencesGroup,
    CpuiActionRow,
    CpuiSwitchRow,
    CpuiExpanderRow,
    CpuiToolbarView,
    CpuiTopBar,
    CpuiHeaderBar,
    Units,
  ],
  template: `
    <cpui-preferences-dialog #prefs [(open)]="open" [searchEnabled]="search()" [(visiblePageName)]="page">
      <cpui-preferences-page name="general" title="General" iconName="cogged-wheel-system-symbolic">
        <cpui-preferences-group title="Appearance">
          <cpui-switch-row title="Dark style" subtitle="Use the dark palette" />
          <cpui-action-row title="Fonts" activatable (activated)="prefs.pushSubpage('fonts')" />
          <cpui-expander-row title="Advanced" subtitle="Rarely changed">
            <cpui-action-row title="Nested row" />
          </cpui-expander-row>
        </cpui-preferences-group>
        <test-units />
      </cpui-preferences-page>
      <cpui-preferences-page name="alerts" title="Alerts" iconName="bell-symbolic">
        <cpui-preferences-group title="Notifications">
          <cpui-switch-row title="Critical results" />
          @if (showHidden()) {
            <cpui-switch-row title="Hidden row" />
          }
        </cpui-preferences-group>
      </cpui-preferences-page>
      <ng-template cpuiPreferencesSubpage="fonts" title="Fonts">
        <cpui-toolbar-view class="fonts-subpage"><cpui-header-bar cpuiTopBar /></cpui-toolbar-view>
      </ng-template>
    </cpui-preferences-dialog>
  `,
})
class Host {
  readonly open = signal(true);
  readonly search = signal(true);
  readonly page = signal<string | null>(null);
  readonly showHidden = signal(false);
  readonly prefs = viewChild.required(CpuiPreferencesDialog);
}

const settle = () => new Promise((r) => setTimeout(r, 20));

describe('CpuiPreferencesDialog', () => {
  afterEach(() => document.querySelector('.cdk-overlay-container')?.replaceChildren());

  async function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    await settle();
    const root = TestbedHarnessEnvironment.documentRootLoader(fixture);
    const dialog = await root.getHarness(CpuiPreferencesDialogHarness);
    return { fixture, dialog };
  }

  it('shows its pages in a view stack, titled "Preferences" by default', async () => {
    const { fixture, dialog } = await setup();
    expect(await dialog.getTitle()).toBe('Preferences');
    expect(await dialog.getPageTitles()).toEqual(['General', 'Alerts']);
    expect(await (await dialog.getVisiblePage())?.getTitle()).toBe('General');
    // The pages are moved into the dialog, not copied.
    expect(document.querySelectorAll('.cpui-dialog-host cpui-preferences-page[title="General"], .cpui-dialog-host .cpui-preferences-page').length).toBeGreaterThan(0);
    await dialog.selectPage('Alerts');
    expect(fixture.componentInstance.page()).toBe('alerts');
    expect(await (await dialog.getVisiblePage())?.getTitle()).toBe('Alerts');
  });

  it('follows visiblePageName', async () => {
    const { fixture, dialog } = await setup();
    fixture.componentInstance.page.set('alerts');
    fixture.detectChanges();
    expect(await (await dialog.getVisiblePage())?.getTitle()).toBe('Alerts');
  });

  it('puts the view switcher in a bottom bar while narrow (no layout here: width 0)', async () => {
    const { dialog } = await setup();
    expect(await dialog.hasHeaderSwitcher()).toBe(false);
    expect(await dialog.isSwitcherBarRevealed()).toBe(true);
  });

  it('puts the view switcher in the header bar when wider than 110pt a page and 400px', async () => {
    const callbacks: ResizeObserverCallback[] = [];
    const original = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class {
      constructor(cb: ResizeObserverCallback) {
        callbacks.push(cb);
      }
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    } as unknown as typeof ResizeObserver;
    try {
      const { fixture, dialog } = await setup();
      const resize = (width: number) =>
        callbacks.forEach((cb) => cb([{ contentRect: { width } } as ResizeObserverEntry], {} as ResizeObserver));
      resize(600);
      fixture.detectChanges();
      expect(await dialog.hasHeaderSwitcher()).toBe(true);
      expect(await dialog.isSwitcherBarRevealed()).toBe(false);
      resize(400);
      fixture.detectChanges();
      expect(await dialog.hasHeaderSwitcher()).toBe(false);
    } finally {
      globalThis.ResizeObserver = original;
    }
  });

  it('has no search unless searchEnabled', async () => {
    const { fixture, dialog } = await setup();
    expect(await dialog.isSearchEnabled()).toBe(true);
    fixture.componentInstance.search.set(false);
    fixture.detectChanges();
    expect(await dialog.isSearchEnabled()).toBe(false);
  });

  it('an empty search lists every shown row of the pages’ groups, with page and group', async () => {
    const { dialog } = await setup();
    await dialog.openSearch();
    expect(document.activeElement?.matches('.search input')).toBe(true);
    expect(await dialog.getResults()).toEqual([
      { title: 'Dark style', location: 'General → Appearance' },
      { title: 'Fonts', location: 'General → Appearance' },
      { title: 'Advanced', location: 'General → Appearance' },
      { title: 'Metric units', location: 'General → Units' },
      { title: 'Critical results', location: 'Alerts → Notifications' },
    ]);
  });

  it('matches titles, and the subtitles of action rows only', async () => {
    const { fixture, dialog } = await setup();
    await dialog.search('DARK');
    expect((await dialog.getResults()).map((r) => r.title)).toEqual(['Dark style']);
    await dialog.search('palette');
    expect((await dialog.getResults()).map((r) => r.title)).toEqual(['Dark style']);
    // An expander row is no action row: its subtitle is not searched.
    await dialog.search('rarely');
    expect(await dialog.hasNoResults()).toBe(true);
    fixture.componentInstance.showHidden.set(true);
    fixture.detectChanges();
    await dialog.search('hidden');
    expect((await dialog.getResults()).map((r) => r.title)).toEqual(['Hidden row']);
  });

  it('activating a result closes the search, shows its page and focuses the row', async () => {
    const { fixture, dialog } = await setup();
    await dialog.search('critical');
    await dialog.activateResult(0);
    await settle();
    expect(await dialog.isSearchActive()).toBe(false);
    expect(fixture.componentInstance.page()).toBe('alerts');
    expect(document.activeElement?.closest('cpui-switch-row')?.textContent).toContain('Critical results');
  });

  it('Escape in the search field closes the search, not the dialog', async () => {
    const { fixture, dialog } = await setup();
    await dialog.search('fonts');
    await dialog.closeSearch();
    expect(await dialog.isSearchActive()).toBe(false);
    expect(fixture.componentInstance.open()).toBe(true);
  });

  it('Ctrl+F opens the search; typing a character starts it with that character', async () => {
    const { fixture } = await setup();
    const root = document.querySelector('.cpui-preferences-dialog .cpui-toolbar-view.root') as HTMLElement;
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, metaKey: false, bubbles: true }));
    fixture.detectChanges();
    await settle();
    expect(document.querySelector('.cpui-preferences-dialog .search input')).not.toBeNull();
    (document.querySelector('.cpui-preferences-dialog .search-button') as HTMLElement).click();
    fixture.detectChanges();
    await settle();
    expect(document.querySelector('.cpui-preferences-dialog .search input')).toBeNull();
    const row = document.querySelector('.cpui-preferences-dialog cpui-switch-row') as HTMLElement;
    row.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', bubbles: true }));
    fixture.detectChanges();
    await settle();
    fixture.detectChanges();
    expect((document.querySelector('.cpui-preferences-dialog .search input') as HTMLInputElement).value).toBe('c');
  });

  it('pushes and pops subpages, whose header bar gets a back button', async () => {
    const { fixture } = await setup();
    fixture.componentInstance.prefs().pushSubpage('fonts');
    fixture.detectChanges();
    await settle();
    fixture.detectChanges();
    const subpage = document.querySelector('.cpui-preferences-dialog .fonts-subpage');
    expect(subpage).not.toBeNull();
    expect(subpage!.querySelector('button.back')).not.toBeNull();
    expect(subpage!.querySelector('.cpui-header-bar')?.textContent).toContain('Fonts');
    expect(fixture.componentInstance.prefs().popSubpage()).toBe(true);
  });

  it('shows toasts inside the dialog', async () => {
    const { fixture } = await setup();
    const toast = fixture.componentInstance.prefs().addToast({ title: 'Saved' });
    fixture.detectChanges();
    expect(toast).not.toBeNull();
    expect(document.querySelector('.cpui-preferences-dialog .toasts')?.textContent).toContain('Saved');
  });

  it('keeps the pages when it closes and opens again', async () => {
    const { fixture } = await setup();
    fixture.componentInstance.open.set(false);
    fixture.detectChanges();
    await settle();
    fixture.componentInstance.open.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    await settle();
    const dialog = await TestbedHarnessEnvironment.documentRootLoader(fixture).getHarness(CpuiPreferencesDialogHarness);
    expect(await (await dialog.getVisiblePage())?.getTitle()).toBe('General');
    expect(document.querySelectorAll('.cpui-dialog-host .cpui-view-stack-page > .cpui-preferences-page').length).toBe(2);
  });
});
