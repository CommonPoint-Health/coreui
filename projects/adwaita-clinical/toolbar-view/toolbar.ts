// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from libadwaita src/stylesheet/widgets/_toolbars.scss (.toolbar) (LGPL-2.1-or-later),
// used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, input } from '@angular/core';
import { __AdwToolbarViewStyles } from './toolbar-view-styles';
import { __loadStyles } from 'adwaita-clinical';
import { __AdwToolbarsStyles } from 'adwaita-clinical/header-bar';

/**
 * A row of buttons and other controls (libadwaita's `.toolbar` box): 6px
 * padding and spacing, image buttons flat. As a top or bottom bar of an
 * `adw-toolbar-view`, or `osd` over content (e.g. image controls).
 *
 * ```html
 * <adw-toolbar adwBottomBar aria-label="Formatting">
 *   <button adw-button aria-label="Bold"><adw-icon name="format-text-bold-symbolic" /></button>
 * </adw-toolbar>
 * ```
 *
 * With a `label` it is a named group. It is not an APG toolbar (one tab stop,
 * arrow keys): as in GTK, each control is a tab stop.
 */
@Component({
  selector: 'adw-toolbar',
  exportAs: 'adwToolbar',
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-toolbar toolbar',
    '[class.osd]': 'osd()',
    '[attr.role]': 'ariaLabel() ? "group" : null',
    '[attr.aria-label]': 'ariaLabel() || null',
  },
})
export class AdwToolbar {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwToolbarsStyles, __AdwToolbarViewStyles);
  /** A stand-alone OSD toolbar over content (`.toolbar.osd`). */
  readonly osd = input(false, { transform: booleanAttribute });
  /** Names the toolbar (role group). */
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
}
