// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-banner.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, input, output } from '@angular/core';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { __STATUS_ICONS, __statusLabel, __uniqueId as uniqueId } from 'commonpoint-health-coreui';

/** CpuiBannerButtonStyle. */
export type BannerButtonStyle = 'default' | 'suggested';

/**
 * Not in libadwaita (decision 0068): how urgent the message is. `default` is
 * libadwaita's banner (tinted with --banner-color); the others tint it with the
 * status colour and add an icon. `urgent` and `critical` are the clinical levels
 * above `warning`.
 */
export type BannerVariant = 'default' | 'success' | 'warning' | 'error' | 'urgent' | 'critical';


/**
 * A bar with a message and an optional button, shown at the top of a page
 * (CpuiBanner), e.g. "Viewing a read-only copy" or "Connection lost".
 * Hidden until `revealed`; it slides in and out.
 *
 * ```html
 * <cpui-banner title="This chart is open in another session" buttonLabel="Take Over"
 *             [revealed]="conflict()" (buttonClicked)="takeOver()" />
 * ```
 *
 * The title shows up to three lines (the full text in `title`); the button
 * moves below it when there is no room beside it. `variant` colours it by
 * status (success, warning, error, urgent, critical) and adds an icon whose
 * name is read before the title.
 */
@Component({
  selector: 'cpui-banner',
  exportAs: 'cpuiBanner',
  imports: [CpuiButton, CpuiIcon],
  template: `
    <div class="revealer" [class.revealed]="revealed()" [attr.inert]="revealed() ? null : ''">
      <div class="revealer-child">
        <div class="content">
          <span class="title heading" [id]="titleId" [attr.title]="title()"
            >@if (status(); as s) {<cpui-icon class="status-icon" [name]="s.icon" [label]="s.label" />}{{ title() }}</span
          >
          @if (buttonLabel()) {
            <button cpui-button [variant]="buttonStyle() === 'suggested' ? 'suggested' : 'default'"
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
    class: 'cpui-banner',
    role: 'group',
    '[attr.aria-labelledby]': 'titleId',
    '[attr.aria-hidden]': 'revealed() ? null : "true"',
    '[attr.data-cpui-variant]': 'variant() === "default" ? null : variant()',
  },
})
export class CpuiBanner {
  protected readonly titleId = uniqueId('cpui-banner-title');

  /** The message (CpuiBanner:title). */
  readonly title = input<string>('');
  /** The button's label; no button without one (CpuiBanner:button-label). */
  readonly buttonLabel = input<string>('');
  /** `default` or `suggested` (CpuiBanner:button-style). */
  readonly buttonStyle = input<BannerButtonStyle>('default');
  /** Status colour and icon (decision 0068). */
  readonly variant = input<BannerVariant>('default');
  /** Whether the banner is shown (CpuiBanner:revealed). */
  readonly revealed = input(false, { transform: booleanAttribute });

  protected readonly status = computed(() => {
    const v = this.variant();
    return v === 'default' ? null : { icon: __STATUS_ICONS[v], label: __statusLabel(v) };
  });

  /** The button was clicked (CpuiBanner::button-clicked). */
  readonly buttonClicked = output<void>();
}
