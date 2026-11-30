// SPDX-License-Identifier: LGPL-3.0-or-later
import { CdkTableModule } from '@angular/cdk/table';
import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  CpuiColumnHeader,
  CpuiColumnView,
  CpuiColumnViewColumns,
  CpuiColumnViewRow,
  CpuiSortHeader,
  CpuiTreeExpander,
  type ColumnViewColumnOption,
  type ColumnViewRowReorder,
  type SortDirection,
} from 'commonpoint-health-coreui/column-view';
import { CpuiEditableLabel } from 'commonpoint-health-coreui/entry';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiGridView, CpuiGridViewItem } from 'commonpoint-health-coreui/layout';
import { CpuiPaginator } from 'commonpoint-health-coreui/paginator';
import { CpuiSwitch } from 'commonpoint-health-coreui/switch';
import { CpuiToggle, CpuiToggleGroup } from 'commonpoint-health-coreui/toggle-group';

interface Patient {
  name: string;
  mrn: string;
  ward: string;
  age: number;
}

interface OrderNode {
  name: string;
  status: string;
  level: number;
  children?: OrderNode[];
}

interface Bed {
  label: string;
  patient: string | null;
}

const PATIENTS: Patient[] = [
  { name: 'Ada Lovelace', mrn: '1001', ward: '4B', age: 36 },
  { name: 'Ben Franklin', mrn: '1002', ward: '2A', age: 84 },
  { name: 'Carmen Ruiz', mrn: '1003', ward: '4A', age: 52 },
  { name: 'Dmitri Volkov', mrn: '1004', ward: 'ICU', age: 67 },
  { name: 'Emeka Obi', mrn: '1005', ward: '4B', age: 29 },
  { name: 'Fatima Khan', mrn: '1006', ward: '2B', age: 45 },
];

const ORDERS: OrderNode[] = [
  {
    name: 'Sepsis bundle', status: 'Active', level: 1,
    children: [
      { name: 'Blood cultures', status: 'Collected', level: 2 },
      { name: 'Lactate', status: 'Resulted', level: 2 },
      {
        name: 'Antibiotics', status: 'Active', level: 2,
        children: [
          { name: 'Piperacillin-tazobactam', status: 'Given', level: 3 },
          { name: 'Vancomycin', status: 'Due 14:00', level: 3 },
        ],
      },
    ],
  },
  { name: 'Chest X-ray', status: 'Scheduled', level: 1 },
];

const BEDS: Bed[] = Array.from({ length: 600 }, (_, i) => ({
  label: `Bed ${i + 1}`,
  patient: i % 3 === 0 ? null : PATIENTS[i % PATIENTS.length]!.name,
}));

