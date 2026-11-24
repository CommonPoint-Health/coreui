// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { CdkTableModule } from '@angular/cdk/table';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwEditableLabel } from 'adwaita-clinical/entry';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwScrolledWindow } from 'adwaita-clinical/layout';
import { AdwContextMenu, AdwMenuItem, AdwMenuSection, AdwPopoverMenu } from 'adwaita-clinical/menu';
import { AdwColumnHeader } from './column-header';
import { AdwColumnView, type ColumnViewRowReorder } from './column-view';
import { AdwColumnViewRow } from './row';
import { AdwSortHeader } from './sort-header';
import { AdwTreeExpander } from './tree-expander';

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
    <th cdk-header-cell *cdkHeaderCellDef adwSortHeader="name">Name</th>
    <td cdk-cell *cdkCellDef="let p">{{ p.name }}</td>
  </ng-container>
  <ng-container cdkColumnDef="mrn">
    <th cdk-header-cell *cdkHeaderCellDef>MRN</th>
    <td cdk-cell *cdkCellDef="let p" class="numeric">{{ p.mrn }}</td>
  </ng-container>
  <ng-container cdkColumnDef="ward">
    <th cdk-header-cell *cdkHeaderCellDef adwSortHeader="ward">Ward</th>
    <td cdk-cell *cdkCellDef="let p">{{ p.ward }}</td>
  </ng-container>
  <ng-container cdkColumnDef="age">
    <th cdk-header-cell *cdkHeaderCellDef adwSortHeader="age">Age</th>
    <td cdk-cell *cdkCellDef="let p" class="numeric">{{ p.age }}</td>
  </ng-container>
`;

const meta: Meta<AdwColumnView<Patient>> = {
  title: 'Lists/Column view',
  component: AdwColumnView,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        CdkTableModule,
        AdwColumnView,
        AdwColumnViewRow,
        AdwSortHeader,
        AdwColumnHeader,
        AdwTreeExpander,
        AdwButton,
        AdwIcon,
        AdwEditableLabel,
        AdwScrolledWindow,
        AdwContextMenu,
        AdwPopoverMenu,
        AdwMenuSection,
        AdwMenuItem,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/column-view`. `table[adw-column-view]` (GtkColumnView) is a CDK table: ' +
          'use `cdkColumnDef`, `cdk-header-cell`, `cdk-cell`, `cdk-header-row` (sticky) and `cdk-row`. Read-only ' +
          'tables are native tables. `selectionMode` (single / multiple, `[(selection)]`), `activatableRows` ' +
          '(`rowActivated` on Enter or double click; `singleClickActivate`: a click, and hover selects) or `tree` make a treegrid of focusable rows; put `[adwRow]="value"` on the data row. ' +
          '`th[adwSortHeader]="column"` sorts (`[(sortColumn)]`, `[(sortDirection)]`, `sortChange`; the app ' +
          'sorts its data). `adw-tree-expander` with `adwRowLevel` / `adwRowExpandable` / `[(adwRowExpanded)]` ' +
          'for trees. Variants: `dataTable`, `showColumnSeparators`, `showRowSeparators`. Decision 0040: ' +
          '`reorderableRows` (drag, Ctrl+Shift+Up / Down / Home / End, `moveRow()`; `rowReordered`), ' +
          '`reorderableColumns` with `th[adwColumnHeader]` (drag the header, Ctrl+Shift+Left / Right, ' +
          '`moveColumn()`; `columnsReordered` with the new `order`), `resizable` / `[(width)]` on a header (a grip: ' +
          'drag, Left / Right, Home, End or double click for the natural width). `adw-editable-label` in cells: ' +
          'F2 edits the row\'s first one, Escape goes back to the row. In a scroll container the sticky header ' +
          'shades the rows scrolled under it. ' +
          'Harnesses: `adwaita-clinical/column-view/testing`.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<AdwColumnView<Patient>>;

