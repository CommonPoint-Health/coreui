// SPDX-License-Identifier: LGPL-3.0-or-later
// Not in libadwaita: shape from _buttons.scss `.pill` and the indicator bin's badge, colours from the
// semantic colours (decision 0054).
import { ChangeDetectionStrategy, Component, ViewEncapsulation, input } from '@angular/core';
import { AdwIcon, type IconName } from 'adwaita-clinical/icon';

/** The colour of a badge: neutral, the accent, or one of the semantic colours. */
export type BadgeVariant = 'neutral' | 'accent' | 'success' | 'warning' | 'error';

/**
 * An inline status label ("Signed", "Critical", "Due today").
 *
 * ```html
 * <adw-badge variant="error">Critical</adw-badge>
 * <adw-badge variant="success" iconName="circle-check-symbolic">Verified</adw-badge>
 * ```
 *
 * A pill tinted with the variant's colour; the text uses the standalone
 * colour (`--success-color` …), which reaches AA. It is plain text to
 * assistive technology: write the label so it makes sense read in line.
 * Counts on icons belong in `adw-indicator-bin`.
 */
@Component({
  selector: 'adw-badge',
  exportAs: 'adwBadge',
  imports: [AdwIcon],
  template: `
    @if (iconName(); as icon) {
      <adw-icon [name]="icon" />
    }
    <span class="label"><ng-content /></span>
  `,
  styleUrl: './badge.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-badge',
    '[class.accent]': "variant() === 'accent'",
    '[class.success]': "variant() === 'success'",
    '[class.warning]': "variant() === 'warning'",
    '[class.error]': "variant() === 'error'",
  },
})
export class AdwBadge {
  /** The colour (default neutral). */
  readonly variant = input<BadgeVariant>('neutral');
  /** A leading icon. Decorative: the label carries the meaning. */
  readonly iconName = input<IconName | null>(null);
}
