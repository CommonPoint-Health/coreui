// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkcolumnview.c, gtk/gtklistview.c and gtk/gtktreeexpander.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  CDK_TABLE,
  CdkTable,
  DataRowOutlet,
  FooterRowOutlet,
  HeaderRowOutlet,
  NoDataRowOutlet,
  STICKY_POSITIONING_LISTENER,
} from '@angular/cdk/table';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  ViewEncapsulation,
  booleanAttribute,
  effect,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { SelectionModel } from '@angular/cdk/collections';
import type { AdwColumnViewRow } from './row';

/** GtkSelectionModel: NoSelection, SingleSelection, MultiSelection. */
export type ColumnViewSelectionMode = 'none' | 'single' | 'multiple';
/** GtkSortType, as the sort indicator shows it. */
export type SortDirection = 'ascending' | 'descending';

/** A sort request from a header (the app sorts its data). */
export interface ColumnViewSort {
  column: string;
  direction: SortDirection;
}

/**
 * A table of rows and columns (GtkColumnView) on the CDK table: columns, row
 * templates, sticky headers and data sources work as in `cdk-table`.
 *
 * ```html
 * <table adw-column-view [dataSource]="patients" selectionMode="single" [(selection)]="selected"
 *        [(sortColumn)]="sortBy" [(sortDirection)]="sortDir" (rowActivated)="open($event)">
 *   <ng-container cdkColumnDef="name">
 *     <th cdk-header-cell *cdkHeaderCellDef adwSortHeader="name">Name</th>
 *     <td cdk-cell *cdkCellDef="let p">{{ p.name }}</td>
 *   </ng-container>
 *   <tr cdk-header-row *cdkHeaderRowDef="['name']; sticky: true"></tr>
 *   <tr cdk-row *cdkRowDef="let p; columns: ['name']" [adwRow]="p"></tr>
 * </table>
 * ```
 *
 * Read-only (no selection, activation or tree): a native table. Otherwise a
 * `treegrid` whose rows take focus, as GTK's do: Up / Down / Home / End /
 * Page Up / Page Down move, Space selects (Ctrl toggles, Shift extends in
 * `multiple`), Enter or a double click activates, Right / Left expand and
 * collapse tree rows (`adw-tree-expander`). The mode is decided when the
 * table starts.
 */
@Component({
  selector: 'table[adw-column-view]',
  exportAs: 'adwColumnView',
  template: `
    <ng-content select="caption" />
    <ng-content select="colgroup, col" />
    @if (_isServer) {
      <ng-content />
    }
    <thead role="rowgroup">
      <ng-container headerRowOutlet />
    </thead>
    <tbody role="rowgroup">
      <ng-container rowOutlet />
      <ng-container noDataRowOutlet />
    </tbody>
    <tfoot role="rowgroup">
      <ng-container footerRowOutlet />
    </tfoot>
  `,
  styleUrl: './column-view.scss',
  imports: [HeaderRowOutlet, DataRowOutlet, NoDataRowOutlet, FooterRowOutlet],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: CdkTable, useExisting: AdwColumnView },
    { provide: CDK_TABLE, useExisting: AdwColumnView },
    { provide: STICKY_POSITIONING_LISTENER, useValue: null },
  ],
  host: {
    class: 'adw-column-view view',
    '[class.data-table]': 'dataTable()',
    '[class.column-separators]': 'showColumnSeparators()',
    '[class.row-separators]': 'showRowSeparators()',
    '[class.interactive]': 'interactive()',
    '[attr.aria-multiselectable]': 'interactive() && selectionMode() === "multiple" ? "true" : null',
    '(keydown)': 'onKeydown($event)',
    '(focusin)': 'onFocusin($event)',
  },
})
export class AdwColumnView<T> extends CdkTable<T> implements OnInit {
  /** none, single (selection follows focus) or multiple (GtkSelectionModel). */
  readonly selectionMode = input<ColumnViewSelectionMode>('none');
  /** The selected rows' values (`adwRow`). */
  readonly selection = model<readonly unknown[]>([]);
  /** Rows can be activated (Enter, double click) without selection. */
  readonly activatableRows = input(false, { transform: booleanAttribute });
  /** The table holds tree rows (`adw-tree-expander`, `[adwRowLevel]`). */
  readonly tree = input(false, { transform: booleanAttribute });
  /** Less cell padding, for dense data (`.data-table`). */
  readonly dataTable = input(false, { transform: booleanAttribute });
  /** Lines between columns (GtkColumnView:show-column-separators). */
  readonly showColumnSeparators = input(false, { transform: booleanAttribute });
  /** Lines between rows (GtkColumnView:show-row-separators). */
  readonly showRowSeparators = input(false, { transform: booleanAttribute });
  /** The sorted column's id (`adwSortHeader`). */
  readonly sortColumn = model<string | null>(null);
  /** The sort direction. */
  readonly sortDirection = model<SortDirection>('ascending');