export const ReadOnly: Story = {
  render: () => ({
    props: { sortColumn: 'name', sortDirection: 'ascending', sorted, cols: ['name', 'mrn', 'ward', 'age'] },
    template: `
      <div class="background" style="padding: 16px">
        <table adw-column-view showColumnSeparators [dataSource]="sorted(sortColumn, sortDirection)"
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
        <table adw-column-view selectionMode="single" [dataSource]="patients" [(selection)]="selection" aria-label="Single selection">
          ${COLUMNS}
          <tr cdk-header-row *cdkHeaderRowDef="cols"></tr>
          <tr cdk-row *cdkRowDef="let p; columns: cols" [adwRow]="p"></tr>
        </table>
        <table adw-column-view selectionMode="multiple" dataTable showRowSeparators [dataSource]="patients"
               [(selection)]="multi" aria-label="Multiple selection, data table">
          ${COLUMNS}
          <tr cdk-header-row *cdkHeaderRowDef="cols"></tr>
          <tr cdk-row *cdkRowDef="let p; columns: cols" [adwRow]="p"></tr>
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
          <table adw-column-view tree selectionMode="single" [dataSource]="rows" aria-label="Orders">
            <ng-container cdkColumnDef="name">
              <th cdk-header-cell *cdkHeaderCellDef>Order</th>
              <td cdk-cell *cdkCellDef="let n"><adw-tree-expander>{{ n.name }}</adw-tree-expander></td>
            </ng-container>
            <ng-container cdkColumnDef="status">
              <th cdk-header-cell *cdkHeaderCellDef>Status</th>
              <td cdk-cell *cdkCellDef="let n">{{ n.status }}</td>
            </ng-container>
            <tr cdk-header-row *cdkHeaderRowDef="['name', 'status']"></tr>
            <tr cdk-row *cdkRowDef="let n; columns: ['name', 'status']" [adwRow]="n" [adwRowLevel]="n.level"
                [adwRowExpandable]="!!n.children" [adwRowExpanded]="open.has(n)"
                (adwRowExpandedChange)="setOpen(n, $event)"></tr>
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
        <table adw-column-view selectionMode="single" reorderableRows [dataSource]="patients" [(selection)]="selection"
               (rowReordered)="patients = moved(patients, $event)" aria-label="Triage order">
          ${COLUMNS}
          <tr cdk-header-row *cdkHeaderRowDef="cols"></tr>
          <tr cdk-row *cdkRowDef="let p; columns: cols" [adwRow]="p"></tr>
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
        <table #table="adwColumnView" adw-column-view showColumnSeparators reorderableColumns [dataSource]="patients"
               (columnsReordered)="cols = $event.order" aria-label="Patients">
          @for (column of ['name', 'mrn', 'ward', 'age']; track column) {
            <ng-container [cdkColumnDef]="column">
              <th cdk-header-cell *cdkHeaderCellDef adwColumnHeader resizable [width]="widths[column]"
                  (widthChange)="widths = setWidth(widths, column, $event)"
                  [adwContextMenu]="headerMenu" [adwContextMenuContext]="column" (menuOpened)="current = column">
                {{ column === 'mrn' ? 'MRN' : column[0].toUpperCase() + column.slice(1) }}
              </th>
              <td cdk-cell *cdkCellDef="let p" [class.numeric]="column === 'mrn' || column === 'age'">{{ p[column] }}</td>
            </ng-container>
          }
          <tr cdk-header-row *cdkHeaderRowDef="cols"></tr>
          <tr cdk-row *cdkRowDef="let p; columns: cols"></tr>
        </table>
        <adw-popover-menu #headerMenu aria-label="Column">
          <adw-menu-section>
            <button adw-menu-item (activated)="table.moveColumn(current!, cols.indexOf(current!) - 1)">Move Left</button>
            <button adw-menu-item (activated)="table.moveColumn(current!, cols.indexOf(current!) + 1)">Move Right</button>
          </adw-menu-section>
          <adw-menu-section>
            <button adw-menu-item (activated)="widths = setWidth(widths, current!, (widths[current!] ?? 120) + 40)">Wider</button>
            <button adw-menu-item (activated)="widths = setWidth(widths, current!, narrower(widths[current!]))">Narrower</button>
            <button adw-menu-item (activated)="widths = setWidth(widths, current!, null)">Natural Width</button>
          </adw-menu-section>
        </adw-popover-menu>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const headers = () => [...canvasElement.querySelectorAll('thead th')].map((h) => h.textContent?.trim());
    canvasElement.querySelector<HTMLElement>('thead th')!.focus();
    await userEvent.keyboard('{Control>}{Shift>}{ArrowRight}{/Shift}{/Control}');
    await waitFor(() => expect(headers().slice(0, 2)).toEqual(['MRN', 'Name']));
    const grip = canvasElement.querySelector<HTMLElement>('thead th .adw-column-resize-handle')!;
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
        <table adw-column-view selectionMode="single" [dataSource]="patients" [(selection)]="selection" aria-label="Bed board">
          <ng-container cdkColumnDef="name">
            <th cdk-header-cell *cdkHeaderCellDef>Name</th>
            <td cdk-cell *cdkCellDef="let p">{{ p.name }}</td>
          </ng-container>
          <ng-container cdkColumnDef="ward">
            <th cdk-header-cell *cdkHeaderCellDef>Ward</th>
            <td cdk-cell *cdkCellDef="let p"><adw-editable-label label="Ward" [(text)]="p.ward" /></td>
          </ng-container>
          <tr cdk-header-row *cdkHeaderRowDef="['name', 'ward']"></tr>
          <tr cdk-row *cdkRowDef="let p; columns: ['name', 'ward']" [adwRow]="p"></tr>
        </table>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    canvasElement.querySelector<HTMLElement>('tbody > tr')!.focus();
    await userEvent.keyboard('{F2}');
    await waitFor(() => expect(canvasElement.querySelector('.adw-editable-label.editing')).not.toBeNull());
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
        <div adwScrolledWindow class="card" style="block-size: 260px">
          <table adw-column-view [dataSource]="patients" aria-label="Census">
            ${COLUMNS}
            <tr cdk-header-row *cdkHeaderRowDef="cols; sticky: true"></tr>
            <tr cdk-row *cdkRowDef="let p; columns: cols"></tr>
          </table>
        </div>
      </div>`,
  }),
};