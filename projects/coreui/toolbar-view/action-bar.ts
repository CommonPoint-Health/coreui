// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkactionbar.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, Directive, ViewEncapsulation, booleanAttribute, input } from '@angular/core';
import { __CpuiToolbarViewStyles } from './toolbar-view-styles';
import { __loadStyles } from 'commonpoint-health-coreui';
import { __CpuiToolbarsStyles } from 'commonpoint-health-coreui/header-bar';

/** Content for the start of an action bar (gtk_action_bar_pack_start). */
@Directive({ selector: '[cpuiActionBarStart]' })
export class CpuiActionBarStart {}

/** Content for the end of an action bar (gtk_action_bar_pack_end). */
@Directive({ selector: '[cpuiActionBarEnd]' })
export class CpuiActionBarEnd {}

/**
 * A bar of actions at the bottom of a page (GtkActionBar): content marked
 * `cpuiActionBarStart` / `cpuiActionBarEnd` at the sides, anything else in the
 * centre. It slides in and out with `revealed`.
 *
 * ```html
 * <cpui-action-bar cpuiBottomBar [revealed]="selection().length > 0">
 *   <button cpui-button cpuiActionBarStart>Select All</button>
 *   <span class="dimmed">{{ selection().length }} selected</span>
 *   <button cpui-button cpuiActionBarEnd variant="destructive">Discontinue</button>
 * </cpui-action-bar>
 * ```
 */
@Component({
  selector: 'cpui-action-bar',
  exportAs: 'cpuiActionBar',
  template: `
    <div class="revealer" [class.revealed]="revealed()" [attr.inert]="revealed() ? null : ''">
      <div class="revealer-child">
        <div class="box" data-cpui-toolbar>
          <div class="start"><ng-content select="[cpuiActionBarStart]" /></div>
          <div class="center"><ng-content /></div>
          <div class="end"><ng-content select="[cpuiActionBarEnd]" /></div>
        </div>
      </div>
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-action-bar',
    '[attr.aria-hidden]': 'revealed() ? null : "true"',
  },
})
export class CpuiActionBar {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiToolbarsStyles, __CpuiToolbarViewStyles);
  /** Show the bar; it slides up and down (GtkActionBar:revealed). */
  readonly revealed = input(true, { transform: booleanAttribute });
}