  private readonly selectionModel = new SelectionModel<unknown>(true, [], false);
  private readonly selectionRevision = signal(0);

  constructor() {
    super();
    effect(() => {
      const mode = this.selectionMode();
      const selection = this.selection();
      const values = mode === 'none' ? [] : mode === 'single' ? selection.slice(0, 1) : selection;
      this.selectionModel.setSelection(...values);
      this.selectionRevision.update((revision) => revision + 1);
    });
  }

  /** A row was activated (Enter or double click), with its value. */
  readonly rowActivated = output<unknown>();
  /** A header asked for a new sort order. */
  readonly sortChange = output<ColumnViewSort>();

  /** Treegrid with focusable rows; fixed at start (cells take their role then). */
  readonly interactive = signal(false);
  private readonly rowDirectives = new Set<AdwColumnViewRow>();
  private readonly focusedRow = signal<AdwColumnViewRow | null>(null);
  private anchor: AdwColumnViewRow | null = null;

  override ngOnInit(): void {
    // Before the CDK renders any cell: cells read the table's role once (CdkTable._getCellRole).
    const interactive = this.selectionMode() !== 'none' || this.activatableRows() || this.tree();
    this.interactive.set(interactive);
    if (interactive) this._elementRef.nativeElement.setAttribute('role', 'treegrid');
    super.ngOnInit();
  }

  // ---------------------------------------------------------------- rows

  /** @internal */
  registerRow(row: AdwColumnViewRow): void {
    this.rowDirectives.add(row);
  }

  /** @internal */
  unregisterRow(row: AdwColumnViewRow): void {
    this.rowDirectives.delete(row);
    if (this.focusedRow() === row) this.focusedRow.set(null);
  }

  /** The row directive on a `<tr>`, for cells (the tree expander). @internal */
  rowFor(element: Element | null): AdwColumnViewRow | null {
    for (const row of this.rowDirectives) if (row.element === element) return row;
    return null;
  }

  /** Rows in display order. */
  private orderedRows(): AdwColumnViewRow[] {
    const elements = [...this._elementRef.nativeElement.querySelectorAll(':scope > tbody > tr')];
    return elements.map((el) => this.rowFor(el)).filter((r): r is AdwColumnViewRow => !!r);
  }

  /** @internal Whether `row` takes Tab (roving tabindex). */
  isTabStop(row: AdwColumnViewRow): boolean {
    const focused = this.focusedRow();
    if (focused && this.rowDirectives.has(focused)) return focused === row;
    // Without a focused row: the first selected value's row, else the first row.
    const first = this.selection()[0];
    if (first !== undefined && [...this.rowDirectives].some((r) => r.value() === first)) return row.value() === first;
    return row.element.parentElement?.firstElementChild === row.element;
  }

  /** @internal */
  isSelected(value: unknown): boolean {
    this.selectionRevision();
    return this.selectionModel.isSelected(value);
  }

  // ---------------------------------------------------------------- selection

  /** Selects one row's value, replacing the selection. */
  select(value: unknown): void {
    if (this.selectionMode() === 'none') return;
    this.selectionModel.setSelection(value);
    this.selectionRevision.update((revision) => revision + 1);
    this.selection.set(this.selectionModel.selected);
  }

  /** Adds or removes a value (`multiple`), or toggles the single selection. */
  toggle(value: unknown): void {
    if (this.selectionMode() === 'none') return;
    if (this.selectionMode() === 'multiple') this.selectionModel.toggle(value);
    else if (this.selectionModel.isSelected(value)) this.selectionModel.clear(false);
    else this.selectionModel.setSelection(value);
    this.selectionRevision.update((revision) => revision + 1);
    this.selection.set(this.selectionModel.selected);
  }

  /** Selects every row (`multiple`). */
  selectAll(): void {
    if (this.selectionMode() !== 'multiple') return;
    const values = this.orderedRows().map((r) => r.value());
    this.selectionModel.setSelection(...values);
    this.selectionRevision.update((revision) => revision + 1);
    this.selection.set(values);
  }

  private selectRange(from: AdwColumnViewRow, to: AdwColumnViewRow): void {
    const rows = this.orderedRows();
    const [a, b] = [rows.indexOf(from), rows.indexOf(to)].sort((x, y) => x - y);
    this.selectionModel.setSelection(...rows.slice(a, b + 1).map((r) => r.value()));
    this.selectionRevision.update((revision) => revision + 1);
    this.selection.set(this.selectionModel.selected);
  }

