// SPDX-License-Identifier: LGPL-3.0-or-later
import { Component, signal } from '@angular/core';
import { CdkTableModule } from '@angular/cdk/table';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { AdwColumnView, ColumnViewSelectionMode, SortDirection } from './column-view';
import { AdwColumnViewRow } from './row';
import { AdwSortHeader } from './sort-header';
import { AdwTreeExpander } from './tree-expander';
import { AdwColumnViewHarness } from './testing/column-view-harness';

interface Patient {
  name: string;
  ward: string;
}

const PATIENTS: Patient[] = [
  { name: 'Ana', ward: '4B' },
  { name: 'Ben', ward: '2A' },
  { name: 'Cleo', ward: '4A' },
];

@Component({
  imports: [CdkTableModule, AdwColumnView, AdwColumnViewRow, AdwSortHeader],
  template: `
    <table adw-column-view [dataSource]="patients" [selectionMode]="mode" [(selection)]="selection"
           [(sortColumn)]="sortColumn" [(sortDirection)]="sortDirection" (rowActivated)="activated = $event">
      <ng-container cdkColumnDef="name">
        <th cdk-header-cell *cdkHeaderCellDef adwSortHeader="name">Name</th>
        <td cdk-cell *cdkCellDef="let p">{{ p.name }}</td>
      </ng-container>
      <ng-container cdkColumnDef="ward">
        <th cdk-header-cell *cdkHeaderCellDef>Ward</th>
        <td cdk-cell *cdkCellDef="let p">{{ p.ward }}</td>
      </ng-container>
      <tr cdk-header-row *cdkHeaderRowDef="cols"></tr>
      <tr cdk-row *cdkRowDef="let p; columns: cols" [adwRow]="p"></tr>
    </table>
  `,
})
class SelectHost {
  mode: ColumnViewSelectionMode = 'single';
  readonly patients = PATIENTS;
  readonly cols = ['name', 'ward'];
  readonly selection = signal<readonly unknown[]>([]);
  readonly sortColumn = signal<string | null>(null);
  readonly sortDirection = signal<SortDirection>('ascending');
  activated: unknown = null;
}

@Component({
  imports: [CdkTableModule, AdwColumnView],
  template: `
    <table adw-column-view [dataSource]="patients">
      <ng-container cdkColumnDef="name">
        <th cdk-header-cell *cdkHeaderCellDef>Name</th>
        <td cdk-cell *cdkCellDef="let p">{{ p.name }}</td>
      </ng-container>
      <tr cdk-header-row *cdkHeaderRowDef="['name']"></tr>
      <tr cdk-row *cdkRowDef="let p; columns: ['name']"></tr>
    </table>
  `,
})
class PlainHost {
  readonly patients = PATIENTS;
}

interface Node {
  name: string;
  level: number;
  expandable: boolean;
}

@Component({
  imports: [CdkTableModule, AdwColumnView, AdwColumnViewRow, AdwTreeExpander],
  template: `
    <table adw-column-view tree [dataSource]="visible()">
      <ng-container cdkColumnDef="name">
        <th cdk-header-cell *cdkHeaderCellDef>Order</th>
        <td cdk-cell *cdkCellDef="let n"><adw-tree-expander>{{ n.name }}</adw-tree-expander></td>
      </ng-container>
      <tr cdk-header-row *cdkHeaderRowDef="['name']"></tr>
      <tr cdk-row *cdkRowDef="let n; columns: ['name']" [adwRow]="n" [adwRowLevel]="n.level"
          [adwRowExpandable]="n.expandable" [adwRowExpanded]="open()" (adwRowExpandedChange)="open.set($event)"></tr>
    </table>
  `,
})
class TreeHost {
  readonly open = signal(false);
  readonly parent: Node = { name: 'Sepsis bundle', level: 1, expandable: true };
  readonly children: Node[] = [
    { name: 'Lactate', level: 2, expandable: false },
    { name: 'Blood cultures', level: 2, expandable: false },
  ];
  visible = () => (this.open() ? [this.parent, ...this.children] : [this.parent]);
}

