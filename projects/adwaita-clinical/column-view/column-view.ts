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
  DestroyRef,
  Injector,
  OnInit,
  ViewEncapsulation,
  afterEveryRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
} from '@angular/core';
import { SelectionModel } from '@angular/cdk/collections';
import { Directionality } from '@angular/cdk/bidi';
import { CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import { AdwSkeleton } from 'adwaita-clinical/skeleton';
import { type DragRef, type DropListRef, createDropListRef } from '@angular/cdk/drag-drop';
import type { AdwColumnHeader } from './column-header';
import type { AdwColumnViewRow } from './row';

/** GtkSelectionModel: NoSelection, SingleSelection, MultiSelection. */
export type ColumnViewSelectionMode = 'none' | 'single' | 'multiple';
/** GtkSortType, as the sort indicator shows it. */
export type SortDirection = 'ascending' | 'descending';

/** A row move asked for by a drag, the keyboard or `moveRow()` (decision 0040); the app moves its data. */
export interface ColumnViewRowReorder {
  /** The row's value (`adwRow`). */
  value: unknown;
  /** Its index among the rows shown. */
  previousIndex: number;
  /** The index it goes to among the rows shown. */
  index: number;
}

/** A column move asked for by a header drag, the keyboard or `moveColumn()` (decision 0040). */
export interface ColumnViewColumnReorder {
  /** The column's id (`cdkColumnDef`). */
  column: string;
  previousIndex: number;
  index: number;
  /** Every column id in the new order: use it for `cdkHeaderRowDef` and `cdkRowDef` columns. */
  order: readonly string[];
}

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
 * `multiple`), Enter or a double click (a single click with `singleClickActivate`) activates, Right / Left expand and
 * collapse tree rows (`adw-tree-expander`). The mode is decided when the
 * table starts.
 *
 * Phase 2a (decision 0066): sticky columns are the CDK's (`cdkColumnDef sticky` /
 * `stickyEnd`); `hiddenColumns` with `visibleColumns()` and `adw-column-view-columns`
 * hide columns; in a `cdk-virtual-scroll-viewport[adwColumnViewScroll]` only the rows
 * in view are rendered; `loading` shows placeholder rows.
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
      @if (loading()) {
        @for (row of placeholderWidths(); track $index) {
          <tr class="adw-column-view-placeholder" aria-hidden="true">
            @for (width of row; track $index) {
              <td><adw-skeleton [width]="width" /></td>
            }
          </tr>
        }
      }
      <ng-container noDataRowOutlet />
    </tbody>
    <tfoot role="rowgroup">
      <ng-container footerRowOutlet />
    </tfoot>
  `,
  styleUrl: './column-view.scss',
  imports: [HeaderRowOutlet, DataRowOutlet, NoDataRowOutlet, FooterRowOutlet, AdwSkeleton],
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
    '[class.loading]': 'loading()',
    '[attr.aria-busy]': 'loading() ? "true" : null',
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
  /**
   * A single click activates a row, and hovering selects it (GtkColumnView:single-click-activate).
   * Off (GTK's default), a double click activates.
   */
  readonly singleClickActivate = input(false, { transform: booleanAttribute });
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
  /** Rows can be moved by dragging or Ctrl+Shift+Up / Down / Home / End (decision 0040); handle `rowReordered`. */
  readonly reorderableRows = input(false, { transform: booleanAttribute });
  /**
   * Columns with an `adwColumnHeader` can be moved by dragging their header or Ctrl+Shift+Left / Right on it
   * (GtkColumnView:reorderable); handle `columnsReordered`.
   */
  readonly reorderableColumns = input(false, { transform: booleanAttribute });
  /**
   * Ids of the hidden columns (GtkColumnViewColumn:visible set to false). Apply them with
   * `visibleColumns()` in `cdkHeaderRowDef` and `cdkRowDef`; the first column always stays.
   */
  readonly hiddenColumns = model<readonly string[]>([]);
  /**
   * Data is loading: placeholder rows (`adw-skeleton`) stand under the headers instead of the
   * rows, and the table is `aria-busy`. Announce the loading once from the app (decision 0058).
   */
  readonly loading = input(false, { transform: booleanAttribute });
  /** How many placeholder rows `loading` shows. */
  readonly loadingRows = input(5, { transform: numberAttribute });

  private readonly selectionModel = new SelectionModel<unknown>(true, [], false);
  private readonly selectionRevision = signal(0);

  /** The data rows' viewport when the table is in a `cdk-virtual-scroll-viewport` (CdkTable renders only those rows). */
  private readonly virtualViewport = inject(CdkVirtualScrollViewport, { optional: true, host: true });
  /** Header cells in the first header row, for the placeholder rows. */
  private readonly columnCount = signal(0);
  /** Widths (%) of the placeholder rows' lines: varied, so the rows don't read as a grid of bars. */
  protected readonly placeholderWidths = computed(() => {
    const rows = Math.max(0, Math.floor(this.loadingRows()) || 0);
    const columns = Math.max(1, this.columnCount());
    return Array.from({ length: rows }, (_, r) =>
      Array.from({ length: columns }, (_, c) => 45 + ((r * 17 + c * 31) % 45)),
    );
  });

  constructor() {
    super();
    afterEveryRender({
      write: () => {
        if (this.virtualViewport) this.syncRowIndexes(this._elementRef.nativeElement as HTMLElement);
      },
      read: () => {
        const host = this._elementRef.nativeElement as HTMLElement;
        const count = host.querySelectorAll(':scope > thead > tr:first-child > th').length;
        if (count !== this.columnCount()) this.columnCount.set(count);
      },
    });
    // Drags follow the rendered rows and headers (decision 0040).
    afterRenderEffect(() => {
      this.dragRevision();
      this.syncRowDrags(this.reorderableRows());
      this.syncHeaderDrags(this.reorderableColumns());
    });
    inject(DestroyRef).onDestroy(() => {
      this.rowDropList?.dispose();
      this.headerDropList?.dispose();
    });
    effect(() => {
      const mode = this.selectionMode();
      const selection = this.selection();
      const values = mode === 'none' ? [] : mode === 'single' ? selection.slice(0, 1) : selection;
      this.selectionModel.setSelection(...values);
      this.selectionRevision.update((revision) => revision + 1);
    });
  }

  /** A row was activated (Enter, or a double / single click), with its value. */
  readonly rowActivated = output<unknown>();
  /** A header asked for a new sort order. */
  readonly sortChange = output<ColumnViewSort>();
  /** A row is to move; move it in your data (decision 0040). */
  readonly rowReordered = output<ColumnViewRowReorder>();
  /** A column is to move; apply `order` to your columns (decision 0040). */
  readonly columnsReordered = output<ColumnViewColumnReorder>();

  /** Treegrid with focusable rows; fixed at start (cells take their role then). */
  readonly interactive = signal(false);
  private readonly rowDirectives = new Set<AdwColumnViewRow>();
  /** The same rows by element: key handling looks up every rendered row (Phase 2a C3: O(n), not O(n²)). */
  private readonly rowsByElement = new Map<Element, AdwColumnViewRow>();
  private readonly focusedRow = signal<AdwColumnViewRow | null>(null);
  /** The value range selection starts from (a value: virtual rows are reused for other data). */
  private anchor: { value: unknown } | null = null;

  override ngOnInit(): void {
    // Before the CDK renders any cell: cells read the table's role once (CdkTable._getCellRole).
    const interactive =
      this.selectionMode() !== 'none' || this.activatableRows() || this.tree() || this.reorderableRows();
    this.interactive.set(interactive);
    if (interactive) this._elementRef.nativeElement.setAttribute('role', 'treegrid');
    super.ngOnInit();
  }

  // ---------------------------------------------------------------- hidden columns

  private readonly visibleCache = new WeakMap<readonly string[], { hidden: readonly string[]; result: readonly string[] }>();

  /**
   * `columns` without the hidden ones (`hiddenColumns`); the first column always stays. The
   * same array comes back while neither changes, so it can sit in a row definition:
   * `*cdkHeaderRowDef="view.visibleColumns(cols)"`.
   */
  visibleColumns(columns: readonly string[]): readonly string[] {
    const hidden = this.hiddenColumns();
    const cached = this.visibleCache.get(columns);
    if (cached && cached.hidden === hidden) return cached.result;
    const result = columns.filter((column, i) => i === 0 || !hidden.includes(column));
    this.visibleCache.set(columns, { hidden, result });
    return result;
  }

  /** Whether `column` is shown (GtkColumnViewColumn:visible). */
  isColumnVisible(column: string): boolean {
    return !this.hiddenColumns().includes(column);
  }

  /** Shows or hides `column` (gtk_column_view_column_set_visible). */
  setColumnVisible(column: string, visible: boolean): void {
    const hidden = this.hiddenColumns();
    if (visible === !hidden.includes(column)) return;
    this.hiddenColumns.set(visible ? hidden.filter((c) => c !== column) : [...hidden, column]);
  }

  // ---------------------------------------------------------------- virtual scrolling

  /**
   * Inside a `cdk-virtual-scroll-viewport` only some rows exist: give assistive technology the
   * full size, as the grid view does (`aria-rowcount`, `aria-rowindex`).
   */
  private syncRowIndexes(host: HTMLElement): void {
    const headerRows = [...host.querySelectorAll<HTMLElement>(':scope > thead > tr')];
    headerRows.forEach((row, i) => row.setAttribute('aria-rowindex', String(i + 1)));
    const total = headerRows.length + (this._data?.length ?? 0);
    host.setAttribute('aria-rowcount', String(total));
    const start = this.viewChange.value.start;
    const rows = host.querySelectorAll<HTMLElement>(
      ':scope > tbody > tr:not(.adw-column-view-placeholder, .cdk-no-data-row, .cdk-drag-placeholder)',
    );
    rows.forEach((row, i) => row.setAttribute('aria-rowindex', String(headerRows.length + start + i + 1)));
  }

  /**
   * Every row's value in display order: with virtual scrolling the data (rows not rendered
   * included; `adwRow` must then be the data item), else the rendered rows'.
   */
  private allValues(): readonly unknown[] {
    return this.virtualViewport ? (this._data ?? []) : this.orderedRows().map((r) => r.value());
  }

  /** Scrolls the virtual viewport by as little as shows the data row at `index` below the sticky header. */
  private scrollToRow(index: number, rowHeight: number): void {
    const viewport = this.virtualViewport;
    if (!viewport) return;
    const header = (this._elementRef.nativeElement as HTMLElement).querySelector<HTMLElement>(':scope > thead');
    const headerHeight = header?.offsetHeight ?? 0;
    const top = index * rowHeight;
    const offset = viewport.measureScrollOffset();
    const size = viewport.getViewportSize();
    if (top < offset) viewport.scrollToOffset(top);
    else if (headerHeight + top + rowHeight > offset + size) viewport.scrollToOffset(headerHeight + top + rowHeight - size);
  }

  /**
   * The data row index a key move is waiting to focus (not rendered yet). Keys pressed meanwhile
   * still reach the old row; they move on from here, or fast or repeated presses would be lost.
   */
  private pendingFocus: { index: number; from: AdwColumnViewRow } | null = null;

  /**
   * Focuses the row showing `value` (data row `index`) once the virtual viewport has rendered it.
   * The viewport may still be growing (a new row height reaches its spacer a frame later, and
   * the first scroll stops short): scroll again each frame until the row exists.
   */
  private focusWhenRendered(value: unknown, index: number, from: AdwColumnViewRow, frames = 30): void {
    const pending = { index, from };
    this.pendingFocus = pending;
    const rows = [...this.rowDirectives];
    const row = rows.find((r) => r.value() === value && r.element.isConnected);
    if (row) {
      this.pendingFocus = null;
      row.element.focus({ preventScroll: true });
      return;
    }
    const view = (this._elementRef.nativeElement as HTMLElement).ownerDocument.defaultView;
    if (frames <= 0 || !view) {
      this.pendingFocus = null;
      return;
    }
    const height = rows.find((r) => r.element.isConnected)?.element.offsetHeight;
    if (height) this.scrollToRow(index, height);
    // A later move replaces this one: only the newest target keeps waiting.
    view.requestAnimationFrame(() => {
      if (this.pendingFocus === pending) this.focusWhenRendered(value, index, from, frames - 1);
    });
  }

  // ---------------------------------------------------------------- rows

  /** @internal */
  registerRow(row: AdwColumnViewRow): void {
    this.rowDirectives.add(row);
    this.rowsByElement.set(row.element, row);
    this.dragRevision.update((r) => r + 1);
  }

  /** @internal */
  unregisterRow(row: AdwColumnViewRow): void {
    this.rowDirectives.delete(row);
    if (this.rowsByElement.get(row.element) === row) this.rowsByElement.delete(row.element);
    if (this.focusedRow() === row) this.focusedRow.set(null);
    this.dragRevision.update((r) => r + 1);
  }

  /** The row directive on a `<tr>`, for cells (the tree expander). @internal */
  rowFor(element: Element | null): AdwColumnViewRow | null {
    return element ? (this.rowsByElement.get(element) ?? null) : null;
  }

  /** Rows in display order. */
  private orderedRows(): AdwColumnViewRow[] {
    const elements = [...this._elementRef.nativeElement.querySelectorAll(':scope > tbody > tr')];
    return elements
      .map((el) => (isDragPlaceholder(el) ? this.draggedRow() : this.rowFor(el)))
      .filter((r): r is AdwColumnViewRow => !!r);
  }

  /** The row being dragged: CDK has lifted it out of the page and left a placeholder in its place. */
  private draggedRow(): AdwColumnViewRow | null {
    for (const row of this.rowDirectives) if (row.isDragging()) return row;
    return null;
  }

  /** @internal Whether `row` takes Tab (roving tabindex). */
  isTabStop(row: AdwColumnViewRow): boolean {
    const focused = this.focusedRow();
    if (focused && this.rowDirectives.has(focused)) return focused === row;
    // Without a focused row: the first selected value's row, else the first row.
    const isFirstRow = row.element.parentElement?.firstElementChild === row.element;
    const first = this.selection()[0];
    if (first === undefined) return isFirstRow;
    if (row.value() === first) return true;
    // Only the first row scans the others (is the selected row rendered?): O(n) per check, not O(n²).
    return isFirstRow && ![...this.rowDirectives].some((r) => r.value() === first);
  }

  /** @internal */
  isSelected(value: unknown): boolean {
    this.selectionRevision();
    return this.selectionModel.isSelected(value);
  }

  // ---------------------------------------------------------------- drag and drop (decision 0040)
  // CDK drag-drop through DragRef / DropListRef: rows and header cells are declared in the app's
  // templates, so the CdkDrag directives could not find drop lists inside this table's own template.

  private readonly injector = inject(Injector);
  private readonly dir = inject(Directionality, { optional: true });
  private readonly headerDirectives = new Set<AdwColumnHeader>();
  private readonly dragRevision = signal(0);
  private rowDropList: DropListRef<AdwColumnView<T>> | null = null;
  private headerDropList: DropListRef<AdwColumnView<T>> | null = null;
  private headerRowElement: HTMLElement | null = null;

  /** @internal */
  registerHeader(header: AdwColumnHeader): void {
    this.headerDirectives.add(header);
    this.dragRevision.update((r) => r + 1);
  }

  /** @internal */
  unregisterHeader(header: AdwColumnHeader): void {
    this.headerDirectives.delete(header);
    this.dragRevision.update((r) => r + 1);
  }


  private syncRowDrags(enabled: boolean): void {
    if (!enabled) {
      for (const row of this.rowDirectives) row.disposeDrag();
      return;
    }
    const tbody = (this._elementRef.nativeElement as HTMLElement).querySelector<HTMLElement>(':scope > tbody');
    if (!tbody) return;
    if (!this.rowDropList) {
      const list = createDropListRef<AdwColumnView<T>>(this.injector, tbody);
      list.data = this;
      list.withOrientation('vertical');
      list.sortPredicate = (index, drag) => this.canDropRowAt(drag.data as AdwColumnViewRow, index);
      list.beforeStarted.subscribe(() => {
        tbody.classList.add(DRAGGING_CLASS);
        list.withItems(this.orderedRows().map((r) => r.createDrag()));
      });
      list.dropped.subscribe((event) => {
        tbody.classList.remove(DRAGGING_CLASS);
        const row = event.item.data as AdwColumnViewRow;
        if (event.currentIndex !== event.previousIndex) this.moveRow(row.value(), event.currentIndex);
        this.refocusRow(row.value());
        this.dragRevision.update((r) => r + 1); // a sync skipped during the drag runs now
      });
      this.rowDropList = list;
    }
    // Mid-drag the dragged row is out of the page (CDK lifts it out), so the
    // page holds one row too few; replacing the items then cancels the drag.
    if (this.rowDropList.isDragging()) return;
    this.rowDropList.withItems(this.orderedRows().map((r) => r.createDrag()));
  }

  private syncHeaderDrags(enabled: boolean): void {
    // Mid-drag the dragged header is out of the page: the row found below could be
    // the wrong element and the list one header short, either of which cancels the drag.
    if (this.headerDropList?.isDragging()) return;
    const headers = this.orderedHeaders();
    if (!enabled) {
      for (const header of this.headerDirectives) header.disposeDrag();
      return;
    }
    const row = headers[0]?.element.parentElement ?? null;
    if (row !== this.headerRowElement) {
      this.headerDropList?.dispose();
      this.headerDropList = null;
      this.headerRowElement = row;
    }
    if (!row) return;
    if (!this.headerDropList) {
      const list = createDropListRef<AdwColumnView<T>>(this.injector, row);
      list.data = this;
      list.withOrientation('horizontal');
      list.beforeStarted.subscribe(() => {
        row.classList.add(DRAGGING_CLASS);
        list.withDirection(this.dir?.value === 'rtl' ? 'rtl' : 'ltr');
        list.withItems(this.orderedHeaders().map((h) => h.createDrag()));
      });
      list.dropped.subscribe((event) => {
        row.classList.remove(DRAGGING_CLASS);
        const header = event.item.data as AdwColumnHeader;
        if (event.currentIndex !== event.previousIndex) {
          const target = this.orderedHeaders()[event.currentIndex];
          const order = this.columnOrder();
          this.moveColumn(header.column, target ? order.indexOf(target.column) : event.currentIndex);
        }
        setTimeout(() => header.focusTarget().focus({ preventScroll: true }));
        this.dragRevision.update((r) => r + 1); // a sync skipped during the drag runs now
      });
      this.headerDropList = list;
    }
    this.headerDropList.withDirection(this.dir?.value === 'rtl' ? 'rtl' : 'ltr');
    this.headerDropList.withItems(headers.map((h) => h.createDrag()));
  }

  /** Headers with `adwColumnHeader`, in display order. */
  private orderedHeaders(): AdwColumnHeader[] {
    const cells = [...this._elementRef.nativeElement.querySelectorAll(':scope > thead > tr:first-child > th')];
    const headers = [...this.headerDirectives];
    return cells
      .map((cell) =>
        isDragPlaceholder(cell)
          ? headers.find((h) => h.dragRef?.isDragging())
          : headers.find((h) => h.element === cell),
      )
      .filter((h): h is AdwColumnHeader => !!h);
  }

  /** The column ids of the `adwColumnHeader` headers, in display order. */
  columnOrder(): string[] {
    return this.orderedHeaders().map((h) => h.column);
  }

  /**
   * Asks to move `column` to `index` among the columns (GtkColumnView:reorderable): emits
   * `columnsReordered` with the new order. False when it cannot or need not move.
   */
  moveColumn(column: string, index: number): boolean {
    const order = this.columnOrder();
    const from = order.indexOf(column);
    if (from < 0 || !Number.isInteger(index) || index < 0 || index >= order.length || index === from) return false;
    const next = order.filter((c) => c !== column);
    next.splice(index, 0, column);
    this.columnsReordered.emit({ column, previousIndex: from, index, order: next });
    return true;
  }

  /** The tree parent of `row` (the nearest row above with a lower level), or null. */
  private parentOf(row: AdwColumnViewRow, rows: AdwColumnViewRow[]): AdwColumnViewRow | null {
    const index = rows.indexOf(row);
    return rows.slice(0, index).reverse().find((r) => r.level() < row.level()) ?? null;
  }

  /** Tree rows move only among their siblings. */
  private canDropRowAt(row: AdwColumnViewRow, index: number): boolean {
    if (!this.tree()) return true;
    const rows = this.orderedRows();
    const target = rows[index];
    return !!target && target.level() === row.level() && this.parentOf(target, rows) === this.parentOf(row, rows);
  }

  /**
   * Asks to move the row with `value` to `index` among the rows shown: emits `rowReordered`.
   * Tree rows move only among their siblings. False when it cannot or need not move.
   */
  moveRow(value: unknown, index: number): boolean {
    const rows = this.orderedRows();
    const row = rows.find((r) => r.value() === value);
    if (!row || !Number.isInteger(index) || index === rows.indexOf(row) || !this.canDropRowAt(row, index)) return false;
    this.rowReordered.emit({ value, previousIndex: rows.indexOf(row), index });
    return true;
  }

  /** Ctrl+Shift+arrows / Home / End: the sibling row before / after, or the first / last sibling. */
  private moveRowByKey(row: AdwColumnViewRow, key: string): boolean {
    const rows = this.orderedRows();
    const siblings = this.tree()
      ? rows.filter((r) => r.level() === row.level() && this.parentOf(r, rows) === this.parentOf(row, rows))
      : rows;
    const at = siblings.indexOf(row);
    const target =
      key === 'ArrowUp' ? siblings[at - 1] : key === 'ArrowDown' ? siblings[at + 1] : key === 'Home' ? siblings[0] : siblings.at(-1);
    if (!target || target === row) return false;
    const moved = this.moveRow(row.value(), rows.indexOf(target));
    if (moved) this.refocusRow(row.value());
    return moved;
  }

  /** Keeps focus on a moved row once the app has re-rendered (DOM moves drop focus). */
  private refocusRow(value: unknown): void {
    setTimeout(() => {
      const row = [...this.rowDirectives].find((r) => r.value() === value);
      row?.element.focus({ preventScroll: true });
    });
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
    const values = [...this.allValues()];
    this.selectionModel.setSelection(...values);
    this.selectionRevision.update((revision) => revision + 1);
    this.selection.set(values);
  }

  private selectRange(from: unknown, to: unknown): void {
    const values = this.allValues();
    const [a, b] = [values.indexOf(from), values.indexOf(to)].sort((x, y) => x - y);
    if (a! < 0) return;
    this.selectionModel.setSelection(...values.slice(a, b! + 1));
    this.selectionRevision.update((revision) => revision + 1);
    this.selection.set(this.selectionModel.selected);
  }

  /** @internal Click on a row (GTK: plain = select, Ctrl = toggle, Shift = range). */
  rowClicked(row: AdwColumnViewRow, event: MouseEvent): void {
    if (!this.interactive()) return;
    // A click on a control in a cell is the control's.
    const control = (event.target as Element | null)?.closest(
      'a[href], button, input, select, textarea, label, [contenteditable]:not([contenteditable="false"]), .adw-editable-label',
    );
    if (control && row.element.contains(control)) return;
    row.element.focus({ preventScroll: true });
    this.selectOnClick(row, event);
    // gtklistfactorywidget.c click_gesture_released: select, then activate on the first press.
    if (this.singleClickActivate() && event.detail <= 1) this.activate(row);
  }

  private selectOnClick(row: AdwColumnViewRow, event: MouseEvent): void {
    const mode = this.selectionMode();
    if (mode === 'none') return;
    const ctrl = event.ctrlKey || event.metaKey;
    if (mode === 'multiple' && event.shiftKey && this.anchor) {
      this.selectRange(this.anchor.value, row.value());
      return;
    }
    if (ctrl) this.toggle(row.value());
    else this.select(row.value());
    this.anchor = { value: row.value() };
  }

  /** @internal gtklistfactorywidget.c click_gesture_pressed: a double click activates unless single clicks do. */
  rowDoubleClicked(row: AdwColumnViewRow): void {
    if (this.interactive() && !this.singleClickActivate()) this.activate(row);
  }

  /** @internal gtklistfactorywidget.c hover_cb: in single-click mode the hovered row is selected. */
  rowHovered(row: AdwColumnViewRow, event: PointerEvent): void {
    if (!this.interactive() || !this.singleClickActivate() || event.pointerType !== 'mouse') return;
    if (this.selectionMode() === 'none' || row.selected()) return;
    this.select(row.value());
    this.anchor = { value: row.value() };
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
    const target = event.target as Element;
    // Escape on an editable label that is not editing goes back to its row (decision 0040).
    if (event.key === 'Escape' && target.matches('.adw-editable-label:not(.editing)')) {
      const owner = this.rowFor(target.closest('tr'));
      if (owner) {
        event.preventDefault();
        owner.element.focus();
      }
      return;
    }
    const row = this.rowFor(target);
    if (!row) return; // keys inside cell widgets are theirs
    // F2 edits the row's first editable cell (GtkEditableLabel in a cell).
    if (event.key === 'F2' && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      const label = row.element.querySelector<HTMLElement>('.adw-editable-label:not([aria-disabled="true"])');
      if (label) {
        event.preventDefault();
        label.click();
      }
      return;
    }
    if (
      this.reorderableRows() &&
      (event.ctrlKey || event.metaKey) &&
      event.shiftKey &&
      !event.altKey &&
      ['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)
    ) {
      event.preventDefault();
      this.moveRowByKey(row, event.key);
      return;
    }
    const mode = this.selectionMode();
    const ctrl = event.ctrlKey || event.metaKey;
    if (this.virtualViewport && MOVE_KEYS.has(event.key)) {
      event.preventDefault();
      this.moveFocusVirtual(row, event.key, mode, ctrl, event.shiftKey);
      return;
    }
    const rows = this.orderedRows();
    const index = rows.indexOf(row);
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
        this.anchor = { value: row.value() };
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
    this.selectAfterMove(row.value(), next.value(), mode, ctrl, event.shiftKey);
  }

  /** Selection follows a focus move: the single selection, or a Shift range in `multiple`. */
  private selectAfterMove(from: unknown, to: unknown, mode: ColumnViewSelectionMode, ctrl: boolean, shift: boolean): void {
    if (mode === 'single' && !ctrl) this.select(to);
    else if (mode === 'multiple' && shift) {
      this.anchor ??= { value: from };
      this.selectRange(this.anchor.value, to);
    }
  }

  /**
   * Up / Down / Home / End / Page Up / Page Down with virtual scrolling: the target row may not
   * be rendered, so move by data index, scroll it in and focus it once it exists.
   */
  private moveFocusVirtual(row: AdwColumnViewRow, key: string, mode: ColumnViewSelectionMode, ctrl: boolean, shift: boolean): void {
    const values = this.allValues();
    const pending = this.pendingFocus?.from === row ? this.pendingFocus.index : null;
    const index = pending ?? values.indexOf(row.value());
    if (index < 0 || index >= values.length) return;
    const page = this.pageSize(row);
    const last = values.length - 1;
    const target =
      key === 'ArrowDown' ? index + 1
      : key === 'ArrowUp' ? index - 1
      : key === 'Home' ? 0
      : key === 'End' ? last
      : key === 'PageDown' ? Math.min(last, index + page)
      : Math.max(0, index - page);
    if (target < 0 || target > last || target === index) return;
    const value = values[target];
    this.selectAfterMove(values[index], value, mode, ctrl, shift);
    this.scrollToRow(target, row.element.offsetHeight || 1);
    this.focusWhenRendered(value, target, row);
  }

  /** Rows per Page Up / Down: the visible height of the scroll container (or window) in rows. */
  private pageSize(row: AdwColumnViewRow): number {
    let el: HTMLElement | null = this._elementRef.nativeElement.parentElement;
    while (el && !/(auto|scroll)/.test(getComputedStyle(el).overflowY)) el = el.parentElement;
    const visible = el ? el.clientHeight : window.innerHeight;
    return Math.max(1, Math.floor(visible / Math.max(1, row.element.offsetHeight)) - 1);
  }
}

/**
 * The class CdkDropList sets while it drags; the raw DropListRef used here does not, so the
 * column view sets it for the neighbours' slide-aside rule (column-view.scss).
 */
const DRAGGING_CLASS = 'cdk-drop-list-dragging';

/** Keys that move focus between rows. */
const MOVE_KEYS = new Set(['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp']);

/**
 * CDK drag-drop moves the dragged element out of the page before the drop list's `beforeStarted`
 * and leaves a placeholder in its place; the lists stand it in for the dragged item, or they
 * would be one item short and CDK would cancel the reorder.
 */
function isDragPlaceholder(element: Element): boolean {
  return element.classList.contains('cdk-drag-placeholder');
}
