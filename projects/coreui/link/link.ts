// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtklinkbutton.c and gtk/gtklabel.c links (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  inject,
  input,
} from '@angular/core';
import { __CpuiDisabledLink, __loadStyles } from 'commonpoint-health-coreui';
import { __CpuiLinkStyles } from './link-styles';

/**
 * A link with libadwaita's link colours.
 *
 * - `a[cpui-link]`: an inline link, as in a GTK label (`link` node).
 * - `a[cpui-link] standalone`: a link with a button's box (GtkLinkButton),
 *   to line up with buttons.
 * - `button[cpui-link]`: an action that looks like a link (GtkLinkButton's
 *   `button.link`); it keeps the button role. Set `visited` yourself, as GTK does.
 *
 * ```html
 * <p>See the <a cpui-link href="/results">latest results</a>.</p>
 * <a cpui-link standalone href="https://example.org">example.org</a>
 * <button cpui-link (click)="showAll()">Show all</button>
 * ```
 *
 * `disabled` on `<a>` sets `aria-disabled`, takes the link out of the tab
 * order and blocks activation.
 */
@Component({
  selector: 'a[cpui-link], button[cpui-link]',
  exportAs: 'cpuiLink',
  hostDirectives: [__CpuiDisabledLink],
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-link',
    '[class.standalone]': 'isButton || standalone()',
    '[class.visited]': 'visited()',
    '[attr.disabled]': 'isButton && disabled() ? "" : null',
    '[attr.aria-disabled]': '!isButton && disabled() ? "true" : null',
    '[attr.tabindex]': '!isButton && disabled() ? "-1" : null',
    '[attr.type]': 'isButton ? "button" : null',
  },
})
export class CpuiLink {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiLinkStyles);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly isButton = this.el.tagName === 'BUTTON';

  /** Give an `<a>` a button's box (GtkLinkButton). Always on for `<button>`. */
  readonly standalone = input(false, { transform: booleanAttribute });
  /** Draw in the visited colour (GtkLinkButton:visited). `<a>` also follows the browser's `:visited`. */
  readonly visited = input(false, { transform: booleanAttribute });
  /** Disables the link. */
  readonly disabled = input(false, { transform: booleanAttribute });

  constructor() {
    // Disabled anchors are blocked by the shared __CpuiDisabledLink directive.
  }
}
