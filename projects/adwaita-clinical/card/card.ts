// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkbutton.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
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
 * An activatable card (libadwaita's `button.card` / `.card.activatable`) on a
 * native `<button>` or `<a>`. The whole card is one control: put only text,
 * icons and images inside, no other interactive elements.
 *
 * ```html
 * <button adw-card (click)="open(patient)">…</button>
 * <a adw-card href="/orders/42">…</a>
 * ```
 *
 * A card that is not activatable needs no component: use the global `.card`
 * class on any element.
 */
@Component({
  selector: 'button[adw-card], a[adw-card]',
  exportAs: 'adwCard',
  template: '<ng-content />',
  styleUrl: './card.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-card card activatable',
    '[class.osd]': 'osd()',
    '[attr.disabled]': 'isNative && disabled() ? "" : null',
    '[attr.aria-disabled]': '!isNative && disabled() ? "true" : null',
    '[attr.tabindex]': '!isNative && disabled() ? "-1" : null',
    '[attr.type]': 'isNative ? (type() ?? "button") : null',
  },
})
export class AdwCard {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** True on <button>; false on <a>. */
  protected readonly isNative = this.el.tagName === 'BUTTON';

  /** Translucent card for use over content such as images (`.osd`). */
  readonly osd = input(false, { transform: booleanAttribute });
  /** Disables the card. On `<a>` this sets `aria-disabled` and blocks activation. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The native button type; defaults to `button` (not `submit`). Ignored on `<a>`. */
  readonly type = input<'button' | 'submit' | 'reset' | undefined>(undefined);

  constructor() {
    // As AdwButton: a disabled link still fires clicks; block them first.
    if (!this.isNative) {
      const destroyRef = inject(DestroyRef);
      afterNextRender(() => {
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
