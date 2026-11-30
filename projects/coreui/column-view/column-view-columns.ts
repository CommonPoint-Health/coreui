// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkcolumnviewcolumn.c (GtkColumnViewColumn:visible) (LGPL-2.1-or-later),
// used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  input,
} from '@angular/core';
import { CpuiMenuButton, CpuiMenuItem, CpuiPopoverMenu } from 'commonpoint-health-coreui/menu';
import type { CpuiColumnView } from './column-view';

const COLUMNS = $localize`:@@cpui.column-view.columns:Columns`;

/** What the menu needs of a column view (any `CpuiColumnView<T>`). */
type ColumnVisibility = Pick<CpuiColumnView<unknown>, 'isColumnVisible' | 'setColumnVisible'>;

/** A column the "Columns" menu lists. */
export interface ColumnViewColumnOption {
  /** The column's id (`cdkColumnDef`). */
  id: string;
  /** Its name in the menu, usually the header's text. */
  title: string;
  /** False keeps it shown and its item disabled. The first column is never hideable. */
  hideable?: boolean;
}

/**
 * A "Columns" menu button that shows and hides a column view's columns
 * (GtkColumnViewColumn:visible). Each column is a check item; the first one
 * cannot be hidden (its item is checked and disabled).
 *
 * ```html
 * <cpui-column-view-columns [for]="view" [columns]="[{ id: 'name', title: 'Patient' }, { id: 'mrn', title: 'MRN' }]" />
 * <table cpui-column-view #view="cpuiColumnView" [(hiddenColumns)]="hidden" …>
 *   <tr cdk-header-row *cdkHeaderRowDef="view.visibleColumns(cols)"></tr>
 *   <tr cdk-row *cdkRowDef="let p; columns: view.visibleColumns(cols)"></tr>
 * </table>
 * ```
 *
 * APG Menu Button: the menu opens on click, Enter, Space or Down; choosing an
 * item closes it and returns focus to the button.
 */
@Component({
  selector: 'cpui-column-view-columns',
  exportAs: 'cpuiColumnViewColumns',
  imports: [CpuiMenuButton, CpuiPopoverMenu, CpuiMenuItem],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cpui-column-view-columns' },
  template: `
    <button cpui-menu-button [menu]="menu" [label]="label()" [flat]="flat()"></button>
    <cpui-popover-menu #menu [aria-label]="label()">
      @for (column of columns(); track column.id; let first = $first) {
        @let locked = first || column.hideable === false;
        <button cpui-menu-item-check [disabled]="locked"
                [checked]="locked || view().isColumnVisible(column.id)"
                (checkedChange)="view().setColumnVisible(column.id, $event)">{{ column.title }}</button>
      }
    </cpui-popover-menu>
  `,
})
export class CpuiColumnViewColumns {
  /** The column view whose columns it shows and hides. */
  readonly view = input.required<ColumnVisibility>({ alias: 'for' });
  /** The columns, in the order the menu lists them. */
  readonly columns = input.required<readonly ColumnViewColumnOption[]>();
  /** The button's label and the menu's name. Default "Columns". */
  readonly label = input<string>(COLUMNS);
  /** A flat button, as in a header bar or toolbar. */
  readonly flat = input(false, { transform: booleanAttribute });
}
