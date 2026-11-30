// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtklistbox.c (GtkListBoxRow) (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, forwardRef, input } from '@angular/core';
import { CPUI_LIST_ROW, CpuiListRowBase, ROW_ACTIVATOR } from './list-base';
import { __uniqueId as uniqueId, __loadStyles } from 'commonpoint-health-coreui';
import { __CpuiListStyles } from './list-styles';

/**
 * A row with any content (GtkListBoxRow), for lists whose rows are not
 * action rows. Inputs: `value`, `activatable`, `selectable`, `disabled`,
 * `href`; output `activated`. An activatable row is named by its content.
 *
 * ```html
 * <cpui-list-box selectionMode="single" [(value)]="ward">
 *   @for (w of wards; track w.id) {
 *     <cpui-list-box-row [value]="w.id">{{ w.name }}</cpui-list-box-row>
 *   }
 * </cpui-list-box>
 * ```
 */
@Component({
  selector: 'cpui-list-box-row',
  exportAs: 'cpuiListBoxRow',
  template: `${ROW_ACTIVATOR}<div class="cpui-row-content" [id]="contentId"><ng-content /></div>`,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: CPUI_LIST_ROW, useExisting: forwardRef(() => CpuiListBoxRow) }],
})
export class CpuiListBoxRow extends CpuiListRowBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiListStyles);
  protected readonly contentId = uniqueId('cpui-row-content');

  /** The row's value in a selectable list (defaults to the row itself). */
  readonly value = input<unknown>(undefined);

  protected override rowValue(): unknown {
    return this.value();
  }

  labelId(): string | null {
    return this.contentId;
  }

  descriptionId(): string | null {
    return null;
  }
}
