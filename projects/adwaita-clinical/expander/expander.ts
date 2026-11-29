// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkexpander.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ViewEncapsulation,
  booleanAttribute,
  input,
  output,
} from '@angular/core';
import { AdwIcon } from 'adwaita-clinical/icon';
import { __uniqueId as uniqueId, __twoWay } from 'adwaita-clinical';

/** Rich content for an expander's title instead of `label` (GtkExpander:label-widget). */
@Directive({ selector: '[adwExpanderLabel]', host: { class: 'adw-expander-label' } })
export class AdwExpanderLabel {}

/**
 * Shows or hides its content (GtkExpander; APG Disclosure). The title is a
 * button with `aria-expanded`; the arrow points to the end when collapsed and
 * down when expanded.
 *
 * ```html
 * <adw-expander label="Previous encounters" [(expanded)]="showHistory">
 *   <p>…</p>
 * </adw-expander>
 * ```
 */
@Component({
  selector: 'adw-expander',
  exportAs: 'adwExpander',
  imports: [AdwIcon],
  template: `
    <button type="button" class="title"
            [attr.aria-expanded]="expandedState() ? 'true' : 'false'"
            [attr.aria-controls]="childId"
            [disabled]="disabled()"
            (click)="toggle()">
      <adw-icon class="expander" [name]="expandedState() ? 'pan-down-symbolic' : 'pan-end-symbolic'" />
      <span class="label">
        @if (label()) {
          {{ label() }}
        }
        <ng-content select="[adwExpanderLabel]" />
      </span>
    </button>
    <div class="child" [id]="childId"
         [attr.hidden]="expandedState() ? null : 'until-found'"
         (beforematch)="expandedState.set(true)">
      <ng-content />
    </div>
  `,
  styleUrl: './expander.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-expander',
    '[class.expanded]': 'expandedState()',
    '[class.disabled]': 'disabled()',
  },
})
export class AdwExpander {
  protected readonly childId = uniqueId('adw-expander-child');

  /** The title text (GtkExpander:label). */
  readonly label = input<string>('');
  /** Whether the content is shown (GtkExpander:expanded). */
  readonly expanded = input(false, { transform: booleanAttribute });
  readonly expandedChange = output<boolean>();
  /** Current `expanded`: follows the input; `set()` changes it from code and emits `expandedChange`. */
  readonly expandedState = __twoWay(this.expanded, this.expandedChange);
  /** Disables the title button. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Expands or collapses, as a click on the title does. */
  toggle(): void {
    if (this.disabled()) return;
    this.expandedState.update((e) => !e);
  }
}
