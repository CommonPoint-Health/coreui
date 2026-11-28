// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from libadwaita src/stylesheet/widgets/_linked.scss (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { Directive, input } from '@angular/core';

/**
 * Joins buttons and entries into one visual group, like GTK's `.linked`
 * style class. The styles are global (`styles/_linked.scss`, emitted by
 * `adw.core`), so `class="linked"` works too; the directive adds a typed
 * `orientation` input.
 *
 * ```html
 * <div adwLinked role="group" aria-label="Alignment">
 *   <button adw-button>Left</button><button adw-button>Center</button>
 * </div>
 * ```
 *
 * Grouping is visual only. Give the container `role="group"` and a label
 * (or use a toolbar / toggle group) when the grouping has meaning.
 */
@Directive({
  selector: '[adwLinked]',
  exportAs: 'adwLinked',
  host: {
    class: 'linked',
    '[class.vertical]': 'orientation() === "vertical"',
  },
})
export class AdwLinked {
  /** `vertical` stacks the children (GTK `.linked.vertical`). */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
}
