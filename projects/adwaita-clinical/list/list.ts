// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtklistbox.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, forwardRef, input } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { ADW_LIST, AdwListBase } from './list-base';
import { __AdwListStyles } from './list-styles';
import { __loadStyles } from 'adwaita-clinical';

/**
 * A plain list of rows (GtkListBox) on the view background.
 *
 * ```html
 * <adw-list-box separators>
 *   <adw-action-row title="Heart rate" subtitle="72 bpm" />
 * </adw-list-box>
 * ```
 *
 * With `selectionMode="none"` (default) it is a `list` of `listitem` rows; rows
 * can hold controls, and Up / Down / Home / End move between activatable rows.
 * With `single`, `browse` or `multiple` it is an APG listbox: rows are options
 * (no controls inside), `[(value)]` or Angular forms hold the selection.
 */
@Component({
  selector: 'adw-list-box',
  exportAs: 'adwListBox',
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: ADW_LIST, useExisting: forwardRef(() => AdwListBox) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwListBox), multi: true },
  ],
  host: {
    '[class.separators]': 'separators()',
    '[class.rich-list]': 'richList()',
  },
})
export class AdwListBox extends AdwListBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwListStyles);
  /** A line between rows (`.separators`). */
  readonly separators = input(false, { transform: booleanAttribute });
  /** Taller, padded rows for rows holding several widgets (`.rich-list`). */
  readonly richList = input(false, { transform: booleanAttribute });
}

/**
 * libadwaita's boxed list (`list.boxed-list`): rows on a card, the usual
 * container for action rows. `separate` gives each row its own card
 * (`.boxed-list-separate`). Same roles, keyboard and selection as AdwListBox.
 *
 * ```html
 * <adw-boxed-list>
 *   <adw-action-row title="Notifications">
 *     <button adw-switch adwRowSuffix adwActivatableWidget></button>
 *   </adw-action-row>
 * </adw-boxed-list>
 * ```
 */
@Component({
  selector: 'adw-boxed-list',
  exportAs: 'adwBoxedList',
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: ADW_LIST, useExisting: forwardRef(() => AdwBoxedList) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwBoxedList), multi: true },
  ],
  host: {
    '[class.boxed-list]': '!separate()',
    '[class.boxed-list-separate]': 'separate()',
  },
})
export class AdwBoxedList extends AdwListBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwListStyles);
  /** Each row as its own card (`.boxed-list-separate`). */
  readonly separate = input(false, { transform: booleanAttribute });
}
