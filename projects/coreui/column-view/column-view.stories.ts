// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { CdkTableModule } from '@angular/cdk/table';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiEditableLabel } from 'commonpoint-health-coreui/entry';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiScrolledWindow } from 'commonpoint-health-coreui/layout';
import { CpuiContextMenu, CpuiMenuItem, CpuiMenuSection, CpuiPopoverMenu } from 'commonpoint-health-coreui/menu';
import { CpuiColumnHeader } from './column-header';
import { CpuiColumnView, type ColumnViewRowReorder } from './column-view';
import { CpuiColumnViewColumns } from './column-view-columns';
import { CpuiColumnViewScroll } from './column-view-scroll';
import { CpuiColumnViewRow } from './row';
import { CpuiSortHeader } from './sort-header';
import { CpuiTreeExpander } from './tree-expander';

interface Patient {
  mrn: string;
  name: string;
  ward: string;
  age: number;
}

const PATIENTS: Patient[] = [
  { mrn: '0042-7781', name: 'Okafor, Imani', ward: '4B', age: 54 },
  { mrn: '0013-2290', name: 'Lindqvist, Sven', ward: '2A', age: 71 },
  { mrn: '0077-0164', name: 'Haddad, Rania', ward: '4A', age: 38 },
  { mrn: '0051-4412', name: 'Moreau, Élise', ward: '3C', age: 62 },
  { mrn: '0098-3307', name: 'Tanaka, Hiro', ward: '2A', age: 45 },
];

function sorted(column: keyof Patient | null, direction: 'ascending' | 'descending'): Patient[] {
  if (!column) return PATIENTS;
  const sign = direction === 'ascending' ? 1 : -1;
  return [...PATIENTS].sort((a, b) => (a[column] < b[column] ? -sign : a[column] > b[column] ? sign : 0));
}

const COLUMNS = `
  <ng-container cdkColumnDef="name">
    <th cdk-header-cell *cdkHeaderCellDef cpuiSortHeader="name">Name</th>
    <td cdk-cell *cdkCellDef="let p">{{ p.name }}</td>
  </ng-container>
  <ng-container cdkColumnDef="mrn">
    <th cdk-header-cell *cdkHeaderCellDef>MRN</th>
    <td cdk-cell *cdkCellDef="let p" class="numeric">{{ p.mrn }}</td>
  </ng-container>
  <ng-container cdkColumnDef="ward">
    <th cdk-header-cell *cdkHeaderCellDef cpuiSortHeader="ward">Ward</th>
    <td cdk-cell *cdkCellDef="let p">{{ p.ward }}</td>
  </ng-container>
  <ng-container cdkColumnDef="age">
    <th cdk-header-cell *cdkHeaderCellDef cpuiSortHeader="age">Age</th>
    <td cdk-cell *cdkCellDef="let p" class="numeric">{{ p.age }}</td>
  </ng-container>
`;

