// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-window-title.c and adw-window-title.ui (LGPL-2.1-or-later),
// used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, input, numberAttribute } from '@angular/core';
import { __uniqueId as uniqueId, __loadStyles } from 'commonpoint-health-coreui';
import { __CpuiHeaderBarStyles } from './header-bar-styles';
import { __CpuiToolbarsStyles } from './toolbars-styles';

/**
 * A title and subtitle for a header bar (CpuiWindowTitle), each on one line
 * and ellipsized (the full text in a tooltip). Either is hidden while empty.
 *
 * ```html
 * <cpui-header-bar>
 *   <cpui-window-title title="Results" subtitle="Ward 4B · 12 patients" />
 * </cpui-header-bar>
 * ```
 *
 * `headingLevel` makes the title a heading of that level (none by default,
 * as GTK's label); the header bar is then named by it.
 */
@Component({
  selector: 'cpui-window-title',
  exportAs: 'cpuiWindowTitle',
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
  host: { class: 'cpui-window-title' },
})
export class CpuiWindowTitle {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiToolbarsStyles, __CpuiHeaderBarStyles);
  /** The id of the title element, for `aria-labelledby`. */
  readonly titleId = uniqueId('cpui-window-title');

  /** The title (CpuiWindowTitle:title). */
  readonly title = input<string>('');
  /** The subtitle, below the title in a smaller, dimmed font (CpuiWindowTitle:subtitle). */
  readonly subtitle = input<string>('');
  /** Heading level (1–6) for the title; 0 / none: plain text. */
  readonly headingLevel = input(0, { transform: numberAttribute });
}
