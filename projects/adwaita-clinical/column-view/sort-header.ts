// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkcolumnviewtitle.c and gtk/gtkcolumnviewsorter.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwColumnView } from './column-view';

/**
 * Makes a column header sortable: `th[adwSortHeader]="column"` becomes a
 * button that asks the table to sort by that column (the same column flips the
 * direction), with GTK's sort indicator and `aria-sort`.
 *
 * ```html
 * <th cdk-header-cell *cdkHeaderCellDef adwSortHeader="admitted">Admitted</th>
 * ```
 */
@Component({
  selector: 'th[adwSortHeader]',
  exportAs: 'adwSortHeader',
  imports: [AdwIcon],
  template: `
    <button type="button" class="adw-sort-header-button" (click)="table.sortBy(column())">
      <span class="adw-sort-header-label"><ng-content /></span>
      @if (direction(); as dir) {
        <adw-icon class="sort-indicator" [class]="dir" [name]="dir === 'ascending' ? 'pan-up-symbolic' : 'pan-down-symbolic'" />
      }
    </button>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-sort-header',
    '[attr.aria-sort]': 'direction() ?? null',
  },
})
export class AdwSortHeader {
  protected readonly table = inject<AdwColumnView<unknown>>(AdwColumnView);

  /** The column id this header sorts by. */
  readonly column = input.required<string>({ alias: 'adwSortHeader' });

  /** The direction while this column is the sorted one. */
  protected readonly direction = computed(() =>
    this.table.sortColumn() === this.column() ? this.table.sortDirection() : null,
  );
}
