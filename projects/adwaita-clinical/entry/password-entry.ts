// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkpasswordentry.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { AdwIcon } from 'adwaita-clinical/icon';
import { AdwEntryIcon, AdwEntryWrapperBase } from './entry-wrapper';
import { __AdwEntryWrapperStyles } from './entry-wrapper-styles';
import { __loadStyles } from 'adwaita-clinical';

const SHOW = $localize`:@@adw.password-entry.show:Show Text`;
const CAPS_LOCK = $localize`:@@adw.password-entry.caps-lock:Caps Lock is on`;

/**
 * A password entry (GtkPasswordEntry) around your `<input adw-entry type="password">`.
 * The peek button shows the text (an `aria-pressed` toggle); a Caps Lock
 * indicator appears while typing with Caps Lock on, and is announced.
 *
 * ```html
 * <label for="pw">Password</label>
 * <adw-password-entry>
 *   <input adw-entry type="password" id="pw" autocomplete="current-password" [formControl]="password" />
 * </adw-password-entry>
 * ```
 */
@Component({
  selector: 'adw-password-entry',
  exportAs: 'adwPasswordEntry',
  imports: [AdwIcon, AdwEntryIcon],
  template: `
    <ng-content select="[adwEntryStart]" />
    <ng-content />
    @if (capsLock() && !peeking()) {
      <adw-icon class="caps-lock-indicator" name="caps-lock-symbolic" [label]="capsLockLabel" [attr.title]="capsLockLabel" />
    }
    @if (showPeekIcon()) {
      <button
        adwEntryIcon
        class="adw-entry-peek"
        [attr.aria-label]="showLabel"
        [attr.title]="showLabel"
        [attr.aria-pressed]="peeking() ? 'true' : 'false'"
        [disabled]="entry()?.el?.disabled"
        (click)="togglePeek()"
      >
        <adw-icon [name]="peeking() ? 'view-conceal-symbolic' : 'view-reveal-symbolic'" />
      </button>
    }
    <ng-content select="[adwEntryEnd]" />
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'password',
    '(keydown)': 'updateCapsLock($event)',
    '(keyup)': 'updateCapsLock($event)',
    '(focusout)': 'capsLock.set(false)',
  },
})
export class AdwPasswordEntry extends AdwEntryWrapperBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwEntryWrapperStyles);
  private readonly announcer = inject(LiveAnnouncer);

  /** Show the peek button (GtkPasswordEntry:show-peek-icon). */
  readonly showPeekIcon = input(true, { transform: booleanAttribute });

  protected readonly showLabel = SHOW;
  protected readonly capsLockLabel = CAPS_LOCK;
  /** Whether the text is shown. */
  readonly peeking = signal(false);
  /** Whether the Caps Lock indicator is shown. */
  readonly capsLock = signal(false);

  constructor() {
    super();
    // Keep the input's type in step with peeking (gtk_password_entry_toggle_peek).
    effect(() => {
      const el = this.entry()?.el;
      if (el) (el as HTMLInputElement).type = this.peeking() ? 'text' : 'password';
    });
  }

  /** Shows or hides the text. */
  togglePeek(): void {
    this.peeking.update((p) => !p);
    this.entry()?.el.focus();
  }

  protected updateCapsLock(event: KeyboardEvent): void {
    if (event.target !== this.entry()?.el || typeof event.getModifierState !== 'function') return;
    const on = event.getModifierState('CapsLock');
    if (on && !this.capsLock() && !this.peeking()) void this.announcer.announce(CAPS_LOCK, 'polite');
    this.capsLock.set(on);
  }
}
