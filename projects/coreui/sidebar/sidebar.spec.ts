// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiSidebar, CpuiSidebarItem, CpuiSidebarItemSuffix, CpuiSidebarPlaceholder, CpuiSidebarPrefix, CpuiSidebarSection, type SidebarMode } from './sidebar';
import { CpuiStatusPage } from 'commonpoint-health-coreui/status-page';
import { CpuiMenuItem, CpuiPopoverMenu } from 'commonpoint-health-coreui/menu';
import { CpuiSidebarHarness } from './testing/sidebar-harness';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiSidebar, CpuiSidebarSection, CpuiSidebarItem, CpuiSidebarItemSuffix, CpuiSidebarPrefix, CpuiSidebarPlaceholder],
  template: `
    <cpui-sidebar aria-label="Chart" [mode]="mode()" [(selected)]="selected" [filter]="filter()" (activated)="activated.push($event)">
      <p cpuiSidebarPrefix>Prefix</p>
      <cpui-sidebar-section>
        <cpui-sidebar-item title="Summary" iconName="view-list-symbolic" />
        <cpui-sidebar-item title="Results" subtitle="3 new"><ng-template cpuiSidebarItemSuffix>3</ng-template></cpui-sidebar-item>
      </cpui-sidebar-section>
      <cpui-sidebar-section title="Orders">
        <cpui-sidebar-item title="Medications" />
        <cpui-sidebar-item title="Imaging" disabled />
        <cpui-sidebar-item title="Labs" />
        <cpui-sidebar-item title="Hidden" [visible]="false" />
      </cpui-sidebar-section>
      <p cpuiSidebarPlaceholder>Nothing found</p>
    </cpui-sidebar>
  `,
})
class Host {
  readonly mode = signal<SidebarMode>('sidebar');
  readonly selected = signal(-1);
  readonly filter = signal<((item: CpuiSidebarItem) => boolean) | null>(null);
  readonly activated: number[] = [];
}

describe('CpuiSidebar', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return { fixture, host: fixture.componentInstance, loader, sidebar: () => loader.getHarness(CpuiSidebarHarness) };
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
    expect(el.querySelectorAll('.cpui-preferences-group').length).toBe(2);
    expect(el.querySelectorAll('.cpui-action-row .arrow').length).toBe(5);
    await s.activate('Labs');
    expect(host.selected()).toBe(4);
    expect(host.activated).toEqual([4]);
    expect(el.querySelector('.cpui-sidebar-prefix')?.textContent).toBe('Prefix');
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiSidebar, CpuiSidebarSection, CpuiSidebarItem, CpuiSidebarPlaceholder, CpuiStatusPage],
  template: `
    <cpui-sidebar aria-label="Patients" [mode]="mode()">
      <cpui-sidebar-section>
        @for (name of names(); track name) {
          <cpui-sidebar-item [title]="name" />
        }
      </cpui-sidebar-section>
      <cpui-status-page cpuiSidebarPlaceholder iconName="edit-find-symbolic" title="No Patients" />
    </cpui-sidebar>
  `,
})
class EmptyHost {
  readonly mode = signal<SidebarMode>('sidebar');
  readonly names = signal(['Ana Lima']);
}

describe('CpuiSidebar placeholder', () => {
  // adw: _sidebars.scss  sidebar:not(.page).empty statuspage { @extend .compact } (L248–250)
  it('makes its status page compact while empty, outside page mode', () => {
    const fixture = TestBed.createComponent(EmptyHost);
    fixture.detectChanges();
    const page = (fixture.nativeElement as HTMLElement).querySelector('.cpui-status-page')!;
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

/** A drag event with a fake DataTransfer (jsdom has neither). */
function drag(type: string, target: Element, types: string[], data: Record<string, string> = {}): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', {
    value: { types, dropEffect: 'none', getData: (t: string) => data[t] ?? '', files: [] },
  });
  target.dispatchEvent(event);
  return event;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiSidebar, CpuiSidebarSection, CpuiSidebarItem],
  template: `
    <cpui-sidebar aria-label="Folders" [dropTypes]="['text/plain']" dropEffect="move" [(selected)]="selected"
                 (activated)="activated.push($event)" (dropped)="drops.push($event.index + ':' + $event.dataTransfer.getData('text/plain'))">
      <cpui-sidebar-section>
        <cpui-sidebar-item title="Inbox" />
        <cpui-sidebar-item title="Archive" />
        <cpui-sidebar-item title="Trash" [dragMotionActivate]="false" />
      </cpui-sidebar-section>
    </cpui-sidebar>
  `,
})
class DropHost {
  readonly selected = signal(0);
  readonly activated: number[] = [];
  readonly drops: string[] = [];
}