@Component({
  selector: 'demo-data-page',
  imports: [
    CpuiColumnHeader,
    CpuiColumnView,
    CpuiColumnViewColumns,
    CpuiColumnViewRow,
    CpuiEditableLabel,
    CpuiGridView,
    CpuiGridViewItem,
    CpuiIcon,
    CpuiPaginator,
    CpuiSortHeader,
    CpuiSwitch,
    CpuiToggle,
    CpuiToggleGroup,
    CpuiTreeExpander,
    CdkTableModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="demo-page">
      <section class="demo-section" aria-labelledby="dt-sort">
        <h2 class="title-4" id="dt-sort">Sortable, selectable column view</h2>
        <p class="dimmed">
          Click a header to sort; arrow keys move between rows; Enter or double click activates; Ctrl+Shift+Up/Down
          moves a row. F2 edits the name.
        </p>
        <div class="demo-row">
          <span id="dt-mode">Selection</span>
          <cpui-toggle-group aria-labelledby="dt-mode" [(active)]="mode">
            <button cpui-toggle name="single">Single</button>
            <button cpui-toggle name="multiple">Multiple</button>
          </cpui-toggle-group>
          <span id="dt-loading">Loading</span>
          <button cpui-switch aria-labelledby="dt-loading" [(active)]="loading"></button>
          <cpui-column-view-columns class="demo-push" [for]="sortView" [columns]="columnOptions" />
        </div>
        <div class="demo-scroll">
          <table cpui-column-view #sortView="cpuiColumnView" showColumnSeparators showRowSeparators reorderableRows activatableRows
                 [loading]="loading()" [loadingRows]="4" [(hiddenColumns)]="hidden"
                 [selectionMode]="mode() === 'multiple' ? 'multiple' : 'single'"
                 [dataSource]="sorted()" [(selection)]="selection"
                 [(sortColumn)]="sortColumn" [(sortDirection)]="sortDirection"
                 (rowReordered)="reorder($event)"
                 aria-label="Patients">
            <ng-container cdkColumnDef="name">
              <th cdk-header-cell *cdkHeaderCellDef cpuiSortHeader="name" cpuiColumnHeader resizable>Name</th>
              <td cdk-cell *cdkCellDef="let p">
                <cpui-editable-label label="Name" [text]="p.name" (changed)="rename(p, $event)" />
              </td>
            </ng-container>
            <ng-container cdkColumnDef="mrn">
              <th cdk-header-cell *cdkHeaderCellDef cpuiColumnHeader>MRN</th>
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
            <tr cdk-header-row *cdkHeaderRowDef="sortView.visibleColumns(columns); sticky: true"></tr>
            <tr cdk-row *cdkRowDef="let p; columns: sortView.visibleColumns(columns)" [cpuiRow]="p"></tr>
          </table>
        </div>
        <p class="dimmed">Selected: {{ selectedNames() || '–' }} · sorted by {{ sortColumn() ?? 'none' }} {{ sortDirection() }} · hidden: {{ hidden().join(', ') || 'none' }}</p>
      </section>

      <section class="demo-section" aria-labelledby="dt-cols">
        <h2 class="title-4" id="dt-cols">Reorderable, resizable columns</h2>
        <p class="dimmed">Drag a header, or focus it and press Ctrl+Shift+Left/Right. Order: {{ columnOrder().join(', ') }}</p>
        <div class="demo-scroll">
          <table cpui-column-view showColumnSeparators reorderableColumns dataTable [dataSource]="pagedPatients()"
                 (columnsReordered)="columnOrder.set([...$event.order])"
                 aria-label="Patients, reorderable columns">
            @for (column of allColumns; track column) {
              <ng-container [cdkColumnDef]="column">
                <th cdk-header-cell *cdkHeaderCellDef cpuiColumnHeader resizable>{{ headers[column] }}</th>
                <td cdk-cell *cdkCellDef="let p" [class.numeric]="column === 'mrn' || column === 'age'">{{ cell(p, column) }}</td>
              </ng-container>
            }
            <tr cdk-header-row *cdkHeaderRowDef="columnOrder()"></tr>
            <tr cdk-row *cdkRowDef="let p; columns: columnOrder()"></tr>
          </table>
        </div>
        <cpui-paginator aria-label="Patients pages" [length]="patients().length" [(page)]="patientPage"
                       [(pageSize)]="patientPageSize" [pageSizeOptions]="[2, 4, 6]" />
      </section>

      <section class="demo-section" aria-labelledby="dt-tree">
        <h2 class="title-4" id="dt-tree">Tree</h2>
        <p class="dimmed">Right expands, Left collapses (mirrored in RTL).</p>
        <table cpui-column-view tree selectionMode="single" [dataSource]="treeRows()" aria-label="Orders">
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
              [cpuiRowExpandable]="!!n.children" [cpuiRowExpanded]="isOpen(n)"
              (cpuiRowExpandedChange)="setOpen(n, $event)"></tr>
        </table>
      </section>

      <section class="demo-section" aria-labelledby="dt-grid">
        <h2 class="title-4" id="dt-grid">Grid view (600 items, virtual scrolling)</h2>
        <p class="dimmed">One tab stop; arrows, Page Up/Down, Ctrl+Home/End. Selected: {{ bedSelection()[0]?.label ?? '–' }}</p>
        <cpui-grid-view class="card demo-grid" [items]="beds" [minColumnWidth]="140" selectionMode="single"
                       [(selection)]="bedSelection"
                       aria-label="Beds">
          <ng-template cpuiGridViewItem let-bed [cpuiGridViewItemOf]="beds">
            <div class="demo-bed">
              <cpui-icon [name]="bed.patient ? 'bed-assigned-symbolic' : 'bed-symbolic'" />
              <span class="heading">{{ bed.label }}</span>
              <span class="caption">{{ bed.patient ?? 'Free' }}</span>
            </div>
          </ng-template>
        </cpui-grid-view>
      </section>
    </div>
  `,
  styles: `
    .demo-scroll { overflow: auto; max-block-size: 360px; }
    .demo-push { margin-inline-start: auto; }
    .demo-grid { block-size: 360px; }
    .demo-bed { display: grid; justify-items: center; gap: 4px; padding-block: 12px; text-align: center; --cpui-icon-size: 32px; }
  `,
})
export class DataPage {
  protected readonly patients = signal<Patient[]>(PATIENTS.map((p) => ({ ...p })));
  protected readonly columns = ['name', 'mrn', 'ward', 'age'];
  protected readonly columnOptions: ColumnViewColumnOption[] = [
    { id: 'name', title: 'Name' },
    { id: 'mrn', title: 'MRN' },
    { id: 'ward', title: 'Ward' },
    { id: 'age', title: 'Age' },
  ];
  protected readonly hidden = signal<readonly string[]>([]);
  protected readonly loading = signal(false);
  protected readonly patientPage = signal(1);
  protected readonly patientPageSize = signal(4);
  protected readonly pagedPatients = computed(() => {
    const size = this.patientPageSize();
    const start = (this.patientPage() - 1) * size;
    return this.patients().slice(start, start + size);
  });
  protected readonly allColumns: (keyof Patient)[] = ['name', 'mrn', 'ward', 'age'];
  protected readonly headers: Record<string, string> = { name: 'Name', mrn: 'MRN', ward: 'Ward', age: 'Age' };
  protected readonly columnOrder = signal<string[]>(['name', 'mrn', 'ward', 'age']);
  protected readonly mode = signal<string | null>('single');
  protected readonly selection = signal<unknown[]>([]);
  protected readonly sortColumn = signal<string | null>(null);
  protected readonly sortDirection = signal<SortDirection>('ascending');
  protected readonly bedSelection = signal<Bed[]>([]);
  protected readonly beds = BEDS;

  protected readonly sorted = computed(() => {
    const column = this.sortColumn() as keyof Patient | null;
    const list = this.patients();
    if (!column) return list;
    const dir = this.sortDirection() === 'ascending' ? 1 : -1;
    return [...list].sort((a, b) => (a[column] < b[column] ? -dir : a[column] > b[column] ? dir : 0));
  });
  protected readonly selectedNames = computed(() =>
    (this.selection() as Patient[]).map((p) => p.name).join(', '),
  );

  private readonly open = signal(new Set<OrderNode>([ORDERS[0]!]));
  protected readonly treeRows = computed(() => {
    const open = this.open();
    const flatten = (nodes: OrderNode[]): OrderNode[] =>
      nodes.flatMap((n) => [n, ...(open.has(n) && n.children ? flatten(n.children) : [])]);
    return flatten(ORDERS);
  });

  protected cell(p: Patient, column: string): string | number {
    return p[column as keyof Patient];
  }

  protected isOpen(n: OrderNode): boolean {
    return this.open().has(n);
  }

  protected setOpen(n: OrderNode, value: boolean): void {
    const next = new Set(this.open());
    if (value) next.add(n);
    else next.delete(n);
    this.open.set(next);
  }

  protected rename(p: Patient, name: string): void {
    this.patients.update((list) => list.map((x) => (x === p ? { ...x, name } : x)));
  }

  protected reorder(event: ColumnViewRowReorder): void {
    // Moving rows works on the order shown: clear the sort so the new order stays.
    const shown = [...this.sorted()];
    const [moved] = shown.splice(event.previousIndex, 1);
    shown.splice(event.index, 0, moved!);
    this.sortColumn.set(null);
    this.patients.set(shown);
  }
}