const meta: Meta<CpuiColumnView<Patient>> = {
  title: 'Lists/Column view',
  component: CpuiColumnView,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        CdkTableModule,
        ScrollingModule,
        CpuiColumnView,
        CpuiColumnViewColumns,
        CpuiColumnViewScroll,
        CpuiColumnViewRow,
        CpuiSortHeader,
        CpuiColumnHeader,
        CpuiTreeExpander,
        CpuiButton,
        CpuiIcon,
        CpuiEditableLabel,
        CpuiScrolledWindow,
        CpuiContextMenu,
        CpuiPopoverMenu,
        CpuiMenuSection,
        CpuiMenuItem,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `commonpoint-health-coreui/column-view`. `table[cpui-column-view]` (GtkColumnView) is a CDK table: ' +
          'use `cdkColumnDef`, `cdk-header-cell`, `cdk-cell`, `cdk-header-row` (sticky) and `cdk-row`. Read-only ' +
          'tables are native tables. `selectionMode` (single / multiple, `[(selection)]`), `activatableRows` ' +
          '(`rowActivated` on Enter or double click; `singleClickActivate`: a click, and hover selects) or `tree` make a treegrid of focusable rows; put `[cpuiRow]="value"` on the data row. ' +
          '`th[cpuiSortHeader]="column"` sorts (`[(sortColumn)]`, `[(sortDirection)]`, `sortChange`; the app ' +
          'sorts its data). `cpui-tree-expander` with `cpuiRowLevel` / `cpuiRowExpandable` / `[(cpuiRowExpanded)]` ' +
          'for trees. Variants: `dataTable`, `showColumnSeparators`, `showRowSeparators`. Decision 0040: ' +
          '`reorderableRows` (drag, Ctrl+Shift+Up / Down / Home / End, `moveRow()`; `rowReordered`), ' +
          '`reorderableColumns` with `th[cpuiColumnHeader]` (drag the header, Ctrl+Shift+Left / Right, ' +
          '`moveColumn()`; `columnsReordered` with the new `order`), `resizable` / `[(width)]` on a header (a grip: ' +
          'drag, Left / Right, Home, End or double click for the natural width). `cpui-editable-label` in cells: ' +
          'F2 edits the row\'s first one, Escape goes back to the row. In a scroll container the sticky header ' +
          'shades the rows scrolled under it. Phase 2a (decision 0066): sticky columns with `cdkColumnDef sticky` / ' +
          '`stickyEnd`; `[(hiddenColumns)]` with `visibleColumns(cols)` in the row definitions and the ' +
          '`cpui-column-view-columns` menu (the first column always stays); virtual scrolling in ' +
          '`cdk-virtual-scroll-viewport cpuiColumnViewScroll` (rows measured, `aria-rowcount` / `aria-rowindex`, ' +
          'keys move by the data); `loading` shows placeholder rows (`loadingRows`, default 5) and makes the table busy. ' +
          'Harnesses: `commonpoint-health-coreui/column-view/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<CpuiColumnView<Patient>>;

export const ReadOnly: Story = {
  render: () => ({
    props: { sortColumn: 'name', sortDirection: 'ascending', sorted, cols: ['name', 'mrn', 'ward', 'age'] },
    template: `
      <div class="background" style="padding: 16px">
        <table cpui-column-view showColumnSeparators [dataSource]="sorted(sortColumn, sortDirection)"
               [(sortColumn)]="sortColumn" [(sortDirection)]="sortDirection" aria-label="Patients">
          ${COLUMNS}
          <tr cdk-header-row *cdkHeaderRowDef="cols; sticky: true"></tr>
          <tr cdk-row *cdkRowDef="let p; columns: cols"></tr>
        </table>
      </div>`,
  }),
};

export const Selection: Story = {
  render: () => ({
    props: { patients: PATIENTS, cols: ['name', 'mrn', 'ward', 'age'], selection: [PATIENTS[2]], multi: [PATIENTS[0], PATIENTS[1]] },
    template: `
      <div class="background" style="padding: 16px; display: grid; gap: 24px">
        <table cpui-column-view selectionMode="single" [dataSource]="patients" [(selection)]="selection" aria-label="Single selection">
          ${COLUMNS}
          <tr cdk-header-row *cdkHeaderRowDef="cols"></tr>
          <tr cdk-row *cdkRowDef="let p; columns: cols" [cpuiRow]="p"></tr>
        </table>
        <table cpui-column-view selectionMode="multiple" dataTable showRowSeparators [dataSource]="patients"
               [(selection)]="multi" aria-label="Multiple selection, data table">
          ${COLUMNS}
          <tr cdk-header-row *cdkHeaderRowDef="cols"></tr>
          <tr cdk-row *cdkRowDef="let p; columns: cols" [cpuiRow]="p"></tr>
        </table>
      </div>`,
  }),
};

interface OrderNode {
  name: string;
  status: string;
  level: number;
  children?: OrderNode[];
}

const ORDERS: OrderNode[] = [
  {
    name: 'Sepsis bundle',
    status: 'In progress',
    level: 1,
    children: [
      { name: 'Lactate', status: 'Resulted', level: 2 },
      { name: 'Blood cultures × 2', status: 'Collected', level: 2 },
      {
        name: 'Antibiotics',
        status: 'Ordered',
        level: 2,
        children: [{ name: 'Piperacillin-tazobactam 4.5 g IV', status: 'Ordered', level: 3 }],
      },
    ],
  },
  { name: 'Chest X-ray', status: 'Scheduled', level: 1 },
];

export const Tree: Story = {
  render: () => {
    const open = new Set<OrderNode>([ORDERS[0]!, ORDERS[0]!.children![2]!]);
    const flatten = (nodes: OrderNode[]): OrderNode[] =>
      nodes.flatMap((n) => [n, ...(open.has(n) && n.children ? flatten(n.children) : [])]);
    return {
      props: {
        open,
        rows: flatten(ORDERS),
        setOpen(node: OrderNode, value: boolean) {
          if (value) open.add(node);
          else open.delete(node);
          this['rows'] = flatten(ORDERS);
        },
      },
      template: `
        <div class="background" style="padding: 16px">
          <table cpui-column-view tree selectionMode="single" [dataSource]="rows" aria-label="Orders">
            <ng-container cdkColumnDef="name">
              <th cdk-header-cell *cdkHeaderCellDef>Order</th>
              <td cdk-cell *cdkCellDef="let n"><cpui-tree-expander>{{ n.name }}</cpui-tree-expander></td>
            </ng-container>
            <ng-container cdkColumnDef="status">
              <th cdk-header-cell *cdkHeaderCellDef>Status</th>
              <td cdk-cell *cdkCellDef="let n">{{ n.status }}</td>
            </ng-container>
            <tr cdk-header-row *cdkHeaderRowDef="['name', 'status']"></tr>
            <tr cdk-row *cdkRowDef="let n; columns: ['name', 'status']" [cpuiRow]="n" [cpuiRowLevel]="n.level"
                [cpuiRowExpandable]="!!n.children" [cpuiRowExpanded]="open.has(n)"
                (cpuiRowExpandedChange)="setOpen(n, $event)"></tr>
          </table>
        </div>`,
    };
  },
};

const moved = <T>(items: readonly T[], event: ColumnViewRowReorder): T[] => {
  const next = items.filter((item) => item !== event.value);
  next.splice(event.index, 0, event.value as T);
  return next;
};

/** Drag a row, or press Ctrl+Shift+Up / Down on it (decision 0040). The app applies `rowReordered`. */
export const ReorderRows: Story = {
  name: 'Reorder rows',
  render: () => ({
    props: { patients: PATIENTS, cols: ['name', 'mrn', 'ward'], selection: [], moved },
    template: `
      <div class="background" style="padding: 16px">
        <table cpui-column-view selectionMode="single" reorderableRows [dataSource]="patients" [(selection)]="selection"
               (rowReordered)="patients = moved(patients, $event)" aria-label="Triage order">
          ${COLUMNS}
          <tr cdk-header-row *cdkHeaderRowDef="cols"></tr>
          <tr cdk-row *cdkRowDef="let p; columns: cols" [cpuiRow]="p"></tr>
        </table>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const names = () => [...canvasElement.querySelectorAll('tbody > tr > td:first-child')].map((c) => c.textContent?.trim());
    canvasElement.querySelector<HTMLElement>('tbody > tr')!.focus();
    await userEvent.keyboard('{Control>}{Shift>}{ArrowDown}{/Shift}{/Control}');
    await waitFor(() => expect(names().slice(0, 2)).toEqual(['Lindqvist, Sven', 'Okafor, Imani']));
    await waitFor(() => expect(document.activeElement?.textContent).toContain('Okafor'));
    await userEvent.keyboard('{Control>}{Shift>}{ArrowUp}{/Shift}{/Control}');
    await waitFor(() => expect(names()[0]).toBe('Okafor, Imani'));
  },
};

/**
 * Drag a header to move its column, or press Ctrl+Shift+Left / Right on it; drag the grip at a header's end,
 * or focus it and press Left / Right, to resize. The header menu (right click, Shift+F10) does both without dragging.
 */
export const ReorderAndResizeColumns: Story = {
  name: 'Reorder and resize columns',
  render: () => ({
    props: {
      patients: PATIENTS,
      cols: ['name', 'mrn', 'ward', 'age'],
      widths: { name: null, mrn: null, ward: null, age: null } as Record<string, number | null>,
      current: null as string | null,
      setWidth(widths: Record<string, number | null>, column: string, width: number | null) {
        return { ...widths, [column]: width };
      },
      narrower: (width: number | null) => Math.max(40, (width ?? 120) - 40),
    },
    template: `
      <div class="background" style="padding: 16px">
        <table #table="cpuiColumnView" cpui-column-view showColumnSeparators reorderableColumns [dataSource]="patients"
               (columnsReordered)="cols = $event.order" aria-label="Patients">
          @for (column of ['name', 'mrn', 'ward', 'age']; track column) {
            <ng-container [cdkColumnDef]="column">
              <th cdk-header-cell *cdkHeaderCellDef cpuiColumnHeader resizable [width]="widths[column]"
                  (widthChange)="widths = setWidth(widths, column, $event)"
                  [cpuiContextMenu]="headerMenu" [cpuiContextMenuContext]="column" (menuOpened)="current = column">
                {{ column === 'mrn' ? 'MRN' : column[0].toUpperCase() + column.slice(1) }}
              </th>
              <td cdk-cell *cdkCellDef="let p" [class.numeric]="column === 'mrn' || column === 'age'">{{ p[column] }}</td>
            </ng-container>
          }
          <tr cdk-header-row *cdkHeaderRowDef="cols"></tr>
          <tr cdk-row *cdkRowDef="let p; columns: cols"></tr>
        </table>
        <cpui-popover-menu #headerMenu aria-label="Column">
          <cpui-menu-section>
            <button cpui-menu-item (activated)="table.moveColumn(current!, cols.indexOf(current!) - 1)">Move Left</button>
            <button cpui-menu-item (activated)="table.moveColumn(current!, cols.indexOf(current!) + 1)">Move Right</button>
          </cpui-menu-section>
          <cpui-menu-section>
            <button cpui-menu-item (activated)="widths = setWidth(widths, current!, (widths[current!] ?? 120) + 40)">Wider</button>
            <button cpui-menu-item (activated)="widths = setWidth(widths, current!, narrower(widths[current!]))">Narrower</button>
            <button cpui-menu-item (activated)="widths = setWidth(widths, current!, null)">Natural Width</button>
          </cpui-menu-section>
        </cpui-popover-menu>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const headers = () => [...canvasElement.querySelectorAll('thead th')].map((h) => h.textContent?.trim());
    const first = canvasElement.querySelector<HTMLElement>('thead th')!;
    first.focus();
    // Toward the end: Right in LTR, Left in RTL (mirrored, as GTK does).
    const toEnd = getComputedStyle(first).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    await userEvent.keyboard(`{Control>}{Shift>}{${toEnd}}{/Shift}{/Control}`);
    await waitFor(() => expect(headers().slice(0, 2)).toEqual(['MRN', 'Name']));
    const grip = canvasElement.querySelector<HTMLElement>('thead th .cpui-column-resize-handle')!;
    grip.focus();
    await userEvent.keyboard('{Home}');
    await waitFor(() => expect(grip.getAttribute('aria-valuenow')).toBe('40'));
    await userEvent.keyboard('{End}');
  },
};

/** Cells with editable labels (GtkEditableLabel in a column view): click or F2 on the row edits; Enter saves. */
export const EditableCells: Story = {
  name: 'Editable cells',
  render: () => ({
    props: { patients: PATIENTS.map((p) => ({ ...p })), selection: [] },
    template: `
      <div class="background" style="padding: 16px">
        <table cpui-column-view selectionMode="single" [dataSource]="patients" [(selection)]="selection" aria-label="Bed board">
          <ng-container cdkColumnDef="name">
            <th cdk-header-cell *cdkHeaderCellDef>Name</th>
            <td cdk-cell *cdkCellDef="let p">{{ p.name }}</td>
          </ng-container>
          <ng-container cdkColumnDef="ward">
            <th cdk-header-cell *cdkHeaderCellDef>Ward</th>
            <td cdk-cell *cdkCellDef="let p"><cpui-editable-label label="Ward" [(text)]="p.ward" /></td>
          </ng-container>
          <tr cdk-header-row *cdkHeaderRowDef="['name', 'ward']"></tr>
          <tr cdk-row *cdkRowDef="let p; columns: ['name', 'ward']" [cpuiRow]="p"></tr>
        </table>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    canvasElement.querySelector<HTMLElement>('tbody > tr')!.focus();
    await userEvent.keyboard('{F2}');
    await waitFor(() => expect(canvasElement.querySelector('.cpui-editable-label.editing')).not.toBeNull());
    await userEvent.keyboard('{Escape}');
  },
};

const MANY = Array.from({ length: 40 }, (_, i) => ({
  ...PATIENTS[i % PATIENTS.length]!,
  mrn: `00${String(10 + i).padStart(2, '0')}-${String(1000 + i * 37).slice(0, 4)}`,
}));

/** A sticky header in a scroll container: rows scrolled under it are shaded (libadwaita's undershoot). */
export const Scrolling: Story = {
  render: () => ({
    props: { patients: MANY, cols: ['name', 'mrn', 'ward', 'age'] },
    template: `
      <div class="background" style="padding: 16px">
        <div cpuiScrolledWindow class="card" style="block-size: 260px">
          <table cpui-column-view [dataSource]="patients" aria-label="Census">
            ${COLUMNS}
            <tr cdk-header-row *cdkHeaderRowDef="cols; sticky: true"></tr>
            <tr cdk-row *cdkRowDef="let p; columns: cols"></tr>
          </table>
        </div>
      </div>`,
  }),
};
// Phase 2a (decision 0066, mockup `column-view`)

interface Appointment {
  name: string;
  mrn: string;
  born: string;
  pcp: string;
  next: string;
  status: string;
}

const APPOINTMENTS: Appointment[] = [
  ['Alvarez, Rosa', '100482', '1961-03-02', 'Dr. Kim', 'Dec 2, 9:20', 'Checked in'],
  ['Nguyen, Thanh', '100517', '1978-07-19', 'Dr. Patel', 'Dec 4, 13:40', 'Scheduled'],
  ['Okafor, Chidi', '100533', '1990-11-30', 'Dr. Kim', 'Dec 5, 8:00', 'Scheduled'],
  ['Larsen, Ingrid', '100560', '1949-01-14', 'Dr. Osei', 'Dec 9, 10:10', 'Needs referral'],
  ['Haddad, Omar', '100602', '1983-05-22', 'Dr. Patel', 'Dec 11, 15:30', 'Scheduled'],
  ['Brooks, Dana', '100611', '1972-09-08', 'Dr. Osei', 'Dec 12, 11:00', 'Checked in'],
  ['Tanaka, Yui', '100648', '1999-02-27', 'Dr. Kim', 'Dec 15, 9:50', 'Scheduled'],
  ['Moreau, Luc', '100671', '1958-12-01', 'Dr. Reyes', 'Dec 16, 14:20', 'Scheduled'],
  ['Kowalski, Ana', '100690', '1966-04-11', 'Dr. Reyes', 'Dec 18, 8:40', 'Scheduled'],
].map(([name, mrn, born, pcp, next, status]) => ({ name: name!, mrn: mrn!, born: born!, pcp: pcp!, next: next!, status: status! }));

const APPOINTMENT_COLUMNS = [
  { id: 'name', title: 'Patient' },
  { id: 'mrn', title: 'MRN' },
  { id: 'born', title: 'Date of birth' },
  { id: 'pcp', title: 'PCP' },
  { id: 'next', title: 'Next appointment' },
  { id: 'status', title: 'Status' },
];

const APPOINTMENT_CELLS = APPOINTMENT_COLUMNS.map(
  (c, i) => `
  <ng-container cdkColumnDef="${c.id}"${i === 0 ? ' sticky' : ''}>
    <th cdk-header-cell *cdkHeaderCellDef>${c.title}</th>
    <td cdk-cell *cdkCellDef="let p"${c.id === 'mrn' ? ' class="numeric"' : ''}>{{ p.${c.id} }}</td>
  </ng-container>`,
).join('');

const GIVEN = ['Rosa', 'Thanh', 'Chidi', 'Ingrid', 'Omar', 'Dana', 'Yui', 'Luc', 'Ana', 'Priya', 'Sara', 'Diego', 'Min', 'Kofi', 'Elena', 'Ravi'];
const FAMILY = ['Alvarez', 'Nguyen', 'Okafor', 'Larsen', 'Haddad', 'Brooks', 'Tanaka', 'Moreau', 'Kowalski', 'Singh', 'Ahmed', 'Garcia', 'Kim', 'Osei', 'Reyes', 'Patel'];
const STATUSES = ['Scheduled', 'Checked in', 'Needs referral', 'Discharged'];
const DOCTORS = ['Dr. Kim', 'Dr. Patel', 'Dr. Osei', 'Dr. Reyes'];
/** Ten thousand rows for virtual scrolling. */
const CENSUS: Appointment[] = Array.from({ length: 10_000 }, (_, i) => ({
  name: `${FAMILY[i % 16]}, ${GIVEN[(i * 7) % 16]}`,
  mrn: String(100000 + i * 3),
  born: `${1940 + (i % 60)}-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + (i % 28)).padStart(2, '0')}`,
  pcp: DOCTORS[i % 4]!,
  next: '',
  status: STATUSES[(i * 3) % 4]!,
}));

/**
 * The header row and the patient column stay put while the table scrolls both ways (CDK `sticky` on the
 * header row and on the column). The Columns menu hides columns (`[(hiddenColumns)]`); the first can't be
 * hidden. PCP starts hidden.
 */
export const StickyAndHiddenColumns: Story = {
  render: () => ({
    props: { rows: APPOINTMENTS, cols: APPOINTMENT_COLUMNS.map((c) => c.id), options: APPOINTMENT_COLUMNS, hidden: ['pcp'] },
    template: `
      <div class="background" style="padding: 16px; display: grid; gap: 8px">
        <cpui-column-view-columns [for]="view" [columns]="options" style="justify-self: end" />
        <!-- A read-only table has no focusable rows: the scroller takes focus so the keyboard can scroll it. -->
        <div cpuiScrolledWindow class="card" style="block-size: 260px" tabindex="0" role="region" aria-label="Appointments, scrollable">
          <table cpui-column-view #view="cpuiColumnView" [dataSource]="rows" [(hiddenColumns)]="hidden"
                 aria-label="Appointments" style="min-inline-size: 760px">
            ${APPOINTMENT_CELLS}
            <tr cdk-header-row *cdkHeaderRowDef="view.visibleColumns(cols); sticky: true"></tr>
            <tr cdk-row *cdkRowDef="let p; columns: view.visibleColumns(cols)"></tr>
          </table>
        </div>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const headers = () => [...canvasElement.querySelectorAll('thead th')].map((th) => th.textContent?.trim());
    expect(headers()).toEqual(['Patient', 'MRN', 'Date of birth', 'Next appointment', 'Status']);
    expect(canvasElement.querySelector('tbody td')!.classList).toContain('cdk-table-sticky');
  },
};

/** Ten thousand rows; only the rows in view, plus a small buffer, are in the page (`cpuiColumnViewScroll`). */
export const VirtualScrolling: Story = {
  render: () => ({
    props: { rows: CENSUS, cols: ['name', 'mrn', 'born', 'pcp', 'status'] },
    template: `
      <div class="background" style="padding: 16px">
        <cdk-virtual-scroll-viewport cpuiColumnViewScroll class="card" style="block-size: 320px">
          <table cpui-column-view selectionMode="single" [dataSource]="rows" aria-label="Census">
            ${APPOINTMENT_CELLS}
            <tr cdk-header-row *cdkHeaderRowDef="cols; sticky: true"></tr>
            <tr cdk-row *cdkRowDef="let p; columns: cols" [cpuiRow]="p"></tr>
          </table>
        </cdk-virtual-scroll-viewport>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const table = canvasElement.querySelector('table')!;
    await waitFor(() => expect(table.getAttribute('aria-rowcount')).toBe('10001'));
    expect(canvasElement.querySelectorAll('tbody > tr').length).toBeLessThan(100);
    await document.fonts.ready;
    const first = await waitFor(() => {
      const row = canvasElement.querySelector<HTMLElement>('tbody > tr[tabindex="0"]');
      expect(row).not.toBeNull();
      return row!;
    });
    first.focus();
    await userEvent.keyboard('{End}');
    await waitFor(() => expect(document.activeElement?.getAttribute('aria-rowindex')).toBe('10001'), { timeout: 3000 });
    await userEvent.keyboard('{Home}');
    await waitFor(() => expect(document.activeElement?.getAttribute('aria-rowindex')).toBe('2'), { timeout: 3000 });
  },
};

/** `loading`: placeholder rows under the real headers; the table is busy. */
export const Loading: Story = {
  render: () => ({
    props: { rows: [], cols: ['name', 'mrn', 'born', 'status'] },
    template: `
      <div class="background" style="padding: 16px">
        <table cpui-column-view class="card" [dataSource]="rows" loading aria-label="Appointments">
          ${APPOINTMENT_CELLS}
          <tr cdk-header-row *cdkHeaderRowDef="cols"></tr>
          <tr cdk-row *cdkRowDef="let p; columns: cols"></tr>
        </table>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    expect(canvasElement.querySelector('table')!.getAttribute('aria-busy')).toBe('true');
    await waitFor(() => expect(canvasElement.querySelectorAll('tr.cpui-column-view-placeholder').length).toBe(5));
  },
};