describe('AdwColumnView', () => {
  async function setup<T>(type: new () => T, configure?: (host: T) => void) {
    const fixture = TestBed.createComponent(type);
    configure?.(fixture.componentInstance);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('is a native table when read-only', async () => {
    const { fixture, loader } = await setup(PlainHost);
    const table = await loader.getHarness(AdwColumnViewHarness);
    expect(await table.getRole()).toBe('table');
    const td = fixture.nativeElement.querySelector('td') as HTMLElement;
    expect(td.getAttribute('role')).toBe('cell');
    expect(fixture.nativeElement.querySelector('tbody tr').hasAttribute('tabindex')).toBe(false);
  });

  it('is a treegrid with focusable rows when selectable', async () => {
    const { fixture, loader } = await setup(SelectHost);
    const table = await loader.getHarness(AdwColumnViewHarness);
    expect(await table.getRole()).toBe('treegrid');
    expect((fixture.nativeElement.querySelector('td') as HTMLElement).getAttribute('role')).toBe('gridcell');
    const tabindex = [...fixture.nativeElement.querySelectorAll('tbody tr')].map((r: Element) => r.getAttribute('tabindex'));
    expect(tabindex).toEqual(['0', '-1', '-1']);
    expect(await table.getHeaderTexts()).toEqual(['Name', 'Ward']);
  });

  it('single: click selects, selection follows the arrows, Enter activates', async () => {
    const { host, loader } = await setup(SelectHost);
    const rows = await (await loader.getHarness(AdwColumnViewHarness)).getRows();
    await rows[0].click();
    expect(host.selection()).toEqual([PATIENTS[0]]);
    expect(await rows[0].isSelected()).toBe(true);
    await rows[0].press(TestKey.DOWN_ARROW);
    expect(await rows[1].isFocused()).toBe(true);
    expect(host.selection()).toEqual([PATIENTS[1]]);
    await rows[1].press(TestKey.END);
    expect(host.selection()).toEqual([PATIENTS[2]]);
    await rows[2].press(TestKey.ENTER);
    expect(host.activated).toBe(PATIENTS[2]);
    await rows[0].doubleClick();
    expect(host.activated).toBe(PATIENTS[0]);
  });

  it('multiple: Ctrl toggles, Shift extends, Space toggles, Ctrl+A selects all', async () => {
    const { host, fixture, loader } = await setup(SelectHost, (h) => (h.mode = 'multiple'));
    expect(fixture.nativeElement.querySelector('table').getAttribute('aria-multiselectable')).toBe('true');
    const rows = await (await loader.getHarness(AdwColumnViewHarness)).getRows();
    await rows[0].click();
    await rows[2].click({ control: true });
    expect(host.selection()).toEqual([PATIENTS[0], PATIENTS[2]]);
    await rows[2].press(' ');
    expect(host.selection()).toEqual([PATIENTS[0]]);
    await rows[0].click();
    await rows[2].click({ shift: true });
    expect(host.selection()).toEqual(PATIENTS);
    await rows[1].click();
    await rows[1].press('a', { control: true });
    expect(host.selection()).toEqual(PATIENTS);
  });

  it('sort headers ask the table to sort and show aria-sort', async () => {
    const { host, loader } = await setup(SelectHost);
    const table = await loader.getHarness(AdwColumnViewHarness);
    expect(await table.getSortStates()).toEqual([null, null]);
    await table.clickHeader('Name');
    expect(host.sortColumn()).toBe('name');
    expect(host.sortDirection()).toBe('ascending');
    expect(await table.getSortStates()).toEqual(['ascending', null]);
    await table.clickHeader('Name');
    expect(await table.getSortStates()).toEqual(['descending', null]);
  });

  it('tree rows: level, expanded state, Right / Left and the arrow', async () => {
    const { host, loader } = await setup(TreeHost);
    const table = await loader.getHarness(AdwColumnViewHarness);
    expect(await table.getRole()).toBe('treegrid');
    let rows = await table.getRows();
    expect(await rows[0].getLevel()).toBe(1);
    expect(await rows[0].isExpanded()).toBe(false);
    await rows[0].focus();
    await rows[0].press(TestKey.RIGHT_ARROW);
    expect(host.open()).toBe(true);
    rows = await table.getRows();
    expect(rows.length).toBe(3);
    expect(await rows[1].getLevel()).toBe(2);
    expect(await rows[1].isExpanded()).toBeNull();
    await rows[1].focus();
    await rows[1].press(TestKey.LEFT_ARROW); // to the parent
    expect(await rows[0].isFocused()).toBe(true);
    await rows[0].press(TestKey.LEFT_ARROW); // collapse
    expect(host.open()).toBe(false);
    rows = await table.getRows();
    await rows[0].toggleExpanded();
    expect(host.open()).toBe(true);
  });
});
