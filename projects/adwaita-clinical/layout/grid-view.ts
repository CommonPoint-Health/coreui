// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkgridview.c and gtk/gtklistbase.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Directionality } from '@angular/cdk/bidi';
import { SelectionModel } from '@angular/cdk/collections';
import { CdkFixedSizeVirtualScroll, CdkVirtualForOf, CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import { __observeResize } from 'adwaita-clinical';
import { AdwSkeleton } from 'adwaita-clinical/skeleton';

/** GtkSelectionModel for the grid view. */
export type GridViewSelectionMode = 'none' | 'single' | 'multiple';

/** The context of an `adwGridViewItem` template. */
export interface GridViewItemContext<T> {
  $implicit: T;
  index: number;
  selected: boolean;
}

/** The template for each item of `adw-grid-view` (GtkGridView:factory). */
@Directive({ selector: 'ng-template[adwGridViewItem]' })
export class AdwGridViewItem<T> {
  readonly template = inject<TemplateRef<GridViewItemContext<T>>>(TemplateRef);
  /** Types the template's context from the grid view's items. */
  readonly items = input<readonly T[] | null | undefined>(undefined, { alias: 'adwGridViewItemOf' });

  static ngTemplateContextGuard<T>(_dir: AdwGridViewItem<T>, ctx: unknown): ctx is GridViewItemContext<T> {
    return true;
  }
}

interface GridRow<T> {
  index: number;
  items: { item: T; index: number }[];
}

/**
 * A grid of items that renders only the rows in view (GtkGridView), on CDK
 * virtual scrolling. Give it a height (it scrolls itself).
 *
 * ```html
 * <adw-grid-view [items]="images" [minColumnWidth]="140" selectionMode="single" [(selection)]="picked"
 *                aria-label="Images" style="block-size: 480px">
 *   <ng-template adwGridViewItem let-image>…</ng-template>
 * </adw-grid-view>
 * ```
 *
 * As many columns as fit `minColumnWidth`, between `minColumns` and
 * `maxColumns` (GtkGridView:min-columns, max-columns). Rows are as tall as the
 * tallest item rendered (GTK measures them the same way), or `itemHeight`.
 * APG Grid: one tab stop; arrows move (Left / Right mirrored in RTL), Home /
 * End to the row's ends, Ctrl+Home / End to the first / last item, Page Up /
 * Down by a screenful; Space selects (Ctrl toggles, Shift extends in
 * `multiple`), Enter or a double click (a single click with `singleClickActivate`) activates. `aria-rowcount` and
 * `aria-rowindex` give the full size while only some rows exist.
 */
@Component({
  selector: 'adw-grid-view',
  exportAs: 'adwGridView',
  imports: [CdkVirtualScrollViewport, CdkFixedSizeVirtualScroll, CdkVirtualForOf, NgTemplateOutlet, AdwSkeleton],
  styleUrl: './grid-view.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-grid-view',
    '[style.--ac-grid-view-columns]': 'columns()',
    '[style.--ac-grid-view-column-spacing.px]': 'columnSpacing()',
    '[style.--ac-grid-view-row-spacing.px]': 'rowSpacing()',
    '[style.--ac-grid-view-item-height.px]': 'rowHeight()',
    '[style.--ac-grid-view-placeholder-height.px]': 'placeholderHeight()',
    '[class.loading]': 'loading()',
  },
  template: `
    <cdk-virtual-scroll-viewport
      class="adw-grid-view-viewport"
      [itemSize]="rowHeight() + rowSpacing()"
      role="grid"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledby()"
      [attr.aria-rowcount]="rows().length"
      [attr.aria-colcount]="columns()"
      [attr.aria-multiselectable]="selectionMode() === 'multiple' ? 'true' : null"
      [attr.aria-busy]="loading() ? 'true' : null"
      (keydown)="onKeydown($event)"
      (focusin)="onFocusin($event)"
    >
      <div *cdkVirtualFor="let row of rows(); trackBy: trackRow" class="adw-grid-view-row" role="row"
           [attr.aria-rowindex]="row.index + 1">
        @for (cell of row.items; track cell.index) {
          <div class="adw-grid-view-child" role="gridcell"
               [class.activatable]="activatable()"
               [attr.data-index]="cell.index"
               [attr.aria-colindex]="(cell.index % columns()) + 1"
               [attr.aria-selected]="selectionMode() !== 'none' ? (isSelected(cell.item) ? 'true' : 'false') : null"
               [attr.tabindex]="tabStop() === cell.index ? 0 : -1"
               (click)="onClick(cell.index, $event)"
               (dblclick)="onDblclick(cell.index)"
               (pointerenter)="onPointerEnter(cell.index, $event)">
            <div class="adw-grid-view-child-content">
              @if (itemTemplate(); as tpl) {
                <ng-container
                  *ngTemplateOutlet="tpl.template; context: { $implicit: cell.item, index: cell.index, selected: isSelected(cell.item) }" />
              }
            </div>
          </div>
        }
      </div>
    </cdk-virtual-scroll-viewport>
    @if (loading()) {
      <div class="adw-grid-view-placeholders" aria-hidden="true">
        @for (i of placeholders(); track i) {
          <div class="adw-grid-view-placeholder"><adw-skeleton shape="rect" class="card" /></div>
        }
      </div>
    }
  `,
})
export class AdwGridView<T> {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly dir = inject(Directionality, { optional: true });
  private readonly injector = inject(Injector);

