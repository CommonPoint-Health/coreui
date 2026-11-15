// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-preferences-page.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, Directive, ViewEncapsulation, booleanAttribute, input } from '@angular/core';
import { AdwClamp } from 'adwaita-clinical/layout';
import { ɵuniqueId as uniqueId } from 'adwaita-clinical/list';

/** A banner shown above a preferences page's scrolling content (AdwPreferencesPage:banner). */
@Directive({ selector: '[adwBanner]', host: { class: 'adw-page-banner' } })
export class AdwPageBanner {}

/**
 * A scrolling page of preferences groups (AdwPreferencesPage). The content is
 * clamped to a readable width and centred (AdwClamp, 600 / 400). `title` names the page (for a
 * view switcher or dialog); `description` is shown at the top.
 *
 * ```html
 * <adw-preferences-page title="Alerts" description="Changes apply to all your devices.">
 *   <adw-preferences-group title="Notifications">…</adw-preferences-group>
 *   <adw-preferences-group title="Sounds">…</adw-preferences-group>
 * </adw-preferences-page>
 * ```
 *
 * The page scrolls itself: give it a height (e.g. inside a flex column).
 */
@Component({
  selector: 'adw-preferences-page',
  exportAs: 'adwPreferencesPage',
  imports: [AdwClamp],
  template: `
    <ng-content select="[adwBanner]" />
    <div class="scrolled-window">
      <adw-clamp class="clamp">
        <div class="box">
          @if (description()) {
            <p class="description body" [class.centered]="descriptionCentered()" [id]="descriptionId">
              {{ description() }}
            </p>
          }
          <ng-content />
        </div>
      </adw-clamp>
    </div>
  `,
  styleUrl: './preferences.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-preferences-page',
    role: 'group',
    '[attr.aria-label]': 'title() || null',
    '[attr.aria-describedby]': 'description() ? descriptionId : null',
  },
})
export class AdwPreferencesPage {
  protected readonly descriptionId = uniqueId('adw-preferences-page-description');

  /** The page's name (AdwPreferencesPage:title); not shown on the page itself. */
  readonly title = input<string>('');
  /** Text at the top of the page. */
  readonly description = input<string>('');
  /** Centre the description (AdwPreferencesPage:description-centered). */
  readonly descriptionCentered = input(false, { transform: booleanAttribute });
}
