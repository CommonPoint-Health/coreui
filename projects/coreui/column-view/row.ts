// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkcolumnviewrowwidget.c and gtk/gtktreeexpander.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  Directive,
  ElementRef,
  Injector,
  OnDestroy,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  numberAttribute,
} from '@angular/core';
import { type DragRef, createDragRef } from '@angular/cdk/drag-drop';
import { CpuiColumnView } from './column-view';

/**
 * A data row of `cpui-column-view`: `[cpuiRow]` is the row's value (for the
 * selection and `rowActivated`). Tree rows add `cpuiRowLevel` (1 = top),
 * `cpuiRowExpandable` and `[(cpuiRowExpanded)]`; the app shows or hides the
 * children in its data.
 *
 * ```html
 * <tr cdk-row *cdkRowDef="let n; columns: cols" [cpuiRow]="n" [cpuiRowLevel]="n.level"
 *     [cpuiRowExpandable]="n.children.length > 0" [(cpuiRowExpanded)]="n.open"></tr>
 * ```
 */
@Directive({
  selector: 'tr[cpuiRow]',
  exportAs: 'cpuiRow',
  host: {
    class: 'cpui-column-view-row',
    '[attr.tabindex]': 'table.interactive() ? (table.isTabStop(this) ? "0" : "-1") : null',
    '[attr.aria-selected]': 'table.interactive() && table.selectionMode() !== "none" ? (selected() ? "true" : "false") : null',
    '[attr.aria-level]': 'table.tree() ? level() : null',
    '[attr.aria-expanded]': 'table.tree() && expandable() ? (expanded() ? "true" : "false") : null',
    '[class.activatable]': 'table.interactive()',
    '(click)': 'table.rowClicked(this, $event)',
    '(dblclick)': 'table.rowDoubleClicked(this)',
    '(pointerenter)': 'table.rowHovered(this, $event)',
  },
})
export class CpuiColumnViewRow implements OnDestroy {
  readonly element = inject<ElementRef<HTMLTableRowElement>>(ElementRef).nativeElement;
  protected readonly table = inject<CpuiColumnView<unknown>>(CpuiColumnView);

  /** The row's value. */
  readonly value = input<unknown>(undefined, { alias: 'cpuiRow' });
  /** Tree depth, 1 for top-level rows (aria-level). */
  readonly level = input(1, { alias: 'cpuiRowLevel', transform: numberAttribute });
  /** The row has children (GtkTreeListRow:expandable). */
  readonly expandable = input(false, { alias: 'cpuiRowExpandable', transform: booleanAttribute });
  /** The row's children are shown (GtkTreeListRow:expanded). */
  readonly expanded = model(false, { alias: 'cpuiRowExpanded' });

  readonly selected = computed(() => this.table.isSelected(this.value()));

  private readonly injector = inject(Injector);
  private dragRef: DragRef<CpuiColumnViewRow> | null = null;

  /** @internal Whether the row is being dragged. */
  isDragging(): boolean {
    return this.dragRef?.isDragging() ?? false;
  }

  /** @internal The row's drag (CDK drag-drop), while the table's rows are reorderable (decision 0040). */
  createDrag(): DragRef<CpuiColumnViewRow> {
    if (this.dragRef) return this.dragRef;
    const ref = createDragRef<CpuiColumnViewRow>(this.injector, this.element, {
      dragStartThreshold: 5,
      pointerDirectionChangeThreshold: 5,
    });
    ref.data = this;
    ref.lockAxis = 'y';
    ref.previewClass = 'cpui-column-view-row-preview';
    ref.withPreviewContainer('parent');
    // Touch: a long press starts the drag, so a swipe still scrolls.
    ref.dragStartDelay = { touch: 300, mouse: 0 };
    // A table row lifted out of the table loses its column widths: give the preview's cells the row's.
    ref.started.subscribe(() => {
      const preview = this.element.parentElement?.querySelector<HTMLElement>(':scope > .cpui-column-view-row-preview');
      if (!preview) return;
      const widths = [...this.element.cells].map((cell) => cell.getBoundingClientRect().width);
      [...(preview as HTMLTableRowElement).cells].forEach((cell, i) => {
        cell.style.inlineSize = `${widths[i]}px`;
        cell.style.boxSizing = 'border-box';
      });
    });
    this.dragRef = ref;
    return ref;
  }

  /** @internal */
  disposeDrag(): void {
    this.dragRef?.dispose();
    this.dragRef = null;
  }

  constructor() {
    this.table.registerRow(this);
  }

  /** Expands or collapses the row. */
  setExpanded(expanded: boolean): void {
    if (this.expandable()) this.expanded.set(expanded);
  }

  ngOnDestroy(): void {
    this.disposeDrag();
    this.table.unregisterRow(this);
  }
}
