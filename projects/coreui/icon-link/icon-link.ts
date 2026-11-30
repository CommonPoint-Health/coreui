// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtklinkbutton.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, input } from '@angular/core';
import { CpuiIcon, type IconName } from 'commonpoint-health-coreui/icon';
import { __CpuiDisabledLink, __loadStyles } from 'commonpoint-health-coreui';
import { __CpuiIconLinkStyles } from './icon-link-styles';
import { __CpuiLinkStyles } from 'commonpoint-health-coreui/link';

/** Which side of the label the icon is on. */
export type IconLinkPosition = 'start' | 'end';

const NEW_TAB = $localize`:@@cpui.icon-link.new-tab:(opens in a new tab)`;

/**
 * A link with an icon (GtkLinkButton plus an icon), on a native `<a>`.
 *
 * ```html
 * <a cpui-icon-link iconName="document-open-symbolic" routerLink="/summary">Discharge summary</a>
 * <a cpui-icon-link external href="https://portal.example.org">Lab portal</a>
 * ```
 *
 * The label has libadwaita's link colours and underline; the icon is never
 * underlined and is decorative. `iconPosition` puts the icon before (default)
 * or after the label. `external` is for links that leave the app: it opens
 * them in a new tab (`target="_blank"`, `rel="noopener noreferrer"`), adds
 * `external-link-symbolic` after the label and tells assistive technology
 * "(opens in a new tab)". `disabled` works as on `a[cpui-link]`.
 */
@Component({
  selector: 'a[cpui-icon-link]',
  exportAs: 'cpuiIconLink',
  imports: [CpuiIcon],
  hostDirectives: [__CpuiDisabledLink],
  template: `
    @if (iconName() && iconPosition() === 'start') {
      <cpui-icon [name]="iconName()!" />
    }
    <span class="label"><ng-content /></span>
    @if (iconName() && iconPosition() === 'end') {
      <cpui-icon [name]="iconName()!" />
    }
    @if (external()) {
      <cpui-icon class="external" name="external-link-symbolic" />
      <span class="visually-hidden">{{ ' ' + newTab }}</span>
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-link cpui-icon-link',
    '[class.visited]': 'visited()',
    '[attr.aria-disabled]': 'disabled() ? "true" : null',
    '[attr.tabindex]': 'disabled() ? "-1" : null',
    '[attr.target]': 'target()',
    '[attr.rel]': 'external() ? "noopener noreferrer" : null',
  },
})
export class CpuiIconLink {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiLinkStyles, __CpuiIconLinkStyles);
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
