// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtklistbox.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, forwardRef, input } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { CPUI_LIST, CpuiListBase } from './list-base';
import { __CpuiListStyles } from './list-styles';
import { __loadStyles } from 'commonpoint-health-coreui';

/**
 * A plain list of rows (GtkListBox) on the view background.
 *
 * ```html
 * <cpui-list-box separators>
 *   <cpui-action-row title="Heart rate" subtitle="72 bpm" />
 * </cpui-list-box>
 * ```
 *
 * With `selectionMode="none"` (default) it is a `list` of `listitem` rows; rows
 * can hold controls, and Up / Down / Home / End move between activatable rows.
 * With `single`, `browse` or `multiple` it is an APG listbox: rows are options
 * (no controls inside), `[(value)]` or Angular forms hold the selection.
 */
@Component({
  selector: 'cpui-list-box',
  exportAs: 'cpuiListBox',
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: CPUI_LIST, useExisting: forwardRef(() => CpuiListBox) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CpuiListBox), multi: true },
  ],
  host: {
    '[class.separators]': 'separators()',
    '[class.rich-list]': 'richList()',
  },
})
export class CpuiListBox extends CpuiListBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiListStyles);
  /** A line between rows (`.separators`). */
  readonly separators = input(false, { transform: booleanAttribute });
  /** Taller, padded rows for rows holding several widgets (`.rich-list`). */
  readonly richList = input(false, { transform: booleanAttribute });
}

/**
 * libadwaita's boxed list (`list.boxed-list`): rows on a card, the usual
 * container for action rows. `separate` gives each row its own card
 * (`.boxed-list-separate`). Same roles, keyboard and selection as CpuiListBox.
 *
 * ```html
 * <cpui-boxed-list>
 *   <cpui-action-row title="Notifications">
 *     <button cpui-switch cpuiRowSuffix cpuiActivatableWidget></button>
 *   </cpui-action-row>
 * </cpui-boxed-list>
 * ```
 */
@Component({
  selector: 'cpui-boxed-list',
  exportAs: 'cpuiBoxedList',
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: CPUI_LIST, useExisting: forwardRef(() => CpuiBoxedList) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CpuiBoxedList), multi: true },
  ],
  host: {
    '[class.boxed-list]': '!separate()',
    '[class.boxed-list-separate]': 'separate()',
  },
})
export class CpuiBoxedList extends CpuiListBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiListStyles);
  /** Each row as its own card (`.boxed-list-separate`). */
  readonly separate = input(false, { transform: booleanAttribute });
}
