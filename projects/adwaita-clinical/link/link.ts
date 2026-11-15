// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtklinkbutton.c and gtk/gtklabel.c links (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  inject,
  input,
} from '@angular/core';

/**
 * A link with libadwaita's link colours.
 *
 * - `a[adw-link]`: an inline link, as in a GTK label (`link` node).
 * - `a[adw-link] standalone`: a link with a button's box (GtkLinkButton),
 *   to line up with buttons.
 * - `button[adw-link]`: an action that looks like a link (GtkLinkButton's
 *   `button.link`); it keeps the button role. Set `visited` yourself, as GTK does.
 *
 * ```html
 * <p>See the <a adw-link href="/results">latest results</a>.</p>
 * <a adw-link standalone href="https://example.org">example.org</a>
 * <button adw-link (click)="showAll()">Show all</button>
 * ```
 *
 * `disabled` on `<a>` sets `aria-disabled`, takes the link out of the tab
 * order and blocks activation.
 */
@Component({
  selector: 'a[adw-link], button[adw-link]',
  exportAs: 'adwLink',
  template: '<ng-content />',
  styleUrl: './link.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-link',
    '[class.standalone]': 'isButton || standalone()',
    '[class.visited]': 'visited()',
    '[attr.disabled]': 'isButton && disabled() ? "" : null',
    '[attr.aria-disabled]': '!isButton && disabled() ? "true" : null',
    '[attr.tabindex]': '!isButton && disabled() ? "-1" : null',
    '[attr.type]': 'isButton ? "button" : null',
  },
})
export class AdwLink {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly isButton = this.el.tagName === 'BUTTON';

  /** Give an `<a>` a button's box (GtkLinkButton). Always on for `<button>`. */
  readonly standalone = input(false, { transform: booleanAttribute });
  /** Draw in the visited colour (GtkLinkButton:visited). `<a>` also follows the browser's `:visited`. */
  readonly visited = input(false, { transform: booleanAttribute });
  /** Disables the link. */
  readonly disabled = input(false, { transform: booleanAttribute });

  constructor() {
    if (!this.isButton) {
      const destroyRef = inject(DestroyRef);
      afterNextRender(() => {
        // Capture phase: runs before any (click) listener on the element.
        const block = (event: Event) => {
          if (!this.disabled()) return;
          event.preventDefault();
          event.stopImmediatePropagation();
        };
        this.el.addEventListener('click', block, { capture: true });
        destroyRef.onDestroy(() => this.el.removeEventListener('click', block, { capture: true }));
      });
    }
  }
}
