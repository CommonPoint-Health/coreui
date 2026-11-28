// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from libadwaita src/adw-spinner.c and adw-spinner-paintable.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, input } from '@angular/core';
import { __optionalNumber } from 'adwaita-clinical';

const LOADING = $localize`:@@adw.spinner.label:Loading`;

/**
 * A loading indicator (AdwSpinner): libadwaita's growing and shrinking arc
 * over a faint ring, in the current text colour.
 *
 * ```html
 * <adw-spinner />                          <!-- 16px, "Loading" -->
 * <adw-spinner [size]="48" aria-label="Loading results" />
 * <button adw-button disabled><adw-spinner decorative /> Saving</button>
 * ```
 *
 * Size 16–64px (libadwaita's MIN_RADIUS / MAX_RADIUS); set it with `size` or
 * the `--ac-spinner-size` property. It is a busy `progressbar` named by
 * `label`; with `decorative` it is hidden from assistive technology (when
 * the surrounding text already says what is happening). Under reduced
 * motion it shows libadwaita's resting frame and does not move.
 */
@Component({
  selector: 'adw-spinner',
  exportAs: 'adwSpinner',
  template: `
    <svg class="adw-spinner-svg" viewBox="0 0 16 16" focusable="false" aria-hidden="true">
      <circle class="adw-spinner-ring" cx="8" cy="8" r="7" />
      <g class="adw-spinner-rotor">
        <circle class="adw-spinner-arc" cx="8" cy="8" r="7" pathLength="360" />
      </g>
    </svg>
  `,
  styleUrl: './spinner.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-spinner',
    '[attr.role]': 'decorative() ? null : "progressbar"',
    '[attr.aria-label]': 'decorative() ? null : ariaLabel()',
    '[attr.aria-busy]': 'decorative() ? null : "true"',
    '[attr.aria-hidden]': 'decorative() ? "true" : null',
    '[style.--ac-spinner-size.px]': 'clampedSize()',
  },
})
export class AdwSpinner {
  /** Size in px, 16–64; null uses `--ac-spinner-size` (16px). */
  readonly size = input<number | null, unknown>(null, {
    transform: __optionalNumber,
  });
  /** Accessible name. */
  readonly ariaLabel = input<string>(LOADING, { alias: 'aria-label' });
  /** Hide it from assistive technology. */
  readonly decorative = input(false, { transform: booleanAttribute });

  protected readonly clampedSize = computed(() => {
    const s = this.size();
    return s === null || Number.isNaN(s) ? null : Math.min(64, Math.max(16, s));
  });
}