  /** The items (GtkGridView:model). */
  readonly items = input<readonly T[]>([]);
  /** The narrowest a column may be, in px; as many columns as fit. */
  readonly minColumnWidth = input(120, { transform: numberAttribute });
  /** At least this many columns (GtkGridView:min-columns). */
  readonly minColumns = input(1, { transform: numberAttribute });
  /** At most this many columns (GtkGridView:max-columns). */
  readonly maxColumns = input(7, { transform: numberAttribute });
  /** A fixed item height in px; by default the tallest rendered item's. */
  readonly itemHeight = input<number | null, unknown>(null, {
    transform: (v: unknown) => (v === null || v === undefined || v === '' ? null : numberAttribute(v)),
  });
  /** Space between columns, px. */
  readonly columnSpacing = input(0, { transform: numberAttribute });
  /** Space between rows, px. */
  readonly rowSpacing = input(0, { transform: numberAttribute });
  /** none, single (selection follows focus) or multiple (GtkSelectionModel). */
  readonly selectionMode = input<GridViewSelectionMode>('none');
  /** The selected items. */
  readonly selection = model<readonly T[]>([]);
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
  /**
   * A single click activates an item, and hovering selects it (GtkGridView:single-click-activate).
   * Off (GTK's default), a double click activates.
   */
  readonly singleClickActivate = input(false, { transform: booleanAttribute });
  /**
   * Items are loading: placeholder tiles (`adw-skeleton`) fill the first rows instead of the items,
   * and the grid is `aria-busy`. Announce the loading once from the app (decision 0058, 0066).
   */
  readonly loading = input(false, { transform: booleanAttribute });
  /** How many rows of placeholder tiles `loading` shows. */
  readonly loadingRows = input(3, { transform: numberAttribute });
  /** An item was activated (Enter, or a double / single click): its index (GtkGridView::activate). */
  readonly itemActivated = output<number>();

  protected readonly itemTemplate = contentChild(AdwGridViewItem<T>);
  private readonly viewport = viewChild.required(CdkVirtualScrollViewport);

