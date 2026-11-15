// SPDX-License-Identifier: LGPL-3.0-or-later
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { moduleMetadata } from '@storybook/angular-vite';
import { CdkTableModule } from '@angular/cdk/table';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwColumnView } from './column-view';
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
      imports: [CdkTableModule, AdwColumnView, AdwColumnViewRow, AdwSortHeader, AdwTreeExpander, AdwButton, AdwIcon],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Import from `adwaita-clinical/column-view`. `table[adw-column-view]` (GtkColumnView) is a CDK table: ' +
          'use `cdkColumnDef`, `cdk-header-cell`, `cdk-cell`, `cdk-header-row` (sticky) and `cdk-row`. Read-only ' +
          'tables are native tables. `selectionMode` (single / multiple, `[(selection)]`), `activatableRows` ' +
          '(`rowActivated`) or `tree` make a treegrid of focusable rows; put `[adwRow]="value"` on the data row. ' +
          '`th[adwSortHeader]="column"` sorts (`[(sortColumn)]`, `[(sortDirection)]`, `sortChange`; the app ' +
          'sorts its data). `adw-tree-expander` with `adwRowLevel` / `adwRowExpandable` / `[(adwRowExpanded)]` ' +
          'for trees. Variants: `dataTable`, `showColumnSeparators`, `showRowSeparators`. ' +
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
