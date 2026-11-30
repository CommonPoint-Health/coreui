// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkseparator.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, input } from '@angular/core';

export type SeparatorOrientation = 'horizontal' | 'vertical';

/**
 * A 1px line between content (GtkSeparator) on a native `<hr>`, which keeps
 * the `separator` role. A vertical separator stretches across its flex or
 * grid row. `spacer` turns it into empty space (12px) with no role.
 *
 * ```html
 * <hr cpui-separator />
 * <hr cpui-separator orientation="vertical" />
 * ```
 */
@Component({
  selector: 'hr[cpui-separator]',
  exportAs: 'cpuiSeparator',
  template: '',
  styleUrl: './separator.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-separator',
    '[class.horizontal]': 'orientation() === "horizontal"',
    '[class.vertical]': 'orientation() === "vertical"',
    '[class.spacer]': 'spacer()',
    // <hr> is horizontal by default; only the vertical one needs saying.
    '[attr.aria-orientation]': '!spacer() && orientation() === "vertical" ? "vertical" : null',
    '[attr.role]': 'spacer() ? "none" : null',
  },
})
export class CpuiSeparator {
  /** `horizontal` (a line across) or `vertical` (a line down). */
  readonly orientation = input<SeparatorOrientation>('horizontal');
  /** Empty space instead of a line (`.spacer`), hidden from assistive technology. */
  readonly spacer = input(false, { transform: booleanAttribute });
}
