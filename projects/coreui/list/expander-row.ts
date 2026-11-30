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
  signal,
  viewChild,
  output,
} from '@angular/core';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiSwitch } from 'commonpoint-health-coreui/switch';
import { CpuiActionRowBase, ROW_TITLE } from './action-row';
import {
  CPUI_LIST,
  CPUI_LIST_ROW,
  CpuiListHost,
  CpuiListRowBase,
  ListSelectionMode,
  moveBetweenRows,
  type RowSearchText,
} from './list-base';
import { __uniqueId as uniqueId, __loadStyles, __twoWay } from 'commonpoint-health-coreui';
import { __CpuiActionRowStyles } from './action-row-styles';
import { __CpuiListStyles } from './list-styles';
import { __CpuiRowsStyles } from './rows-styles';

/**
 * A row that reveals nested rows below it (CpuiExpanderRow; APG Disclosure).
 * The header is a button with `aria-expanded`; the nested rows form their own
 * list. Rows inside are ordinary rows (action rows, switch rows …).
 *
 * ```html
 * <cpui-boxed-list>
 *   <cpui-expander-row title="Vital signs" subtitle="Last taken 08:00" [(expanded)]="open">
 *     <cpui-action-row title="Heart rate" subtitle="72 bpm" property />
 *     <cpui-action-row title="Temperature" subtitle="36.8 °C" property />
 *   </cpui-expander-row>
 * </cpui-boxed-list>
 * ```
 *
 * `showEnableSwitch` adds a switch that turns the expansion on and off
 * (`[(enableExpansion)]`); while off, the row cannot be expanded.
 */
@Component({
  selector: 'cpui-expander-row',
  exportAs: 'cpuiExpanderRow',
  imports: [CpuiIcon, CpuiSwitch],
  template: `
    <div class="cpui-row header" [class.activatable]="headerActivatable()">
      <button #activator type="button" class="cpui-row-activator"
              [disabled]="!headerActivatable()"
              [attr.aria-expanded]="expandedState() ? 'true' : 'false'"
              [attr.aria-controls]="nestedId"
              [attr.aria-labelledby]="labelId()"
              [attr.aria-describedby]="descriptionId()"
              (click)="toggle()"></button>
      <div class="content">
        <div class="header">
          ${ROW_TITLE}
          <div class="suffixes">
            <ng-content select="[cpuiRowSuffix]" />
            @if (showEnableSwitch()) {
              <button cpui-switch [active]="enableExpansionState()" (activeChange)="setEnableExpansion($event)"
                      [disabled]="isDisabled()"
                      [attr.aria-labelledby]="labelId()" [attr.aria-describedby]="descriptionId()"></button>
            }
          </div>
          <cpui-icon class="expander-row-arrow" name="cpui-expander-arrow-symbolic" />
        </div>
      </div>
    </div>
    <div class="revealer" [class.revealed]="expandedState()">
      <div class="revealer-child">
        <div class="cpui-list nested" role="list" [id]="nestedId"
             [attr.hidden]="expandedState() ? null : 'until-found'"
             (beforematch)="expandedState.set(true)"
             (keydown)="onNestedKeydown($event)">
          <ng-content />
        </div>
      </div>
    </div>`,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: CPUI_LIST_ROW, useExisting: forwardRef(() => CpuiExpanderRow) },
    // The nested rows' list.
    { provide: CPUI_LIST, useExisting: forwardRef(() => CpuiExpanderRow) },
  ],
  host: {
    class: 'cpui-expander-row expander',
    '[class.expanded]': 'expandedState()',
    '[class.empty]': 'nestedRows().length === 0',
  },
})
export class CpuiExpanderRow extends CpuiActionRowBase implements CpuiListHost {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiListStyles, __CpuiActionRowStyles, __CpuiRowsStyles);
  protected readonly nestedId = uniqueId('cpui-expander-row-list');
  private readonly headerActivator = viewChild.required<ElementRef<HTMLButtonElement>>('activator');

  /** Whether the nested rows are shown (CpuiExpanderRow:expanded). */
  readonly expanded = input(false, { transform: booleanAttribute });
  readonly expandedChange = output<boolean>();
  /** Current `expanded`: follows the input; `set()` changes it from code and emits `expandedChange`. */
  readonly expandedState = __twoWay(this.expanded, this.expandedChange);
  /** Whether the row can be expanded (CpuiExpanderRow:enable-expansion). */
  readonly enableExpansion = input(true, { transform: booleanAttribute });
  readonly enableExpansionChange = output<boolean>();
  /** Current `enableExpansion`: follows the input; `set()` changes it from code and emits `enableExpansionChange`. */
  readonly enableExpansionState = __twoWay(this.enableExpansion, this.enableExpansionChange);
  /** Show a switch that sets `enableExpansion` (CpuiExpanderRow:show-enable-switch). */
  readonly showEnableSwitch = input(false, { transform: booleanAttribute });

  private readonly allRows = contentChildren(CPUI_LIST_ROW, { descendants: true });
  /** The nested rows (not those of further nested expander rows). */
  protected readonly nestedRows = computed(() => this.allRows().filter((r) => r.list === this));
  protected readonly headerActivatable = computed(() => this.enableExpansionState() && !this.isDisabled());

  // CpuiListHost for the nested rows: a plain list, never selectable.
  readonly selectionMode = signal<ListSelectionMode>('none').asReadonly();
  readonly tabStop = signal<CpuiListRowBase | null>(null).asReadonly();

  isSelected(): boolean {
    return false;
  }

  rowClicked(): void {}

  /** Expands or collapses the row, as a click on its header does. */
  toggle(): void {
    if (!this.headerActivatable()) return;
    this.expandedState.update((e) => !e);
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
    this.enableExpansionState.set(enable);
    this.expandedState.set(enable);
  }

  protected onNestedKeydown(event: KeyboardEvent): void {
    moveBetweenRows(event, this.nestedRows());
  }
}