describe('CpuiSidebar drop targets', () => {
  function setup() {
    const fixture = TestBed.createComponent(DropHost);
    fixture.detectChanges();
    const rows = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('[role="option"]')];
    return { fixture, host: fixture.componentInstance, rows };
  }

  it('takes accepted drops on items and reports the item', () => {
    const { fixture, host, rows } = setup();
    expect(drag('dragover', rows[1]!, ['text/plain']).defaultPrevented).toBe(true);
    fixture.detectChanges();
    expect(rows[1]!.hasAttribute('data-cpui-drop-active')).toBe(true);
    drag('drop', rows[1]!, ['text/plain'], { 'text/plain': 'lab-result.pdf' });
    fixture.detectChanges();
    expect(rows[1]!.hasAttribute('data-cpui-drop-active')).toBe(false);
    expect(host.drops).toEqual(['1:lab-result.pdf']);
    expect(drag('dragover', rows[0]!, ['Files']).defaultPrevented).toBe(false);
  });

  it('selects and activates an item a drag rests on for 500 ms, unless turned off', () => {
    vi.useFakeTimers();
    try {
      const { fixture, host, rows } = setup();
      drag('dragenter', rows[1]!, ['Files']);
      vi.advanceTimersByTime(499);
      expect(host.activated).toEqual([]);
      vi.advanceTimersByTime(1);
      fixture.detectChanges();
      expect(host.selected()).toBe(1);
      expect(host.activated).toEqual([1]);
      drag('dragleave', rows[1]!, ['Files']);
      drag('dragenter', rows[2]!, ['Files']);
      vi.advanceTimersByTime(600);
      expect(host.activated).toEqual([1]);
    } finally {
      vi.useRealTimers();
    }
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CpuiSidebar, CpuiSidebarSection, CpuiSidebarItem, CpuiPopoverMenu, CpuiMenuItem],
  template: `
    <cpui-sidebar #sidebar aria-label="Places" [mode]="mode()" [menu]="menu" (setupMenu)="setups.push($event?.title() ?? null)">
      <cpui-sidebar-section>
        <cpui-sidebar-item title="Home" />
        <cpui-sidebar-item title="Documents" />
      </cpui-sidebar-section>
      <cpui-sidebar-section title="Bookmarks" [menu]="bookmarkMenu">
        <cpui-sidebar-item title="Clinic" />
      </cpui-sidebar-section>
    </cpui-sidebar>
    <cpui-popover-menu #menu aria-label="Place">
      <button cpui-menu-item class="open" (activated)="opened.push(sidebar.menuItem()!.title())">Open in New Tab</button>
    </cpui-popover-menu>
    <cpui-popover-menu #bookmarkMenu aria-label="Bookmark">
      <button cpui-menu-item class="remove">Remove</button>
    </cpui-popover-menu>
  `,
})
class MenuHost {
  readonly mode = signal<SidebarMode>('sidebar');
  readonly setups: (string | null)[] = [];
  readonly opened: string[] = [];
}

describe('CpuiSidebar context menu', () => {
  function setup() {
    const fixture = TestBed.createComponent(MenuHost);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return { fixture, host: fixture.componentInstance, sidebar: () => loader.getHarness(CpuiSidebarHarness) };
  }
  const openMenu = () => document.querySelector<HTMLElement>('.cpui-popover:popover-open .cpui-popover-menu, .cpui-popover-menu');

  it('opens the menu for an item on a right click; setup-menu names it, then null (menu-model)', async () => {
    const { fixture, host, sidebar } = setup();
    const [, documents] = await (await sidebar()).getRows();
    await documents!.openContextMenu('mouse');
    const el = fixture.nativeElement as HTMLElement;
    expect(host.setups).toEqual(['Documents']);
    expect(el.querySelector('.row.has-open-popup')?.textContent).toContain('Documents');
    expect(openMenu()).not.toBeNull();
    document.querySelector<HTMLButtonElement>('.cpui-popover-menu .open')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.opened).toEqual(['Documents']);
    expect(host.setups).toEqual(['Documents', null]);
    expect(el.querySelector('.has-open-popup')).toBeNull();
  });

  it('uses the section menu over the sidebar one, and opens with Shift+F10 in both modes', async () => {
    const { fixture, host, sidebar } = setup();
    const rows = await (await sidebar()).getRows();
    await rows[2]!.focus();
    await rows[2]!.openContextMenu('keyboard');
    expect(host.setups).toEqual(['Clinic']);
    expect(document.querySelector('.cpui-popover-menu .remove')!.closest('.cpui-popover')).not.toBeNull();
    (document.querySelector('.cpui-popover-menu .remove') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    host.mode.set('page');
    fixture.detectChanges();
    const pageRows = await (await sidebar()).getRows();
    await pageRows[0]!.focus();
    await pageRows[0]!.openContextMenu('keyboard');
    expect(host.setups).toEqual(['Clinic', null, 'Home']);
  });
});
