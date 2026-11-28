// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-window-title.c and adw-window-title.ui (LGPL-2.1-or-later),
// used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, input, numberAttribute } from '@angular/core';
import { __uniqueId as uniqueId, __loadStyles } from 'adwaita-clinical';
import { __AdwHeaderBarStyles } from './header-bar-styles';
import { __AdwToolbarsStyles } from './toolbars-styles';

/**
 * A title and subtitle for a header bar (AdwWindowTitle), each on one line
 * and ellipsized (the full text in a tooltip). Either is hidden while empty.
 *
 * ```html
 * <adw-header-bar>
 *   <adw-window-title title="Results" subtitle="Ward 4B · 12 patients" />
 * </adw-header-bar>
 * ```
 *
 * `headingLevel` makes the title a heading of that level (none by default,
 * as GTK's label); the header bar is then named by it.
 */
@Component({
  selector: 'adw-window-title',
  exportAs: 'adwWindowTitle',
  template: `
    <div class="box">
      @if (title()) {
        <span class="title" [id]="titleId" [attr.title]="title()"
              [attr.role]="headingLevel() ? 'heading' : null" [attr.aria-level]="headingLevel() || null">{{ title() }}</span>
      }
      @if (subtitle()) {
        <span class="subtitle" [attr.title]="subtitle()">{{ subtitle() }}</span>
      }
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'adw-window-title' },
})
export class AdwWindowTitle {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwToolbarsStyles, __AdwHeaderBarStyles);
  /** The id of the title element, for `aria-labelledby`. */
  readonly titleId = uniqueId('adw-window-title');

  /** The title (AdwWindowTitle:title). */
  readonly title = input<string>('');
  /** The subtitle, below the title in a smaller, dimmed font (AdwWindowTitle:subtitle). */
  readonly subtitle = input<string>('');
  /** Heading level (1–6) for the title; 0 / none: plain text. */
  readonly headingLevel = input(0, { transform: numberAttribute });
}
