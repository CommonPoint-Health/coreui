// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtklistheaderwidget.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { ADW_LIST } from './list-base';
import { __AdwListStyles } from './list-styles';
import { __loadStyles } from 'adwaita-clinical';

function optionalLevel(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 6 ? n : null;
}

/**
 * A section header between the rows of an `adw-list-box` (GtkListView's
 * `header`, GtkListHeader), in bold above its section.
 *
 * ```html
 * <adw-list-box>
 *   <adw-list-header headingLevel="3">Morning</adw-list-header>
 *   <adw-action-row title="Paracetamol" subtitle="08:00" />
 *   <adw-list-header headingLevel="3">Evening</adw-list-header>
 *   <adw-action-row title="Enoxaparin" subtitle="20:00" />
 * </adw-list-box>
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
  selector: 'adw-list-header',
  exportAs: 'adwListHeader',
  template: `<span class="adw-list-header-text" [attr.role]="headingRole()"
                   [attr.aria-level]="headingRole() ? headingLevel() : null"><ng-content /></span>`,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-list-header',
    '[attr.role]': 'role()',
  },
})
export class AdwListHeader {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwListStyles);
  private readonly list = inject(ADW_LIST, { optional: true });

  /** Heading level (1–6) of the header text in a plain list; none by default. */
  readonly headingLevel = input<number | null, unknown>(null, { transform: optionalLevel });

  private readonly listbox = computed(() => (this.list?.selectionMode() ?? 'none') !== 'none');
  protected readonly role = computed(() => (this.listbox() ? 'presentation' : this.list ? 'listitem' : null));
  protected readonly headingRole = computed(() => (!this.listbox() && this.headingLevel() !== null ? 'heading' : null));
}
