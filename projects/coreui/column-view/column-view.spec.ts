// SPDX-License-Identifier: LGPL-3.0-or-later
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { CdkTableModule } from '@angular/cdk/table';
import { TestKey } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { CpuiEditableLabel } from 'commonpoint-health-coreui/entry';
import { CpuiColumnHeader } from './column-header';
import {
  CpuiColumnView,
  ColumnViewColumnReorder,
  ColumnViewRowReorder,
  ColumnViewSelectionMode,
  SortDirection,
} from './column-view';
import { CpuiColumnViewRow } from './row';
import { CpuiSortHeader } from './sort-header';
import { CpuiTreeExpander } from './tree-expander';
import {
  CpuiColumnHeaderHarness,
  CpuiColumnViewColumnsHarness,
  CpuiColumnViewHarness,
  CpuiColumnViewScrollHarness,
  CpuiSortHeaderHarness,
  CpuiTreeExpanderHarness,
} from './testing/column-view-harness';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { CpuiColumnViewColumns } from './column-view-columns';
import { CpuiColumnViewScroll } from './column-view-scroll';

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
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkTableModule, CpuiColumnView, CpuiColumnViewRow, CpuiSortHeader],
  template: `
    <table cpui-column-view [dataSource]="patients" [selectionMode]="mode" [(selection)]="selection" [singleClickActivate]="singleClick"
           [(sortColumn)]="sortColumn" [(sortDirection)]="sortDirection" (rowActivated)="activated = $event">
      <ng-container cdkColumnDef="name">
        <th cdk-header-cell *cdkHeaderCellDef cpuiSortHeader="name">Name</th>
        <td cdk-cell *cdkCellDef="let p">{{ p.name }}</td>
      </ng-container>
      <ng-container cdkColumnDef="ward">
        <th cdk-header-cell *cdkHeaderCellDef>Ward</th>
        <td cdk-cell *cdkCellDef="let p">{{ p.ward }}</td>
      </ng-container>
      <tr cdk-header-row *cdkHeaderRowDef="cols"></tr>
      <tr cdk-row *cdkRowDef="let p; columns: cols" [cpuiRow]="p"></tr>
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
  singleClick = false;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkTableModule, CpuiColumnView],
  template: `
    <table cpui-column-view [dataSource]="patients">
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
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkTableModule, CpuiColumnView, CpuiColumnViewRow, CpuiTreeExpander],
  template: `
    <table cpui-column-view tree [dataSource]="visible()">
      <ng-container cdkColumnDef="name">
        <th cdk-header-cell *cdkHeaderCellDef>Order</th>
        <td cdk-cell *cdkCellDef="let n"><cpui-tree-expander>{{ n.name }}</cpui-tree-expander></td>
      </ng-container>
      <tr cdk-header-row *cdkHeaderRowDef="['name']"></tr>
      <tr cdk-row *cdkRowDef="let n; columns: ['name']" [cpuiRow]="n" [cpuiRowLevel]="n.level"
          [cpuiRowExpandable]="n.expandable" [cpuiRowExpanded]="open()" (cpuiRowExpandedChange)="open.set($event)"></tr>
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

describe('CpuiColumnView', () => {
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
    const table = await loader.getHarness(CpuiColumnViewHarness);
    expect(await table.getRole()).toBe('table');
    const td = fixture.nativeElement.querySelector('td') as HTMLElement;
    expect(td.getAttribute('role')).toBe('cell');
    expect(fixture.nativeElement.querySelector('tbody tr').hasAttribute('tabindex')).toBe(false);
  });

  it('is a treegrid with focusable rows when selectable', async () => {
    const { fixture, loader } = await setup(SelectHost);
    const table = await loader.getHarness(CpuiColumnViewHarness);
    expect(await table.getRole()).toBe('treegrid');
    expect((fixture.nativeElement.querySelector('td') as HTMLElement).getAttribute('role')).toBe('gridcell');
    const tabindex = [...fixture.nativeElement.querySelectorAll('tbody tr')].map((r: Element) => r.getAttribute('tabindex'));
    expect(tabindex).toEqual(['0', '-1', '-1']);
    expect(await table.getHeaderTexts()).toEqual(['Name', 'Ward']);
  });

  it('single-click-activate: a click activates, hovering selects, a double click adds nothing', async () => {
    const { host, loader } = await setup(SelectHost, (h) => (h.singleClick = true));
    const rows = await (await loader.getHarness(CpuiColumnViewHarness)).getRows();
    await rows[1].hover();
    expect(host.selection()).toEqual([PATIENTS[1]]);
    await rows[2].click();
    expect(host.selection()).toEqual([PATIENTS[2]]);
    expect(host.activated).toBe(PATIENTS[2]);
    host.activated = null;
    await rows[2].doubleClick();
    expect(host.activated).toBeNull();
  });

  it('single: click selects, selection follows the arrows, Enter activates', async () => {
    const { host, loader } = await setup(SelectHost);
    const rows = await (await loader.getHarness(CpuiColumnViewHarness)).getRows();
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
    const rows = await (await loader.getHarness(CpuiColumnViewHarness)).getRows();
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
    const table = await loader.getHarness(CpuiColumnViewHarness);
    expect(await table.getSortStates()).toEqual([null, null]);
    await table.clickHeader('Name');
    expect(host.sortColumn()).toBe('name');
    expect(host.sortDirection()).toBe('ascending');
    expect(await table.getSortStates()).toEqual(['ascending', null]);
    await table.clickHeader('Name');
    expect(await table.getSortStates()).toEqual(['descending', null]);
    const sort = await loader.getHarness(CpuiSortHeaderHarness.with({ text: 'Name' }));
    expect(await sort.getSortDirection()).toBe('descending');
    await sort.click();
    expect(await sort.getSortDirection()).toBe('ascending');
  });

  it('tree rows: level, expanded state, Right / Left and the arrow', async () => {
    const { host, loader } = await setup(TreeHost);
    const table = await loader.getHarness(CpuiColumnViewHarness);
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
    const [parent, child] = await loader.getAllHarnesses(CpuiTreeExpanderHarness);
    expect(await parent!.isExpandable()).toBe(true);
    expect(await child!.isExpandable()).toBe(false);
    expect(await child!.getIndentCount()).toBe((await parent!.getIndentCount()) + 2);
    await parent!.toggle();
    expect(host.open()).toBe(false);
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkTableModule, CpuiColumnView, CpuiColumnViewRow, CpuiSortHeader, CpuiColumnHeader, CpuiEditableLabel],
  template: `
    <table cpui-column-view [dataSource]="rows()" selectionMode="single" reorderableRows reorderableColumns
           (rowReordered)="moveRow($event)" (columnsReordered)="cols.set([...$event.order])">
      <ng-container cdkColumnDef="name">
        <th cdk-header-cell *cdkHeaderCellDef cpuiSortHeader="name" cpuiColumnHeader resizable [(width)]="nameWidth">Name</th>
        <td cdk-cell *cdkCellDef="let p"><cpui-editable-label label="Name" [(text)]="p.name" /></td>
      </ng-container>
      <ng-container cdkColumnDef="ward">
        <th cdk-header-cell *cdkHeaderCellDef cpuiColumnHeader>Ward</th>
        <td cdk-cell *cdkCellDef="let p">{{ p.ward }}</td>
      </ng-container>
      <tr cdk-header-row *cdkHeaderRowDef="cols(); sticky: true"></tr>
      <tr cdk-row *cdkRowDef="let p; columns: cols()" [cpuiRow]="p"></tr>
    </table>
  `,
})
class DragHost {
  readonly rows = signal<Patient[]>(PATIENTS.map((p) => ({ ...p })));
  readonly cols = signal(['name', 'ward']);
  readonly nameWidth = signal<number | null>(null);
  readonly rowMoves: ColumnViewRowReorder[] = [];
  moveRow(event: ColumnViewRowReorder): void {
    this.rowMoves.push(event);
    this.rows.update((rows) => {
      const next = rows.filter((r) => r !== event.value);
      next.splice(event.index, 0, event.value as Patient);
      return next;
    });
  }
}

describe('CpuiColumnView drag and drop, resizing and editing (decision 0040)', () => {
  function setup() {
    const fixture = TestBed.createComponent(DragHost);
    fixture.detectChanges();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const table = fixture.debugElement.query((d) => d.componentInstance instanceof CpuiColumnView)
      .componentInstance as CpuiColumnView<Patient>;
    const names = () => fixture.componentInstance.rows().map((r) => r.name);
    return { fixture, host: fixture.componentInstance, table, names, view: () => loader.getHarness(CpuiColumnViewHarness) };
  }

  it('moves the focused row with Ctrl+Shift+Up / Down / Home / End and keeps focus on it', async () => {
    const { fixture, host, names, view } = setup();
    const rows = await (await view()).getRows();
    await rows[0]!.focus();
    await rows[0]!.pressReorder('down');
    fixture.detectChanges();
    expect(names()).toEqual(['Ben', 'Ana', 'Cleo']);
    expect(host.rowMoves[0]).toEqual(expect.objectContaining({ previousIndex: 0, index: 1 }));
    await new Promise((r) => setTimeout(r));
    expect((document.activeElement as HTMLElement).textContent).toContain('Ana');
    const [, ana] = await (await view()).getRows();
    await ana!.pressReorder('end');
    fixture.detectChanges();
    expect(names()).toEqual(['Ben', 'Cleo', 'Ana']);
    expect(host.rowMoves.length).toBe(2);
  });

  it('asks to move columns with moveColumn() and Ctrl+Shift+Left / Right on a header', async () => {
    const { fixture, table, view } = setup();
    const seen: ColumnViewColumnReorder[] = [];
    table.columnsReordered.subscribe((e) => seen.push(e));
    expect(table.columnOrder()).toEqual(['name', 'ward']);
    await (await view()).pressReorderOnHeader('Name', 'right');
    fixture.detectChanges();
    expect(seen[0]!.order).toEqual(['ward', 'name']);
    expect(await (await view()).getHeaderTexts()).toEqual(['Ward', 'Name']);
    expect(table.moveColumn('name', 1)).toBe(false); // already there
    expect(table.moveColumn('ward', 5)).toBe(false);
  });

  it('resizes a column from its grip with the keyboard and resets with End', async () => {
    const { fixture, host, view } = setup();
    const harness = await view();
    const grip = (fixture.nativeElement as HTMLElement).querySelector('.cpui-column-resize-handle')!;
    expect(grip.getAttribute('role')).toBe('separator');
    expect(grip.getAttribute('aria-label')).toBe('Resize Name');
    host.nameWidth.set(100);
    fixture.detectChanges();
    await harness.resizeColumn('Name', TestKey.RIGHT_ARROW);
    fixture.detectChanges();
    expect(host.nameWidth()).toBe(110);
    await harness.resizeColumn('Name', TestKey.LEFT_ARROW, { shift: true });
    expect(host.nameWidth()).toBe(60);
    await harness.resizeColumn('Name', TestKey.HOME);
    expect(host.nameWidth()).toBe(40);
    fixture.detectChanges();
    expect((await harness.getColumnWidths())[0]).toBe(40);
    await harness.resizeColumn('Name', TestKey.END);
    fixture.detectChanges();
    expect(host.nameWidth()).toBeNull();
    expect(await harness.getColumnWidths()).toEqual([null, null]);
    const headers = await TestbedHarnessEnvironment.loader(fixture).getAllHarnesses(CpuiColumnHeaderHarness);
    expect(await Promise.all(headers.map((h) => h.isResizable()))).toEqual([true, false]);
  });

  it('edits a cell with F2 without selecting by click, and Escape returns to the row', async () => {
    const { fixture, view } = setup();
    const el = fixture.nativeElement as HTMLElement;
    const [row] = await (await view()).getRows();
    await row!.focus();
    await row!.editWithKeyboard();
    fixture.detectChanges();
    expect(el.querySelector('.cpui-editable-label.editing')).not.toBeNull();
    const label = el.querySelectorAll<HTMLElement>('.cpui-editable-label')[1]!;
    label.click();
    fixture.detectChanges();
    expect(await (await (await view()).getRows())[1]!.isSelected()).toBe(false);
    // A label that is not editing: Escape goes back to its row.
    const other = el.querySelectorAll<HTMLElement>('.cpui-editable-label')[2]!;
    other.focus();
    other.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(other.closest('tr'));
  });

  it('marks sticky header cells for the undershoot', () => {
    const { fixture } = setup();
    expect((fixture.nativeElement as HTMLElement).querySelector('thead th.cdk-table-sticky')).not.toBeNull();
  });
});

// Phase 2a (decision 0066)

interface Row {
  name: string;
  mrn: string;
  ward: string;
}

const ROWS: Row[] = [
  { name: 'Ana', mrn: '100482', ward: '4B' },
  { name: 'Ben', mrn: '100517', ward: '2A' },
];

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkTableModule, CpuiColumnView, CpuiColumnViewColumns],
  template: `
    <cpui-column-view-columns [for]="view" [columns]="options" />
    <table cpui-column-view #view="cpuiColumnView" [dataSource]="rows" [(hiddenColumns)]="hidden" [loading]="loading()">
      <ng-container cdkColumnDef="name" sticky>
        <th cdk-header-cell *cdkHeaderCellDef>Name</th>
        <td cdk-cell *cdkCellDef="let p">{{ p.name }}</td>
      </ng-container>
      <ng-container cdkColumnDef="mrn">
        <th cdk-header-cell *cdkHeaderCellDef>MRN</th>
        <td cdk-cell *cdkCellDef="let p">{{ p.mrn }}</td>
      </ng-container>
      <ng-container cdkColumnDef="ward">
        <th cdk-header-cell *cdkHeaderCellDef>Ward</th>
        <td cdk-cell *cdkCellDef="let p">{{ p.ward }}</td>
      </ng-container>
      <tr cdk-header-row *cdkHeaderRowDef="view.visibleColumns(cols); sticky: true"></tr>
      <tr cdk-row *cdkRowDef="let p; columns: view.visibleColumns(cols)"></tr>
    </table>
  `,
})
class ColumnsHost {
  readonly rows = ROWS;
  readonly cols = ['name', 'mrn', 'ward'];
  readonly options = [
    { id: 'name', title: 'Name' },
    { id: 'mrn', title: 'MRN' },
    { id: 'ward', title: 'Ward' },
  ];
  readonly hidden = signal<readonly string[]>([]);
  readonly loading = signal(false);
}

const MANY: Row[] = Array.from({ length: 1000 }, (_, i) => ({ name: `Patient ${i}`, mrn: String(100000 + i), ward: '4B' }));

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkTableModule, ScrollingModule, CpuiColumnView, CpuiColumnViewRow, CpuiColumnViewScroll],
  template: `
    <cdk-virtual-scroll-viewport cpuiColumnViewScroll style="block-size: 320px">
      <table cpui-column-view selectionMode="single" [dataSource]="rows" [(selection)]="selection">
        <ng-container cdkColumnDef="name">
          <th cdk-header-cell *cdkHeaderCellDef>Name</th>
          <td cdk-cell *cdkCellDef="let p">{{ p.name }}</td>
        </ng-container>
        <tr cdk-header-row *cdkHeaderRowDef="['name']; sticky: true"></tr>
        <tr cdk-row *cdkRowDef="let p; columns: ['name']" [cpuiRow]="p"></tr>
      </table>
    </cdk-virtual-scroll-viewport>
  `,
})
class VirtualHost {
  readonly rows = MANY;
  readonly selection = signal<readonly unknown[]>([]);
}

describe('CpuiColumnView – Phase 2a additions', () => {
  async function setup<T>(type: new () => T) {
    const fixture = TestBed.createComponent(type);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, host: fixture.componentInstance, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  it('hides columns through hiddenColumns, never the first one', async () => {
    const { fixture, host, loader } = await setup(ColumnsHost);
    const view = await loader.getHarness(CpuiColumnViewHarness);
    expect(await view.getHeaderTexts()).toEqual(['Name', 'MRN', 'Ward']);
    host.hidden.set(['ward', 'name']);
    fixture.detectChanges();
    expect(await view.getHeaderTexts()).toEqual(['Name', 'MRN']);
    expect(await (await view.getRows())[0]!.getCellTexts()).toEqual(['Ana', '100482']);
  });

  it('the Columns menu lists the columns, locks the first and toggles the others', async () => {
    const { fixture, host, loader } = await setup(ColumnsHost);
    const menu = await loader.getHarness(CpuiColumnViewColumnsHarness);
    expect(await menu.getColumns()).toEqual([
      { title: 'Name', checked: true, disabled: true },
      { title: 'MRN', checked: true, disabled: false },
      { title: 'Ward', checked: true, disabled: false },
    ]);
    await menu.toggleColumn('MRN');
    fixture.detectChanges();
    expect(host.hidden()).toEqual(['mrn']);
    expect(await (await loader.getHarness(CpuiColumnViewHarness)).getHeaderTexts()).toEqual(['Name', 'Ward']);
    expect((await menu.getColumns())[1]).toEqual({ title: 'MRN', checked: false, disabled: false });
    await menu.toggleColumn('MRN');
    fixture.detectChanges();
    expect(host.hidden()).toEqual([]);
  });

  it('pins sticky columns with the CDK and marks the pinned edge', async () => {
    const { fixture } = await setup(ColumnsHost);
    const first = (fixture.nativeElement as HTMLElement).querySelector('tbody td') as HTMLElement;
    expect(first.classList).toContain('cdk-table-sticky');
    expect(first.classList).toContain('cdk-table-sticky-border-elem-left');
    expect(first.style.position).toBe('sticky');
  });

  it('loading: placeholder rows under the headers, one cell per shown column, aria-busy', async () => {
    const { fixture, host, loader } = await setup(ColumnsHost);
    const view = await loader.getHarness(CpuiColumnViewHarness);
    expect(await view.isLoading()).toBe(false);
    host.loading.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(await view.isLoading()).toBe(true);
    expect(await view.getPlaceholderRowCount()).toBe(5);
    const table = (fixture.nativeElement as HTMLElement).querySelector('table')!;
    expect(table.getAttribute('aria-busy')).toBe('true');
    const placeholder = table.querySelector('tr.cpui-column-view-placeholder')!;
    expect(placeholder.getAttribute('aria-hidden')).toBe('true');
    expect(placeholder.querySelectorAll('td > cpui-skeleton').length).toBe(3);
    expect(await view.getHeaderTexts()).toEqual(['Name', 'MRN', 'Ward']);
    host.loading.set(false);
    fixture.detectChanges();
    expect(await view.getPlaceholderRowCount()).toBe(0);
    expect(table.hasAttribute('aria-busy')).toBe(false);
  });

  it('virtual scrolling renders some rows and gives the full size to assistive technology', async () => {
    const { fixture, loader } = await setup(VirtualHost);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const scroll = await loader.getHarness(CpuiColumnViewScrollHarness);
    const view = await scroll.getColumnView();
    const rows = await view.getRows();
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(MANY.length);
    expect(await scroll.getRenderedRowCount()).toBe(rows.length);
    expect(await view.getAriaRowCount()).toBe(MANY.length + 1);
    const indexes = await view.getRowIndexes();
    expect(indexes[0]).toBe(2);
    expect(indexes[1]).toBe(3);
  });

  it('virtual scrolling: keys move over rows that are not rendered, by the data', async () => {
    // jsdom has no Element.scrollTo.
    const proto = Element.prototype as { scrollTo?: unknown };
    const had = 'scrollTo' in proto;
    if (!had) proto.scrollTo = () => undefined;
    onTestFinished(() => {
      if (!had) delete proto.scrollTo;
    });
    const { fixture, host, loader } = await setup(VirtualHost);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const [first] = await (await loader.getHarness(CpuiColumnViewHarness)).getRows();
    await first!.click();
    expect(host.selection()).toEqual([MANY[0]]);
    await first!.press(TestKey.END);
    expect(host.selection()).toEqual([MANY[MANY.length - 1]]);
    // Keys pressed before the target row is rendered still reach the old row: they move on from
    // the pending target, not from the old row (fast or repeated presses are not lost).
    const row = fixture.nativeElement.querySelector('tbody > tr') as HTMLElement;
    for (let i = 0; i < 2; i++) {
      row.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
    }
    fixture.detectChanges();
    expect(host.selection()).toEqual([MANY[MANY.length - 3]]);
  });
});
