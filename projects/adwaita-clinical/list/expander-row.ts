// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-expander-row.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChildren,
  forwardRef,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwSwitch } from 'adwaita-clinical/switch';
import { AdwActionRowBase, ROW_TITLE } from './action-row';
import {
  ADW_LIST,
  ADW_LIST_ROW,
  AdwListHost,
  AdwListRowBase,
  ListSelectionMode,
  moveBetweenRows,
  type RowSearchText,
} from './list-base';
import { __uniqueId as uniqueId, __loadStyles } from 'adwaita-clinical';
import { __AdwActionRowStyles } from './action-row-styles';
import { __AdwListStyles } from './list-styles';
import { __AdwRowsStyles } from './rows-styles';

/**
 * A row that reveals nested rows below it (AdwExpanderRow; APG Disclosure).
 * The header is a button with `aria-expanded`; the nested rows form their own
 * list. Rows inside are ordinary rows (action rows, switch rows …).
 *
 * ```html
 * <adw-boxed-list>
 *   <adw-expander-row title="Vital signs" subtitle="Last taken 08:00" [(expanded)]="open">
 *     <adw-action-row title="Heart rate" subtitle="72 bpm" property />
 *     <adw-action-row title="Temperature" subtitle="36.8 °C" property />
 *   </adw-expander-row>
 * </adw-boxed-list>
 * ```
 *
 * `showEnableSwitch` adds a switch that turns the expansion on and off
 * (`[(enableExpansion)]`); while off, the row cannot be expanded.
 */
@Component({
  selector: 'adw-expander-row',
  exportAs: 'adwExpanderRow',
  imports: [AdwIcon, AdwSwitch],
  template: `
    <div class="adw-row header" [class.activatable]="headerActivatable()">
      <button #activator type="button" class="adw-row-activator"
              [disabled]="!headerActivatable()"
              [attr.aria-expanded]="expanded() ? 'true' : 'false'"
              [attr.aria-controls]="nestedId"
              [attr.aria-labelledby]="labelId()"
              [attr.aria-describedby]="descriptionId()"
              (click)="toggle()"></button>
      <div class="content">
        <div class="header">
          ${ROW_TITLE}
          <div class="suffixes">
            <ng-content select="[adwRowSuffix]" />
            @if (showEnableSwitch()) {
              <button adw-switch [active]="enableExpansion()" (activeChange)="setEnableExpansion($event)"
                      [disabled]="isDisabled()"
                      [attr.aria-labelledby]="labelId()" [attr.aria-describedby]="descriptionId()"></button>
            }
          </div>
          <adw-icon class="expander-row-arrow" name="adw-expander-arrow-symbolic" />
        </div>
      </div>
    </div>
    <div class="revealer" [class.revealed]="expanded()">
      <div class="revealer-child">
        <div class="adw-list nested" role="list" [id]="nestedId"
             [attr.hidden]="expanded() ? null : 'until-found'"
             (beforematch)="expanded.set(true)"
             (keydown)="onNestedKeydown($event)">
          <ng-content />
        </div>
      </div>
    </div>`,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: ADW_LIST_ROW, useExisting: forwardRef(() => AdwExpanderRow) },
    // The nested rows' list.
    { provide: ADW_LIST, useExisting: forwardRef(() => AdwExpanderRow) },
  ],
  host: {
    class: 'adw-expander-row expander',
    '[class.expanded]': 'expanded()',
    '[class.empty]': 'nestedRows().length === 0',
  },
})
export class AdwExpanderRow extends AdwActionRowBase implements AdwListHost {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwListStyles, __AdwActionRowStyles, __AdwRowsStyles);
  protected readonly nestedId = uniqueId('adw-expander-row-list');
  private readonly headerActivator = viewChild.required<ElementRef<HTMLButtonElement>>('activator');

  /** Whether the nested rows are shown (AdwExpanderRow:expanded). */
  readonly expanded = model(false);
  /** Whether the row can be expanded (AdwExpanderRow:enable-expansion). */
  readonly enableExpansion = model(true);
  /** Show a switch that sets `enableExpansion` (AdwExpanderRow:show-enable-switch). */
  readonly showEnableSwitch = input(false, { transform: booleanAttribute });

  private readonly allRows = contentChildren(ADW_LIST_ROW, { descendants: true });
  /** The nested rows (not those of further nested expander rows). */
  protected readonly nestedRows = computed(() => this.allRows().filter((r) => r.list === this));
  protected readonly headerActivatable = computed(() => this.enableExpansion() && !this.isDisabled());

  // AdwListHost for the nested rows: a plain list, never selectable.
  readonly selectionMode = signal<ListSelectionMode>('none').asReadonly();
  readonly tabStop = signal<AdwListRowBase | null>(null).asReadonly();

  isSelected(): boolean {
    return false;
  }

  rowClicked(): void {}

  /** Expands or collapses the row, as a click on its header does. */
  toggle(): void {
    if (!this.headerActivatable()) return;
    this.expanded.update((e) => !e);
  }

  /** @internal An expander row is no action row: its subtitle is not searched (adw-preferences-dialog.c). */
  override searchText(): RowSearchText {
    return { title: this.title(), subtitle: '' };
  }

  override focusTarget(): HTMLElement | null {
    return this.isDisabled() ? null : this.headerActivator().nativeElement;
  }

  protected setEnableExpansion(enable: boolean): void {
    // adw_expander_row_set_enable_expansion: expanding follows the switch.
    this.enableExpansion.set(enable);
    this.expanded.set(enable);
  }

  protected onNestedKeydown(event: KeyboardEvent): void {
    moveBetweenRows(event, this.nestedRows());
  }
}