  private readonly width = signal(0);
  private readonly measuredHeight = signal(0);
  /** Columns that fit the width (gtkgridview.c gtk_grid_view_compute_n_columns). */
  readonly columns = computed(() => {
    const min = Math.max(1, this.minColumns());
    const max = Math.max(min, this.maxColumns());
    const spacing = this.columnSpacing();
    const fit = Math.floor((this.width() + spacing) / (Math.max(1, this.minColumnWidth()) + spacing));
    return Math.min(max, Math.max(min, fit));
  });
  protected readonly rowHeight = computed(() => this.itemHeight() ?? Math.max(24, this.measuredHeight()));
  /** Placeholder tiles: as tall as the items once measured, else square to the narrowest column. */
  protected readonly placeholderHeight = computed(
    () => this.itemHeight() ?? (this.measuredHeight() || Math.max(24, this.minColumnWidth())),
  );
  protected readonly placeholders = computed(() =>
    Array.from({ length: Math.max(0, Math.floor(this.loadingRows()) || 0) * this.columns() }, (_, i) => i),
  );
  protected readonly rows = computed<GridRow<T>[]>(() => {
    // While loading, the placeholders stand in for the items.
    const items = this.loading() ? [] : this.items();
    const n = this.columns();
    const rows: GridRow<T>[] = [];
    for (let i = 0; i < items.length; i += n) {
      rows.push({ index: i / n, items: items.slice(i, i + n).map((item, k) => ({ item, index: i + k })) });
    }
    return rows;
  });
  protected readonly activatable = computed(() => this.selectionMode() === 'none');

  private readonly selectionModel = new SelectionModel<T>(true, [], false);
  private readonly selectionRevision = signal(0);
  private readonly focusedIndex = signal(0);
  private readonly renderedRange = signal({ start: 0, end: 0 });
  private anchor: number | null = null;

  /** The one tab stop: the focused item while it is rendered, else the first rendered one. */
  protected readonly tabStop = computed(() => {
    const index = Math.min(this.focusedIndex(), Math.max(0, this.items().length - 1));
    const { start, end } = this.renderedRange();
    const n = this.columns();
    const row = Math.floor(index / n);
    return row >= start && row < end ? index : start * n;
  });

  protected readonly trackRow = (_: number, row: GridRow<T>) => row.index;

  constructor() {
    const destroyRef = inject(DestroyRef);
    __observeResize(this.host, ([entry]) => this.width.set(entry?.contentRect.width ?? 0), destroyRef, { skipHidden: true });

    afterNextRender(() => {
      const viewport = this.viewport();
      const subscription = viewport.renderedRangeStream.subscribe((range) => this.renderedRange.set(range));
      destroyRef.onDestroy(() => subscription.unsubscribe());
    });

    // Items are as tall as the tallest rendered one (GTK measures the rendered items): it follows
    // density and the font. Own code: CDK's fixed-size strategy needs one row height.
    const contents = new Set<Element>();
    const observer = __observeResize([], () => this.measure(), destroyRef);
    afterRenderEffect(() => {
      this.renderedRange();
      this.rows();
      if (this.itemHeight() !== null || !observer) return;
      for (const el of this.host.querySelectorAll('.adw-grid-view-child-content')) {
        if (contents.has(el)) continue;
        contents.add(el);
        observer.observe(el);
      }
      for (const el of [...contents]) {
        if (el.isConnected) continue;
        observer.unobserve(el);
        contents.delete(el);
      }
      this.measure();
    });

    // New columns re-create the rows: keep focus on the focused item when it was in the grid.
    effect(() => {
      this.rows();
      const doc = this.host.ownerDocument;
      if (!doc || !this.host.contains(doc.activeElement)) return;
      afterNextRender(
        () => {
          if (!this.host.contains(doc.activeElement)) this.focusItem(this.focusedIndex());
        },
        { injector: this.injector },
      );
    });

    effect(() => {
      const mode = this.selectionMode();
      const selection = this.selection();
      const values = mode === 'none' ? [] : mode === 'single' ? selection.slice(0, 1) : selection;
      this.selectionModel.setSelection(...values);
      this.selectionRevision.update((r) => r + 1);
    });
  }

