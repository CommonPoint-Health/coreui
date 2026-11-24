// SPDX-License-Identifier: LGPL-3.0-or-later
import { CdkTableModule } from '@angular/cdk/table';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  AdwColumnHeader,
  AdwColumnView,
  AdwColumnViewRow,
  AdwSortHeader,
  AdwTreeExpander,
  type ColumnViewRowReorder,
  type SortDirection,
} from 'adwaita-clinical/column-view';
import { AdwEditableLabel } from 'adwaita-clinical/entry';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwGridView, AdwGridViewItem } from 'adwaita-clinical/layout';
import { AdwToggle, AdwToggleGroup } from 'adwaita-clinical/toggle-group';
import { EventLog } from '../shared/event-log';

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
    AdwColumnHeader,
    AdwColumnView,
    AdwColumnViewRow,
    AdwEditableLabel,
    AdwGridView,
    AdwGridViewItem,
    AdwIcon,
    AdwSortHeader,
    AdwToggle,
    AdwToggleGroup,
    AdwTreeExpander,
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
          <adw-toggle-group aria-labelledby="dt-mode" [(active)]="mode">
            <button adw-toggle name="single">Single</button>
            <button adw-toggle name="multiple">Multiple</button>
          </adw-toggle-group>
        </div>
        <div class="demo-scroll">
          <table adw-column-view showColumnSeparators showRowSeparators reorderableRows activatableRows
                 [selectionMode]="mode() === 'multiple' ? 'multiple' : 'single'"
                 [dataSource]="sorted()" [(selection)]="selection"
                 [(sortColumn)]="sortColumn" [(sortDirection)]="sortDirection"
                 (rowActivated)="activated($event)"
                 (rowReordered)="reorder($event)"
                 aria-label="Patients">
            <ng-container cdkColumnDef="name">
              <th cdk-header-cell *cdkHeaderCellDef adwSortHeader="name" adwColumnHeader resizable>Name</th>
              <td cdk-cell *cdkCellDef="let p">
                <adw-editable-label label="Name" [text]="p.name" (changed)="rename(p, $event)" />
              </td>
            </ng-container>
            <ng-container cdkColumnDef="mrn">
              <th cdk-header-cell *cdkHeaderCellDef adwColumnHeader>MRN</th>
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
            <tr cdk-header-row *cdkHeaderRowDef="columns; sticky: true"></tr>
            <tr cdk-row *cdkRowDef="let p; columns: columns" [adwRow]="p"></tr>
          </table>
        </div>
        <p class="dimmed">Selected: {{ selectedNames() || '–' }} · sorted by {{ sortColumn() ?? 'none' }} {{ sortDirection() }}</p>
      </section>

      <section class="demo-section" aria-labelledby="dt-cols">
        <h2 class="title-4" id="dt-cols">Reorderable, resizable columns</h2>
        <p class="dimmed">Drag a header, or focus it and press Ctrl+Shift+Left/Right. Order: {{ columnOrder().join(', ') }}</p>
        <div class="demo-scroll">
          <table adw-column-view showColumnSeparators reorderableColumns dataTable [dataSource]="patients()"
                 (columnsReordered)="columnOrder.set([...$event.order]); log.log('Data', 'columns reordered', $event.order)"
                 aria-label="Patients, reorderable columns">
            @for (column of allColumns; track column) {
              <ng-container [cdkColumnDef]="column">
                <th cdk-header-cell *cdkHeaderCellDef adwColumnHeader resizable>{{ headers[column] }}</th>
                <td cdk-cell *cdkCellDef="let p" [class.numeric]="column === 'mrn' || column === 'age'">{{ cell(p, column) }}</td>
              </ng-container>
            }
            <tr cdk-header-row *cdkHeaderRowDef="columnOrder()"></tr>
            <tr cdk-row *cdkRowDef="let p; columns: columnOrder()"></tr>
          </table>
        </div>
      </section>

      <section class="demo-section" aria-labelledby="dt-tree">
        <h2 class="title-4" id="dt-tree">Tree</h2>
        <p class="dimmed">Right expands, Left collapses (mirrored in RTL).</p>
        <table adw-column-view tree selectionMode="single" [dataSource]="treeRows()" aria-label="Orders">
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
              [adwRowExpandable]="!!n.children" [adwRowExpanded]="isOpen(n)"
              (adwRowExpandedChange)="setOpen(n, $event)"></tr>
        </table>
      </section>

      <section class="demo-section" aria-labelledby="dt-grid">
        <h2 class="title-4" id="dt-grid">Grid view (600 items, virtual scrolling)</h2>
        <p class="dimmed">One tab stop; arrows, Page Up/Down, Ctrl+Home/End. Selected: {{ bedSelection()[0]?.label ?? '–' }}</p>
        <adw-grid-view class="card demo-grid" [items]="beds" [minColumnWidth]="140" selectionMode="single"
                       [(selection)]="bedSelection" (itemActivated)="bedActivated($event)"
                       aria-label="Beds">
          <ng-template adwGridViewItem let-bed [adwGridViewItemOf]="beds">
            <div class="demo-bed">
              <adw-icon [name]="bed.patient ? 'bed-assigned-symbolic' : 'bed-symbolic'" />
              <span class="heading">{{ bed.label }}</span>
              <span class="caption">{{ bed.patient ?? 'Free' }}</span>
            </div>
          </ng-template>
        </adw-grid-view>
      </section>
    </div>
  `,
  styles: `
    .demo-scroll { overflow: auto; max-block-size: 360px; }
    .demo-grid { block-size: 360px; }
    .demo-bed { display: grid; justify-items: center; gap: 4px; padding-block: 12px; text-align: center; --ac-icon-size: 32px; }
  `,
})
export class DataPage {
  protected readonly log = inject(EventLog);
  protected readonly patients = signal<Patient[]>(PATIENTS.map((p) => ({ ...p })));
  protected readonly columns = ['name', 'mrn', 'ward', 'age'];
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

  protected activated(row: unknown): void {
    this.log.log('Data', 'row activated', (row as Patient).name);
  }

  protected bedActivated(bed: unknown): void {
    this.log.log('Data', 'bed activated', (bed as Bed).label);
  }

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
    this.log.log('Data', `${value ? 'expanded' : 'collapsed'} ${n.name}`);
  }

  protected rename(p: Patient, name: string): void {
    this.patients.update((list) => list.map((x) => (x === p ? { ...x, name } : x)));
    this.log.log('Data', 'renamed', name);
  }

  protected reorder(event: ColumnViewRowReorder): void {
    // Moving rows works on the order shown: clear the sort so the new order stays.
    const shown = [...this.sorted()];
    const [moved] = shown.splice(event.previousIndex, 1);
    shown.splice(event.index, 0, moved!);
    this.sortColumn.set(null);
    this.patients.set(shown);
    this.log.log('Data', 'row moved', `${event.previousIndex} → ${event.index}`);
  }
}
