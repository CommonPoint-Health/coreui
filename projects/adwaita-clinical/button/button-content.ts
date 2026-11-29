// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from libadwaita src/adw-button-content.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, input } from '@angular/core';
import { AdwIcon, IconName } from 'adwaita-clinical/icon';

/**
 * Icon and label inside a button (AdwButtonContent). The containing
 * `adw-button` gets the `.image-text-button` class.
 *
 * ```html
 * <button adw-button><adw-button-content iconName="document-open-symbolic" label="Open" /></button>
 * ```
 *
 * The label is the button's accessible name. With `canShrink` it is cut with
 * an ellipsis when space runs out; the full text stays in the accessible name
 * and shows on hover.
 */
@Component({
  selector: 'adw-button-content',
  exportAs: 'adwButtonContent',
  imports: [AdwIcon],
  template: `
    @if (iconName(); as icon) {
      <adw-icon [name]="icon" />
    }
    <span class="adw-button-content-label" [attr.title]="canShrink() ? label() : null">{{ label() }}</span>
  `,
  styleUrl: './button-content.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-button-content',
    '[class.can-shrink]': 'canShrink()',
  },
})
export class AdwButtonContent {
  /** Icon name (AdwButtonContent:icon-name). */
  readonly iconName = input<IconName>();
  /** Label text (AdwButtonContent:label). */
  readonly label = input('');
  /** Let the label ellipsize when the button is narrow (AdwButtonContent:can-shrink). */
  readonly canShrink = input(false, { transform: booleanAttribute });
}
