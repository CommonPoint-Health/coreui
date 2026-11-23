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
  model,
} from '@angular/core';
import { __AdwDisabledLink } from 'adwaita-clinical';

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
 * Bind `active` on a `<button>` to make it a toggle card (GTK's toggle button
 * with `.card`): it is `aria-pressed` and a click flips it.
 *
 * ```html
 * <button adw-card [(active)]="pinned">…</button>
 * ```
 *
 * A card that is not activatable needs no component: use the global `.card`
 * class on any element.
 */
@Component({
  selector: 'button[adw-card], a[adw-card]',
  exportAs: 'adwCard',
  hostDirectives: [__AdwDisabledLink],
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
    '[attr.aria-pressed]': 'isNative && active() !== undefined ? (active() ? "true" : "false") : null',
    '(click)': 'toggle()',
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
  /**
   * Pressed state of a toggle card (GtkToggleButton:active, `button.card:checked`).
   * Leave unset for a plain card; ignored on `<a>`.
   */
  readonly active = model<boolean | undefined>(undefined);

  protected toggle(): void {
    if (!this.isNative || this.disabled() || this.active() === undefined) return;
    this.active.set(!this.active());
  }

  constructor() {
    // Disabled anchors are blocked by the shared __AdwDisabledLink directive.
  }
}