  private measure(): void {
    let tallest = 0;
    for (const el of this.host.querySelectorAll<HTMLElement>('.adw-grid-view-child-content')) {
      // The cell's padding (3px each side, gridview > child) is part of the row.
      tallest = Math.max(tallest, Math.ceil(el.getBoundingClientRect().height) + 6);
    }
    if (tallest > 0 && tallest !== this.measuredHeight()) this.measuredHeight.set(tallest);
  }

  /** @internal */
  isSelected(item: T): boolean {
    this.selectionRevision();
    return this.selectionModel.isSelected(item);
  }

  /** Selects the item at `index`, replacing the selection. */
  select(index: number): void {
    const item = this.items()[index];
    if (this.selectionMode() === 'none' || item === undefined) return;
    this.selectionModel.setSelection(item);
    this.commitSelection();
  }

  /** Adds or removes the item at `index` (`multiple`), or toggles the single selection. */
  toggle(index: number): void {
    const item = this.items()[index];
    if (this.selectionMode() === 'none' || item === undefined) return;
    if (this.selectionMode() === 'multiple') this.selectionModel.toggle(item);
    else if (this.selectionModel.isSelected(item)) this.selectionModel.clear(false);
    else this.selectionModel.setSelection(item);
    this.commitSelection();
  }

  /** Selects every item (`multiple`). */
  selectAll(): void {
    if (this.selectionMode() !== 'multiple') return;
    this.selectionModel.setSelection(...this.items());
    this.commitSelection();
  }

  private selectRange(from: number, to: number): void {
    const [a, b] = from < to ? [from, to] : [to, from];
    this.selectionModel.setSelection(...this.items().slice(a, b + 1));
    this.commitSelection();
  }

  private commitSelection(): void {
    this.selectionRevision.update((r) => r + 1);
    this.selection.set(this.selectionModel.selected);
  }

  /** @internal */
  activate(index: number): void {
    if (index < 0 || index >= this.items().length) return;
    this.itemActivated.emit(index);
  }

  /** Scrolls the item at `index` into view and focuses it (GtkGridView scroll_to with FOCUS). */
  focusItem(index: number): void {
    const count = this.items().length;
    if (count === 0) return;
    const target = Math.max(0, Math.min(count - 1, index));
    this.focusedIndex.set(target);
    this.scrollToItem(target);
    this.focusWhenRendered(target, 30);
  }

  /** Scrolls by as little as needed to show the item's row: at the top when above, at the bottom when below. */
  private scrollToItem(index: number): void {
    const row = Math.floor(index / this.columns());
    const viewport = this.viewport();
    const { start, end } = viewport.getRenderedRange();
    const rowSize = this.rowHeight() + this.rowSpacing();
    const top = viewport.measureScrollOffset('top');
    const size = viewport.getViewportSize();
    // Nothing laid out yet (no size): nothing to scroll.
    if (size <= 0) return;
    if (row < start || row >= end || row * rowSize < top || (row + 1) * rowSize > top + size) {
      const offset = row * rowSize < top ? row * rowSize : Math.max(0, (row + 1) * rowSize - size);
      viewport.scrollToOffset(offset);
    }
  }

  // The virtual scroll renders the new rows a frame later: focus once the cell exists. Rows can change
  // height meanwhile (a font loading), moving the item: scroll again with the current height.
  private focusWhenRendered(index: number, frames: number): void {
    if (this.focusedIndex() !== index) return;
    const cell = this.host.querySelector<HTMLElement>(`.adw-grid-view-child[data-index="${index}"]`);
    if (cell) {
      cell.focus({ preventScroll: true });
      return;
    }
    if (frames <= 0) return;
    this.scrollToItem(index);
    requestAnimationFrame(() => this.focusWhenRendered(index, frames - 1));
  }

