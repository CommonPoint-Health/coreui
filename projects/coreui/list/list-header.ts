// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtklistheaderwidget.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { CPUI_LIST } from './list-base';
import { __CpuiListStyles } from './list-styles';
import { __loadStyles } from 'commonpoint-health-coreui';

function optionalLevel(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 6 ? n : null;
}

/**
 * A section header between the rows of an `cpui-list-box` (GtkListView's
 * `header`, GtkListHeader), in bold above its section.
 *
 * ```html
 * <cpui-list-box>
 *   <cpui-list-header headingLevel="3">Morning</cpui-list-header>
 *   <cpui-action-row title="Paracetamol" subtitle="08:00" />
 *   <cpui-list-header headingLevel="3">Evening</cpui-list-header>
 *   <cpui-action-row title="Enoxaparin" subtitle="20:00" />
 * </cpui-list-box>
 * ```
 *
 * Headers are not rows: arrow keys and selection skip them. In a plain list
 * the header is a list item; with `headingLevel` its text is also a heading of that
 * level, so screen-reader users can jump between sections. A selectable list
 * (listbox) can only hold options, so there the header is presentational (its
 * text is still read in the reading order); name the options so they make sense
 * without it.
 */
@Component({
  selector: 'cpui-list-header',
  exportAs: 'cpuiListHeader',
  template: `<span class="cpui-list-header-text" [attr.role]="headingRole()"
                   [attr.aria-level]="headingRole() ? headingLevel() : null"><ng-content /></span>`,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-list-header',
    '[attr.role]': 'role()',
  },
})
export class CpuiListHeader {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiListStyles);
  private readonly list = inject(CPUI_LIST, { optional: true });

  /** Heading level (1–6) of the header text in a plain list; none by default. */
  readonly headingLevel = input<number | null, unknown>(null, { transform: optionalLevel });

  private readonly listbox = computed(() => (this.list?.selectionMode() ?? 'none') !== 'none');
  protected readonly role = computed(() => (this.listbox() ? 'presentation' : this.list ? 'listitem' : null));
  protected readonly headingRole = computed(() => (!this.listbox() && this.headingLevel() !== null ? 'heading' : null));
}
