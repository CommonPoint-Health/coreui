// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-banner.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, input, output } from '@angular/core';
import { AdwButton } from 'adwaita-clinical/button';
import { AdwIcon, type IconName } from 'adwaita-clinical/icon';
import { __uniqueId as uniqueId } from 'adwaita-clinical';

/** AdwBannerButtonStyle. */
export type BannerButtonStyle = 'default' | 'suggested';

/**
 * Not in libadwaita (decision 0068): how urgent the message is. `default` is
 * libadwaita's banner (tinted with --banner-color); the others tint it with the
 * status colour and add an icon. `urgent` and `critical` are the clinical levels
 * above `warning`.
 */
export type BannerVariant = 'default' | 'success' | 'warning' | 'error' | 'urgent' | 'critical';

// The same icons and names as AdwToast's variants.
const STATUS: Record<Exclude<BannerVariant, 'default'>, { icon: IconName; label: () => string }> = {
  success: { icon: 'circle-check-symbolic', label: () => $localize`:@@adw.status.success:Success` },
  warning: { icon: 'dialog-warning-symbolic', label: () => $localize`:@@adw.status.warning:Warning` },
  error: { icon: 'dialog-error-symbolic', label: () => $localize`:@@adw.status.error:Error` },
  urgent: { icon: 'alarm-clock-symbolic', label: () => $localize`:@@adw.status.urgent:Urgent` },
  critical: { icon: 'dialog-error-symbolic', label: () => $localize`:@@adw.status.critical:Critical` },
};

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
 * moves below it when there is no room beside it. `variant` colours it by
 * status (success, warning, error, urgent, critical) and adds an icon whose
 * name is read before the title.
 */
@Component({
  selector: 'adw-banner',
  exportAs: 'adwBanner',
  imports: [AdwButton, AdwIcon],
  template: `
    <div class="revealer" [class.revealed]="revealed()" [attr.inert]="revealed() ? null : ''">
      <div class="revealer-child">
        <div class="content">
          <span class="title heading" [id]="titleId" [attr.title]="title()"
            >@if (status(); as s) {<adw-icon class="status-icon" [name]="s.icon" [label]="s.label" />}{{ title() }}</span
          >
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
    '[attr.data-ac-variant]': 'variant() === "default" ? null : variant()',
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
  /** Status colour and icon (decision 0068). */
  readonly variant = input<BannerVariant>('default');
  /** Whether the banner is shown (AdwBanner:revealed). */
  readonly revealed = input(false, { transform: booleanAttribute });

  protected readonly status = computed(() => {
    const v = this.variant();
    return v === 'default' ? null : { icon: STATUS[v].icon, label: STATUS[v].label() };
  });

  /** The button was clicked (AdwBanner::button-clicked). */
  readonly buttonClicked = output<void>();
}
