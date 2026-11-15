// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkcolumnviewrowwidget.c and gtk/gtktreeexpander.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  Directive,
  ElementRef,
  OnDestroy,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  numberAttribute,
} from '@angular/core';
import { AdwColumnView } from './column-view';

/**
 * A data row of `adw-column-view`: `[adwRow]` is the row's value (for the
 * selection and `rowActivated`). Tree rows add `adwRowLevel` (1 = top),
 * `adwRowExpandable` and `[(adwRowExpanded)]`; the app shows or hides the
 * children in its data.
 *
 * ```html
 * <tr cdk-row *cdkRowDef="let n; columns: cols" [adwRow]="n" [adwRowLevel]="n.level"
 *     [adwRowExpandable]="n.children.length > 0" [(adwRowExpanded)]="n.open"></tr>
 * ```
 */
@Directive({
  selector: 'tr[adwRow]',
  exportAs: 'adwRow',
  host: {
    class: 'adw-column-view-row',
    '[attr.tabindex]': 'table.interactive() ? (table.isTabStop(this) ? "0" : "-1") : null',
    '[attr.aria-selected]': 'table.interactive() && table.selectionMode() !== "none" ? (selected() ? "true" : "false") : null',
    '[attr.aria-level]': 'table.tree() ? level() : null',
    '[attr.aria-expanded]': 'table.tree() && expandable() ? (expanded() ? "true" : "false") : null',
    '[class.activatable]': 'table.interactive()',
    '(click)': 'table.rowClicked(this, $event)',
    '(dblclick)': 'table.interactive() && table.activate(this)',
  },
})
export class AdwColumnViewRow implements OnDestroy {
  readonly element = inject<ElementRef<HTMLTableRowElement>>(ElementRef).nativeElement;
  protected readonly table = inject<AdwColumnView<unknown>>(AdwColumnView);

  /** The row's value. */
  readonly value = input<unknown>(undefined, { alias: 'adwRow' });
  /** Tree depth, 1 for top-level rows (aria-level). */
  readonly level = input(1, { alias: 'adwRowLevel', transform: numberAttribute });
  /** The row has children (GtkTreeListRow:expandable). */
  readonly expandable = input(false, { alias: 'adwRowExpandable', transform: booleanAttribute });
  /** The row's children are shown (GtkTreeListRow:expanded). */
  readonly expanded = model(false, { alias: 'adwRowExpanded' });

  readonly selected = computed(() => this.table.isSelected(this.value()));

  constructor() {
    this.table.registerRow(this);
  }

  /** Expands or collapses the row. */
  setExpanded(expanded: boolean): void {
    if (this.expandable()) this.expanded.set(expanded);
  }

  ngOnDestroy(): void {
    this.table.unregisterRow(this);
  }
}
