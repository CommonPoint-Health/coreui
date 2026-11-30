// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkframe.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, input } from '@angular/core';
import { __uniqueId as uniqueId } from 'commonpoint-health-coreui';

/**
 * A border around content with an optional label inside its top edge
 * (GtkFrame). With a label it is a `group` named by the label. The content is
 * clipped to the rounded corners, as GTK does.
 *
 * ```html
 * <cpui-frame label="Allergies">…</cpui-frame>
 * ```
 *
 * For a plain 1px border without the radius, use the global `.frame` class.
 */
@Component({
  selector: 'cpui-frame',
  exportAs: 'cpuiFrame',
  template: `
    @if (label()) {
      <span class="cpui-frame-label" [id]="labelId">{{ label() }}</span>
    }
    <div class="cpui-frame-child"><ng-content /></div>
  `,
  styleUrl: './frame.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-frame',
    '[attr.role]': 'label() ? "group" : null',
    '[attr.aria-labelledby]': 'label() ? labelId : null',
    '[attr.data-cpui-label-align]': 'labelAlign()',
  },
})
export class CpuiFrame {
  protected readonly labelId = uniqueId('cpui-frame-label');

  /** Text shown inside the top edge; also the group's accessible name. */
  readonly label = input<string>('');
  /** Inline position of the label (GtkFrame:label-xalign: 0, 0.5, 1). */
  readonly labelAlign = input<'start' | 'center' | 'end'>('start');
}
