// SPDX-License-Identifier: LGPL-3.0-or-later
import { Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwSidebar, AdwSidebarItem, AdwSidebarItemSuffix, AdwSidebarPlaceholder, AdwSidebarPrefix, AdwSidebarSection, type SidebarMode } from './sidebar';
import { AdwStatusPage } from 'adwaita-clinical/status-page';
import { AdwSidebarHarness } from './testing/sidebar-harness';

@Component({
  imports: [AdwSidebar, AdwSidebarSection, AdwSidebarItem, AdwSidebarItemSuffix, AdwSidebarPrefix, AdwSidebarPlaceholder],
  template: `
    <adw-sidebar label="Chart" [mode]="mode()" [(selected)]="selected" [filter]="filter()" (activated)="activated.push($event)">
      <p adwSidebarPrefix>Prefix</p>
      <adw-sidebar-section>
        <adw-sidebar-item title="Summary" iconName="view-list-symbolic" />
        <adw-sidebar-item title="Results" subtitle="3 new"><ng-template adwSidebarItemSuffix>3</ng-template></adw-sidebar-item>
      </adw-sidebar-section>
      <adw-sidebar-section title="Orders">
        <adw-sidebar-item title="Medications" />
        <adw-sidebar-item title="Imaging" [enabled]="false" />
        <adw-sidebar-item title="Labs" />
        <adw-sidebar-item title="Hidden" [visible]="false" />
      </adw-sidebar-section>
      <p adwSidebarPlaceholder>Nothing found</p>
    </adw-sidebar>
  `,
})
class Host {
  readonly mode = signal<SidebarMode>('sidebar');
  readonly selected = signal(-1);
  readonly filter = signal<((item: AdwSidebarItem) => boolean) | null>(null);
  readonly activated: number[] = [];
}

describe('AdwSidebar', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return { fixture, host: fixture.componentInstance, loader, sidebar: () => loader.getHarness(AdwSidebarHarness) };
  }

  it('builds a labelled listbox of options grouped by section', async () => {
    const { fixture, sidebar } = setup();
    const el = fixture.nativeElement as HTMLElement;
    const list = el.querySelector('.navigation-sidebar')!;
    expect(list.getAttribute('role')).toBe('listbox');
    expect(list.getAttribute('aria-label')).toBe('Chart');
    const groups = list.querySelectorAll('[role="group"]');
    expect(groups.length).toBe(2);
    expect(groups[0]!.hasAttribute('aria-labelledby')).toBe(false);
    expect(el.querySelector(`#${groups[1]!.getAttribute('aria-labelledby')}`)?.textContent).toBe('Orders');
    // The untitled first section has no header; hidden items are left out.
    const rows = await (await sidebar()).getRows();
    expect(await Promise.all(rows.map((r) => r.getTitle()))).toEqual(['Summary', 'Results', 'Medications', 'Imaging', 'Labs']);
    expect(await rows[1]!.getSubtitle()).toBe('3 new');
    expect(await rows[3]!.isDisabled()).toBe(true);
    expect(el.querySelector('.suffixes')?.textContent?.trim()).toBe('3');
    expect(await (await sidebar()).getSectionTitles()).toEqual(['Orders']);
  });

  it('selects and activates on click; the selected item is the tab stop', async () => {
    const { host, sidebar } = setup();
    const s = await sidebar();
    expect(await Promise.all((await s.getRows()).map((r) => r.isTabStop()))).toEqual([true, false, false, false, false]);
    await s.activate('Medications');
    expect(host.selected()).toBe(2);
    expect(host.activated).toEqual([2]);
    expect(await s.getSelectedTitle()).toBe('Medications');
    expect(await (await s.getRows({ title: 'Medications' }))[0]!.isTabStop()).toBe(true);
  });

  it('ignores disabled items', async () => {
    const { host, sidebar } = setup();
    await (await sidebar()).activate('Imaging');
    expect(host.selected()).toBe(-1);
    expect(host.activated).toEqual([]);
  });

  it('moves and selects with the arrow keys, skipping disabled items; Enter activates', async () => {
    const { host, sidebar } = setup();
    const s = await sidebar();
    const [summary] = await s.getRows();
    await summary!.focus();
    await summary!.press('down');
    expect(host.selected()).toBe(1);
    const results = (await s.getRows({ title: 'Results' }))[0]!;
    expect(await results.isFocused()).toBe(true);
    await results.press('down');
    const meds = (await s.getRows({ title: 'Medications' }))[0]!;
    await meds.press('down');
    expect(host.selected()).toBe(4); // Labs: Imaging is disabled
    const labs = (await s.getRows({ title: 'Labs' }))[0]!;
    await labs.press('home');
    expect(host.selected()).toBe(0);
    await (await s.getRows({ title: 'Summary' }))[0]!.press('end');
    expect(host.selected()).toBe(4);
    expect(host.activated).toEqual([]);
    await (await s.getRows({ title: 'Labs' }))[0]!.press('enter');
    expect(host.activated).toEqual([4]);
  });

  it('filters items and shows the placeholder when none is left', async () => {
    const { fixture, host, sidebar } = setup();
    host.filter.set((item) => item.title().startsWith('M'));
    fixture.detectChanges();
    const s = await sidebar();
    expect((await s.getRows()).length).toBe(1);
    expect(await s.getSectionTitles()).toEqual(['Orders']);
    host.filter.set(() => false);
    fixture.detectChanges();
    expect(await s.isEmpty()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.placeholder')!.hidden).toBe(false);
  });

  it('shows boxed lists in page mode; activating selects', async () => {
    const { fixture, host, sidebar } = setup();
    host.mode.set('page');
    fixture.detectChanges();
    const s = await sidebar();
    expect(await s.getMode()).toBe('page');
    expect(await s.getSectionTitles()).toEqual(['Orders']);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.adw-preferences-group').length).toBe(2);
    expect(el.querySelectorAll('.adw-action-row .arrow').length).toBe(5);
    await s.activate('Labs');
    expect(host.selected()).toBe(4);
    expect(host.activated).toEqual([4]);
    expect(el.querySelector('.adw-sidebar-prefix')?.textContent).toBe('Prefix');
  });
});

@Component({
  imports: [AdwSidebar, AdwSidebarSection, AdwSidebarItem, AdwSidebarPlaceholder, AdwStatusPage],
  template: `
    <adw-sidebar label="Patients" [mode]="mode()">
      <adw-sidebar-section>
        @for (name of names(); track name) {
          <adw-sidebar-item [title]="name" />
        }
      </adw-sidebar-section>
      <adw-status-page adwSidebarPlaceholder iconName="edit-find-symbolic" title="No Patients" />
    </adw-sidebar>
  `,
})
class EmptyHost {
  readonly mode = signal<SidebarMode>('sidebar');
  readonly names = signal(['Ana Lima']);
}

describe('AdwSidebar placeholder', () => {
  // adw: _sidebars.scss  sidebar:not(.page).empty statuspage { @extend .compact } (L248–250)
  it('makes its status page compact while empty, outside page mode', () => {
    const fixture = TestBed.createComponent(EmptyHost);
    fixture.detectChanges();
    const page = (fixture.nativeElement as HTMLElement).querySelector('.adw-status-page')!;
    expect(page.classList).not.toContain('compact');
    fixture.componentInstance.names.set([]);
    fixture.detectChanges();
    expect(page.classList).toContain('compact');
    expect(page.querySelector('.title')!.classList).toContain('title-2');
    fixture.componentInstance.mode.set('page');
    fixture.detectChanges();
    expect(page.classList).not.toContain('compact');
  });
});
