// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from libadwaita src/stylesheet/widgets/_toolbars.scss (.toolbar) (LGPL-2.1-or-later),
// used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, input } from '@angular/core';
import { __CpuiToolbarViewStyles } from './toolbar-view-styles';
import { __loadStyles } from 'commonpoint-health-coreui';
import { __CpuiToolbarsStyles } from 'commonpoint-health-coreui/header-bar';

/**
 * A row of buttons and other controls (libadwaita's `.toolbar` box): 6px
 * padding and spacing, image buttons flat. As a top or bottom bar of an
 * `cpui-toolbar-view`, or `osd` over content (e.g. image controls).
 *
 * ```html
 * <cpui-toolbar cpuiBottomBar aria-label="Formatting">
 *   <button cpui-button aria-label="Bold"><cpui-icon name="format-text-bold-symbolic" /></button>
 * </cpui-toolbar>
 * ```
 *
 * With a `label` it is a named group. It is not an APG toolbar (one tab stop,
 * arrow keys): as in GTK, each control is a tab stop.
 */
@Component({
  selector: 'cpui-toolbar',
  exportAs: 'cpuiToolbar',
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-toolbar toolbar',
    '[class.osd]': 'osd()',
    '[attr.role]': 'ariaLabel() ? "group" : null',
    '[attr.aria-label]': 'ariaLabel() || null',
  },
})
export class CpuiToolbar {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiToolbarsStyles, __CpuiToolbarViewStyles);
  /** A stand-alone OSD toolbar over content (`.toolbar.osd`). */
  readonly osd = input(false, { transform: booleanAttribute });
  /** Names the toolbar (role group). */
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
}
