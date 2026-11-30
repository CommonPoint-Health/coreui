// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtktreeexpander.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiColumnView } from './column-view';
import type { CpuiColumnViewRow } from './row';

/**
 * Indents a cell's content by its row's tree level and shows the expander
 * arrow for rows with children (GtkTreeExpander). Put it in the first cell
 * of a `tree` column view; the row's `cpuiRowLevel`, `cpuiRowExpandable` and
 * `cpuiRowExpanded` drive it. A click on the arrow expands or collapses the
 * row; with the keyboard, Right and Left do (the row has focus).
 *
 * ```html
 * <td cdk-cell *cdkCellDef="let n"><cpui-tree-expander>{{ n.name }}</cpui-tree-expander></td>
 * ```
 */
@Component({
  selector: 'cpui-tree-expander',
  exportAs: 'cpuiTreeExpander',
  imports: [CpuiIcon],
  template: `
    @for (i of indents(); track i) {
      <span class="indent"></span>
    }
    @if (row()?.expandable()) {
      <cpui-icon class="expander" [name]="row()?.expanded() ? 'pan-down-symbolic' : 'pan-end-symbolic'"
                (click)="toggle($event)" />
    } @else {
      <span class="indent"></span>
    }
    <span class="cpui-tree-expander-child"><ng-content /></span>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cpui-tree-expander' },
})
export class CpuiTreeExpander {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly table = inject<CpuiColumnView<unknown>>(CpuiColumnView);

  /** The row this cell is in: cells are not children of the row's injector, so it is found in the DOM. */
  protected readonly row = signal<CpuiColumnViewRow | null>(null);
  protected readonly indents = computed(() => Array.from({ length: Math.max(0, (this.row()?.level() ?? 1) - 1) }, (_, i) => i));

  constructor() {
    afterNextRender(() => this.row.set(this.table.rowFor(this.element.closest('tr'))));
  }

  protected toggle(event: MouseEvent): void {
    event.stopPropagation(); // not a row click (no selection change)
    const row = this.row();
    row?.setExpanded(!row.expanded());
  }
}