  protected onFocusin(event: FocusEvent): void {
    const cell = (event.target as HTMLElement).closest<HTMLElement>('.adw-grid-view-child');
    if (cell?.dataset['index']) this.focusedIndex.set(Number(cell.dataset['index']));
  }

  protected onClick(index: number, event: MouseEvent): void {
    this.focusedIndex.set(index);
    this.selectOnClick(index, event);
    // gtklistfactorywidget.c click_gesture_released: select, then activate on the first press.
    if (this.singleClickActivate() && event.detail <= 1) this.activate(index);
  }

  private selectOnClick(index: number, event: MouseEvent): void {
    const mode = this.selectionMode();
    if (mode === 'none') return;
    if (mode === 'multiple' && event.shiftKey && this.anchor !== null) {
      this.selectRange(this.anchor, index);
      return;
    }
    if (event.ctrlKey || event.metaKey) this.toggle(index);
    else this.select(index);
    this.anchor = index;
  }

  // gtklistfactorywidget.c click_gesture_pressed: a double click activates unless single clicks do.
  protected onDblclick(index: number): void {
    if (!this.singleClickActivate()) this.activate(index);
  }

  // gtklistfactorywidget.c hover_cb: in single-click mode the hovered item is selected.
  protected onPointerEnter(index: number, event: PointerEvent): void {
    if (!this.singleClickActivate() || event.pointerType !== 'mouse' || this.selectionMode() === 'none') return;
    if (this.isSelected(this.items()[index]!)) return;
    this.select(index);
    this.anchor = index;
  }

  // 2-D movement over a virtual list is own code: CDK's key managers need every item rendered.
  protected onKeydown(event: KeyboardEvent): void {
    const cell = (event.target as HTMLElement).closest<HTMLElement>('.adw-grid-view-child');
    if (!cell || cell !== event.target) return;
    const count = this.items().length;
    // The newest target, not the focused cell: a key move waits for its cell to render, and keys
    // pressed meanwhile still reach the old cell (fast or repeated presses would be lost).
    const index = Math.min(this.focusedIndex(), count - 1);
    const n = this.columns();
    const mode = this.selectionMode();
    const ctrl = event.ctrlKey || event.metaKey;
    const rtl = this.dir?.value === 'rtl';
    const rowStart = index - (index % n);
    const page = Math.max(1, Math.floor(this.viewport().getViewportSize() / (this.rowHeight() + this.rowSpacing()))) * n;
    let next: number | null = null;
    switch (event.key) {
      case 'ArrowRight':
        next = rtl ? index - 1 : index + 1;
        break;
      case 'ArrowLeft':
        next = rtl ? index + 1 : index - 1;
        break;
      case 'ArrowDown':
        next = index + n < count ? index + n : null;
        break;
      case 'ArrowUp':
        next = index - n >= 0 ? index - n : null;
        break;
      case 'Home':
        next = ctrl ? 0 : rowStart;
        break;
      case 'End':
        next = ctrl ? count - 1 : Math.min(count - 1, rowStart + n - 1);
        break;
      case 'PageDown':
        next = Math.min(count - 1, index + page);
        break;
      case 'PageUp':
        next = Math.max(0, index - page);
        break;
      case ' ':
        event.preventDefault();
        if (mode === 'none') return;
        if (mode === 'multiple' && event.shiftKey && this.anchor !== null) this.selectRange(this.anchor, index);
        else if (mode === 'multiple' || ctrl) this.toggle(index);
        else this.select(index);
        if (!event.shiftKey) this.anchor = index;
        return;
      case 'Enter':
        event.preventDefault();
        if (mode === 'single') this.select(index);
        this.activate(index);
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
    if (next === null || next < 0 || next >= count || next === index) return;
    this.focusItem(next);
    if (mode === 'single' && !ctrl) this.select(next);
    else if (mode === 'multiple' && event.shiftKey) {
      this.anchor ??= index;
      this.selectRange(this.anchor, next);
    }
  }
}
