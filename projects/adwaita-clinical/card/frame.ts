// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkframe.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, input } from '@angular/core';
import { __uniqueId as uniqueId } from 'adwaita-clinical';

/**
 * A border around content with an optional label inside its top edge
 * (GtkFrame). With a label it is a `group` named by the label. The content is
 * clipped to the rounded corners, as GTK does.
 *
 * ```html
 * <adw-frame label="Allergies">…</adw-frame>
 * ```
 *
 * For a plain 1px border without the radius, use the global `.frame` class.
 */
@Component({
  selector: 'adw-frame',
  exportAs: 'adwFrame',
  template: `
    @if (label()) {
      <span class="adw-frame-label" [id]="labelId">{{ label() }}</span>
    }
    <div class="adw-frame-child"><ng-content /></div>
  `,
  styleUrl: './frame.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-frame',
    '[attr.role]': 'label() ? "group" : null',
    '[attr.aria-labelledby]': 'label() ? labelId : null',
    '[attr.data-ac-label-align]': 'labelAlign()',
  },
})
export class AdwFrame {
  protected readonly labelId = uniqueId('adw-frame-label');

  /** Text shown inside the top edge; also the group's accessible name. */
  readonly label = input<string>('');
  /** Inline position of the label (GtkFrame:label-xalign: 0, 0.5, 1). */
  readonly labelAlign = input<'start' | 'center' | 'end'>('start');
}
