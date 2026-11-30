// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from libadwaita src/adw-button-content.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, input } from '@angular/core';
import { CpuiIcon, IconName } from 'commonpoint-health-coreui/icon';

/**
 * Icon and label inside a button (CpuiButtonContent). The containing
 * `cpui-button` gets the `.image-text-button` class.
 *
 * ```html
 * <button cpui-button><cpui-button-content iconName="document-open-symbolic" label="Open" /></button>
 * ```
 *
 * The label is the button's accessible name. With `canShrink` it is cut with
 * an ellipsis when space runs out; the full text stays in the accessible name
 * and shows on hover.
 */
@Component({
  selector: 'cpui-button-content',
  exportAs: 'cpuiButtonContent',
  imports: [CpuiIcon],
  template: `
    @if (iconName(); as icon) {
      <cpui-icon [name]="icon" />
    }
    <span class="cpui-button-content-label" [attr.title]="canShrink() ? label() : null">{{ label() }}</span>
  `,
  styleUrl: './button-content.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-button-content',
    '[class.can-shrink]': 'canShrink()',
  },
})
export class CpuiButtonContent {
  /** Icon name (CpuiButtonContent:icon-name). */
  readonly iconName = input<IconName>();
  /** Label text (CpuiButtonContent:label). */
  readonly label = input('');
  /** Let the label ellipsize when the button is narrow (CpuiButtonContent:can-shrink). */
  readonly canShrink = input(false, { transform: booleanAttribute });
}
