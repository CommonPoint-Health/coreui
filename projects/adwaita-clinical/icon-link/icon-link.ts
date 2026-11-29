// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtklinkbutton.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, input } from '@angular/core';
import { AdwIcon, type IconName } from 'adwaita-clinical/icon';
import { __AdwDisabledLink, __loadStyles } from 'adwaita-clinical';
import { __AdwIconLinkStyles } from './icon-link-styles';
import { __AdwLinkStyles } from 'adwaita-clinical/link';

/** Which side of the label the icon is on. */
export type IconLinkPosition = 'start' | 'end';

const NEW_TAB = $localize`:@@adw.icon-link.new-tab:(opens in a new tab)`;

/**
 * A link with an icon (GtkLinkButton plus an icon), on a native `<a>`.
 *
 * ```html
 * <a adw-icon-link iconName="document-open-symbolic" routerLink="/summary">Discharge summary</a>
 * <a adw-icon-link external href="https://portal.example.org">Lab portal</a>
 * ```
 *
 * The label has libadwaita's link colours and underline; the icon is never
 * underlined and is decorative. `iconPosition` puts the icon before (default)
 * or after the label. `external` is for links that leave the app: it opens
 * them in a new tab (`target="_blank"`, `rel="noopener noreferrer"`), adds
 * `external-link-symbolic` after the label and tells assistive technology
 * "(opens in a new tab)". `disabled` works as on `a[adw-link]`.
 */
@Component({
  selector: 'a[adw-icon-link]',
  exportAs: 'adwIconLink',
  imports: [AdwIcon],
  hostDirectives: [__AdwDisabledLink],
  template: `
    @if (iconName() && iconPosition() === 'start') {
      <adw-icon [name]="iconName()!" />
    }
    <span class="label"><ng-content /></span>
    @if (iconName() && iconPosition() === 'end') {
      <adw-icon [name]="iconName()!" />
    }
    @if (external()) {
      <adw-icon class="external" name="external-link-symbolic" />
      <span class="visually-hidden">{{ ' ' + newTab }}</span>
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-link adw-icon-link',
    '[class.visited]': 'visited()',
    '[attr.aria-disabled]': 'disabled() ? "true" : null',
    '[attr.tabindex]': 'disabled() ? "-1" : null',
    '[attr.target]': 'target()',
    '[attr.rel]': 'external() ? "noopener noreferrer" : null',
  },
})
export class AdwIconLink {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwLinkStyles, __AdwIconLinkStyles);
  /** The icon (decorative). */
  readonly iconName = input<IconName | null>(null);
  /** Before (`start`, default) or after (`end`) the label. */
  readonly iconPosition = input<IconLinkPosition>('start');
  /** A link out of the app: new tab, external-link icon, and an announcement. */
  readonly external = input(false, { transform: booleanAttribute });
  /** Draw in the visited colour (GtkLinkButton:visited); `:visited` also applies. */
  readonly visited = input(false, { transform: booleanAttribute });
  /** Disables the link (`aria-disabled`, out of the tab order, activation blocked). */
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly newTab = NEW_TAB;
  protected readonly target = computed(() => (this.external() ? '_blank' : null));
}
