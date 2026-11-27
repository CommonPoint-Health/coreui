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
import { AdwMenuButton, AdwMenuItem, AdwPopoverMenu } from 'adwaita-clinical/menu';
import type { AdwColumnView } from './column-view';

const COLUMNS = $localize`:@@adw.column-view.columns:Columns`;

/** What the menu needs of a column view (any `AdwColumnView<T>`). */
type ColumnVisibility = Pick<AdwColumnView<unknown>, 'isColumnVisible' | 'setColumnVisible'>;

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
 * <adw-column-view-columns [for]="view" [columns]="[{ id: 'name', title: 'Patient' }, { id: 'mrn', title: 'MRN' }]" />
 * <table adw-column-view #view="adwColumnView" [(hiddenColumns)]="hidden" …>
 *   <tr cdk-header-row *cdkHeaderRowDef="view.visibleColumns(cols)"></tr>
 *   <tr cdk-row *cdkRowDef="let p; columns: view.visibleColumns(cols)"></tr>
 * </table>
 * ```
 *
 * APG Menu Button: the menu opens on click, Enter, Space or Down; choosing an
 * item closes it and returns focus to the button.
 */
@Component({
  selector: 'adw-column-view-columns',
  exportAs: 'adwColumnViewColumns',
  imports: [AdwMenuButton, AdwPopoverMenu, AdwMenuItem],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'adw-column-view-columns' },
  template: `
    <button adw-menu-button [menu]="menu" [label]="label()" [flat]="flat()"></button>
    <adw-popover-menu #menu [aria-label]="label()">
      @for (column of columns(); track column.id; let first = $first) {
        @let locked = first || column.hideable === false;
        <button adw-menu-item-check [disabled]="locked"
                [checked]="locked || view().isColumnVisible(column.id)"
                (checkedChange)="view().setColumnVisible(column.id, $event)">{{ column.title }}</button>
      }
    </adw-popover-menu>
  `,
})
export class AdwColumnViewColumns {
  /** The column view whose columns it shows and hides. */
  readonly view = input.required<ColumnVisibility>({ alias: 'for' });
  /** The columns, in the order the menu lists them. */
  readonly columns = input.required<readonly ColumnViewColumnOption[]>();
  /** The button's label and the menu's name. Default "Columns". */
  readonly label = input<string>(COLUMNS);
  /** A flat button, as in a header bar or toolbar. */
  readonly flat = input(false, { transform: booleanAttribute });
}
