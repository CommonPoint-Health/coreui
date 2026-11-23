// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-banner.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, input, output } from '@angular/core';
import { AdwButton } from 'adwaita-clinical/button';
import { __uniqueId as uniqueId } from 'adwaita-clinical/list';

/** AdwBannerButtonStyle. */
export type BannerButtonStyle = 'default' | 'suggested';

/**
 * A bar with a message and an optional button, shown at the top of a page
 * (AdwBanner), e.g. "Viewing a read-only copy" or "Connection lost".
 * Hidden until `revealed`; it slides in and out.
 *
 * ```html
 * <adw-banner title="This chart is open in another session" buttonLabel="Take Over"
 *             [revealed]="conflict()" (buttonClicked)="takeOver()" />
 * ```
 *
 * The title shows up to three lines (the full text in `title`); the button
 * moves below it when there is no room beside it.
 */
@Component({
  selector: 'adw-banner',
  exportAs: 'adwBanner',
  imports: [AdwButton],
  template: `
    <div class="revealer" [class.revealed]="revealed()" [attr.inert]="revealed() ? null : ''">
      <div class="revealer-child">
        <div class="content">
          <span class="title heading" [id]="titleId" [attr.title]="title()">{{ title() }}</span>
          @if (buttonLabel()) {
            <button adw-button [variant]="buttonStyle() === 'suggested' ? 'suggested' : 'default'"
                    (mousedown)="$event.preventDefault()" (click)="buttonClicked.emit()">
              {{ buttonLabel() }}
            </button>
          }
        </div>
      </div>
    </div>
  `,
  styleUrl: './banner.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-banner',
    role: 'group',
    '[attr.aria-labelledby]': 'titleId',
    '[attr.aria-hidden]': 'revealed() ? null : "true"',
  },
})
export class AdwBanner {
  protected readonly titleId = uniqueId('adw-banner-title');

  /** The message (AdwBanner:title). */
  readonly title = input<string>('');
  /** The button's label; no button without one (AdwBanner:button-label). */
  readonly buttonLabel = input<string>('');
  /** `default` or `suggested` (AdwBanner:button-style). */
  readonly buttonStyle = input<BannerButtonStyle>('default');
  /** Whether the banner is shown (AdwBanner:revealed). */
  readonly revealed = input(false, { transform: booleanAttribute });

  /** The button was clicked (AdwBanner::button-clicked). */
  readonly buttonClicked = output<void>();
}
