// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-button-row.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, forwardRef, input } from '@angular/core';
import { AdwIcon, type IconName } from 'adwaita-clinical/icon';
import { ADW_LIST_ROW, AdwListRowBase, ROW_ACTIVATOR, type RowSearchText } from './list-base';
import { __uniqueId as uniqueId, __loadStyles } from 'adwaita-clinical';
import { __AdwListStyles } from './list-styles';
import { __AdwRowsStyles } from './rows-styles';

/** Button row appearance, as AdwButton's. */
export type ButtonRowVariant = 'default' | 'suggested' | 'destructive';

/**
 * A row that is a button (AdwButtonRow): a centred title with optional icons,
 * always activatable. Its activator is a `<button>` named by the title.
 *
 * ```html
 * <adw-boxed-list>
 *   <adw-button-row title="Add Allergy" startIconName="list-add-symbolic" (activated)="add()" />
 * </adw-boxed-list>
 * ```
 */
@Component({
  selector: 'adw-button-row',
  exportAs: 'adwButtonRow',
  imports: [AdwIcon],
  template: `${ROW_ACTIVATOR}
    <div class="content">
      @if (startIconName(); as icon) {
        <adw-icon class="icon start" [name]="icon" />
      }
      @if (title()) {
        <span class="title" [id]="titleId" [attr.title]="title()">{{ title() }}</span>
      }
      @if (endIconName(); as icon) {
        <adw-icon class="icon end" [name]="icon" />
      }
    </div>`,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: ADW_LIST_ROW, useExisting: forwardRef(() => AdwButtonRow) }],
  host: {
    class: 'adw-button-row button',
    '[class.suggested-action]': 'variant() === "suggested"',
    '[class.destructive-action]': 'variant() === "destructive"',
  },
})
export class AdwButtonRow extends AdwListRowBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwListStyles, __AdwRowsStyles);
  protected override readonly alwaysActivatable = true;
  protected readonly titleId = uniqueId('adw-row-title');

  /** The button's label (AdwPreferencesRow:title). */
  readonly title = input<string>('');
  /** Icon before the title (AdwButtonRow:start-icon-name). */
  readonly startIconName = input<IconName | null>(null);
  /** Icon after the title (AdwButtonRow:end-icon-name). */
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
