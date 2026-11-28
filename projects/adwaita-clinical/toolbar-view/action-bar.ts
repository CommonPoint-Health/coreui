// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkactionbar.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, Directive, ViewEncapsulation, booleanAttribute, input } from '@angular/core';
import { __AdwToolbarViewStyles } from './toolbar-view-styles';
import { __loadStyles } from 'adwaita-clinical';
import { __AdwToolbarsStyles } from 'adwaita-clinical/header-bar';

/** Content for the start of an action bar (gtk_action_bar_pack_start). */
@Directive({ selector: '[adwActionBarStart]' })
export class AdwActionBarStart {}

/** Content for the end of an action bar (gtk_action_bar_pack_end). */
@Directive({ selector: '[adwActionBarEnd]' })
export class AdwActionBarEnd {}

/**
 * A bar of actions at the bottom of a page (GtkActionBar): content marked
 * `adwActionBarStart` / `adwActionBarEnd` at the sides, anything else in the
 * centre. It slides in and out with `revealed`.
 *
 * ```html
 * <adw-action-bar adwBottomBar [revealed]="selection().length > 0">
 *   <button adw-button adwActionBarStart>Select All</button>
 *   <span class="dimmed">{{ selection().length }} selected</span>
 *   <button adw-button adwActionBarEnd variant="destructive">Discontinue</button>
 * </adw-action-bar>
 * ```
 */
@Component({
  selector: 'adw-action-bar',
  exportAs: 'adwActionBar',
  template: `
    <div class="revealer" [class.revealed]="revealed()" [attr.inert]="revealed() ? null : ''">
      <div class="revealer-child">
        <div class="box" data-ac-toolbar>
          <div class="start"><ng-content select="[adwActionBarStart]" /></div>
          <div class="center"><ng-content /></div>
          <div class="end"><ng-content select="[adwActionBarEnd]" /></div>
        </div>
      </div>
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-action-bar',
    '[attr.aria-hidden]': 'revealed() ? null : "true"',
  },
})
export class AdwActionBar {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwToolbarsStyles, __AdwToolbarViewStyles);
  /** Show the bar; it slides up and down (GtkActionBar:revealed). */
  readonly revealed = input(true, { transform: booleanAttribute });
}
