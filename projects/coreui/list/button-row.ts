// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-button-row.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, forwardRef, input } from '@angular/core';
import { CpuiIcon, type IconName } from 'commonpoint-health-coreui/icon';
import { CPUI_LIST_ROW, CpuiListRowBase, ROW_ACTIVATOR, type RowSearchText } from './list-base';
import { __uniqueId as uniqueId, __loadStyles } from 'commonpoint-health-coreui';
import { __CpuiListStyles } from './list-styles';
import { __CpuiRowsStyles } from './rows-styles';

/** Button row appearance, as CpuiButton's. */
export type ButtonRowVariant = 'default' | 'suggested' | 'destructive';

/**
 * A row that is a button (CpuiButtonRow): a centred title with optional icons,
 * always activatable. Its activator is a `<button>` named by the title.
 *
 * ```html
 * <cpui-boxed-list>
 *   <cpui-button-row title="Add Allergy" startIconName="list-add-symbolic" (activated)="add()" />
 * </cpui-boxed-list>
 * ```
 */
@Component({
  selector: 'cpui-button-row',
  exportAs: 'cpuiButtonRow',
  imports: [CpuiIcon],
  template: `${ROW_ACTIVATOR}
    <div class="content">
      @if (startIconName(); as icon) {
        <cpui-icon class="icon start" [name]="icon" />
      }
      @if (title()) {
        <span class="title" [id]="titleId" [attr.title]="title()">{{ title() }}</span>
      }
      @if (endIconName(); as icon) {
        <cpui-icon class="icon end" [name]="icon" />
      }
    </div>`,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: CPUI_LIST_ROW, useExisting: forwardRef(() => CpuiButtonRow) }],
  host: {
    class: 'cpui-button-row button',
    '[class.suggested-action]': 'variant() === "suggested"',
    '[class.destructive-action]': 'variant() === "destructive"',
  },
})
export class CpuiButtonRow extends CpuiListRowBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiListStyles, __CpuiRowsStyles);
  protected override readonly alwaysActivatable = true;
  protected readonly titleId = uniqueId('cpui-row-title');

  /** The button's label (CpuiPreferencesRow:title). */
  readonly title = input<string>('');
  /** Icon before the title (CpuiButtonRow:start-icon-name). */
  readonly startIconName = input<IconName | null>(null);
  /** Icon after the title (CpuiButtonRow:end-icon-name). */
  readonly endIconName = input<IconName | null>(null);
  /** `suggested` (`.suggested-action`), `destructive` (`.destructive-action`) or `default`. */
  readonly variant = input<ButtonRowVariant>('default');

  labelId(): string | null {
    return this.title() ? this.titleId : null;
  }

  /** @internal */
  override searchText(): RowSearchText {
    return { title: this.title(), subtitle: '' };
  }

  descriptionId(): string | null {
    return null;
  }
}