  /** @internal Click on a row (GTK: plain = select, Ctrl = toggle, Shift = range). */
  rowClicked(row: AdwColumnViewRow, event: MouseEvent): void {
    if (!this.interactive()) return;
    // A click on a control in a cell is the control's.
    const control = (event.target as Element | null)?.closest(
      'a[href], button, input, select, textarea, label, [contenteditable]:not([contenteditable="false"])',
    );
    if (control && row.element.contains(control)) return;
    row.element.focus({ preventScroll: true });
    const mode = this.selectionMode();
    if (mode === 'none') return;
    const ctrl = event.ctrlKey || event.metaKey;
    if (mode === 'multiple' && event.shiftKey && this.anchor) {
      this.selectRange(this.anchor, row);
      return;
    }
    if (ctrl) this.toggle(row.value());
    else this.select(row.value());
    this.anchor = row;
  }

  /** @internal */
  activate(row: AdwColumnViewRow): void {
    this.rowActivated.emit(row.value());
  }

  // ---------------------------------------------------------------- sorting

  /** @internal A header was clicked: same column flips, a new one sorts ascending (GtkColumnViewSorter). */
  sortBy(column: string): void {
    const direction: SortDirection =
      this.sortColumn() === column && this.sortDirection() === 'ascending' ? 'descending' : 'ascending';
    this.sortColumn.set(column);
    this.sortDirection.set(direction);
    this.sortChange.emit({ column, direction });
  }

  // ---------------------------------------------------------------- keyboard

  protected onFocusin(event: FocusEvent): void {
    const row = this.rowFor(event.target as Element);
    if (row) this.focusedRow.set(row);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.interactive()) return;
    const row = this.rowFor(event.target as Element);
    if (!row) return; // keys inside cell widgets are theirs
    const rows = this.orderedRows();
    const index = rows.indexOf(row);
    const mode = this.selectionMode();
    const ctrl = event.ctrlKey || event.metaKey;
    const page = this.pageSize(row);
    let next: AdwColumnViewRow | undefined;
    const rtl = getComputedStyle(this._elementRef.nativeElement).direction === 'rtl';
    const expandKey = rtl ? 'ArrowLeft' : 'ArrowRight';
    const collapseKey = rtl ? 'ArrowRight' : 'ArrowLeft';

    switch (event.key) {
      case 'ArrowDown':
        next = rows[index + 1];
        break;
      case 'ArrowUp':
        next = rows[index - 1];
        break;
      case 'Home':
        next = rows[0];
        break;
      case 'End':
        next = rows[rows.length - 1];
        break;
      case 'PageDown':
        next = rows[Math.min(rows.length - 1, index + page)];
        break;
      case 'PageUp':
        next = rows[Math.max(0, index - page)];
        break;
      case expandKey:
        if (!row.expandable()) return;
        event.preventDefault();
        // APG treegrid: expand, or move to the first child when already expanded.
        if (!row.expanded()) row.setExpanded(true);
        else if (rows[index + 1] && rows[index + 1]!.level() > row.level()) rows[index + 1]!.element.focus();
        return;
      case collapseKey: {
        event.preventDefault();
        if (row.expandable() && row.expanded()) {
          row.setExpanded(false);
          return;
        }
        // Move to the parent row.
        const parent = rows.slice(0, index).reverse().find((r) => r.level() < row.level());
        parent?.element.focus();
        return;
      }
      case ' ':
        event.preventDefault();
        if (mode === 'none') return;
        if (mode === 'multiple' || ctrl) this.toggle(row.value());
        else this.select(row.value());
        this.anchor = row;
        return;
      case 'Enter':
        event.preventDefault();
        if (mode === 'single') this.select(row.value());
        this.activate(row);
        return;
      case 'a':
      case 'A':
        if (ctrl && mode === 'multiple') {
          event.preventDefault();
          this.selectAll();
        }
        return;
      default:
        return;
    }

    event.preventDefault();
    if (!next || next === row) return;
    next.element.focus();
    if (mode === 'single' && !ctrl) this.select(next.value());
    else if (mode === 'multiple' && event.shiftKey) {
      this.anchor ??= row;
      this.selectRange(this.anchor, next);
    }
  }

  /** Rows per Page Up / Down: the visible height of the scroll container (or window) in rows. */
  private pageSize(row: AdwColumnViewRow): number {
    let el: HTMLElement | null = this._elementRef.nativeElement.parentElement;
    while (el && !/(auto|scroll)/.test(getComputedStyle(el).overflowY)) el = el.parentElement;
    const visible = el ? el.clientHeight : window.innerHeight;
    return Math.max(1, Math.floor(visible / Math.max(1, row.element.offsetHeight)) - 1);
  }
}
