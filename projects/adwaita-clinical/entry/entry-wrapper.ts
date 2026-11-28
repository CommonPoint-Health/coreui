// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkentry.c (icons, progress) (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ViewEncapsulation,
  computed,
  contentChild,
  input,
  numberAttribute,
} from '@angular/core';
import { AdwEntry } from './entry';
import { __AdwEntryWrapperStyles } from './entry-wrapper-styles';
import { __loadStyles } from 'adwaita-clinical';

/**
 * A small icon button inside an entry (GTK entry icons): `<button adwEntryIcon>`
 * with an `<adw-icon>` and an `aria-label`. 24px target.
 */
@Directive({
  selector: 'button[adwEntryIcon]',
  host: { class: 'adw-entry-icon', type: 'button' },
})
export class AdwEntryIcon {}

/**
 * Shared by the entry wrappers: the box is drawn by the wrapper, the
 * projected `input[adw-entry]` is its text. Internal.
 */
@Directive({
  host: {
    class: 'adw-entry-wrapper',
    '[class]': 'entry()?.statusClass() ?? ""',
    '(click)': 'focusInput($event)',
  },
})
export abstract class AdwEntryWrapperBase {
  /** @internal */
  readonly entry = contentChild(AdwEntry);

  /** A click on the box outside the text (padding, icons) focuses the text, as in GTK. */
  protected focusInput(event: MouseEvent): void {
    const target = event.target as Element;
    if (target.closest('button, a, input')) return;
    this.entry()?.el.focus();
  }
}

/**
 * An entry with icons, buttons or a progress bar around a projected
 * `input[adw-entry]` (GtkEntry's icons and progress).
 *
 * ```html
 * <adw-entry [progress]="upload">
 *   <adw-icon adwEntryStart name="system-search-symbolic" />
 *   <input adw-entry aria-label="Find patient" />
 *   <button adwEntryIcon adwEntryEnd aria-label="Scan"><adw-icon name="camera-photo-symbolic" /></button>
 * </adw-entry>
 * ```
 *
 * `progress` (0–1) draws GTK's thin progress bar along the bottom edge;
 * null hides it.
 */
@Component({
  selector: 'adw-entry',
  exportAs: 'adwEntryWrapper',
  template: `
    <ng-content select="[adwEntryStart]" />
    <ng-content />
    <ng-content select="[adwEntryEnd]" />
    @if (percent() !== null) {
      <span
        class="adw-entry-progress"
        role="progressbar"
        aria-valuemin="0"
        aria-valuemax="100"
        [attr.aria-valuenow]="percent()"
        [attr.aria-label]="progressLabel()"
        ><span class="adw-entry-progress-bar" [style.inline-size.%]="percent()"></span
      ></span>
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdwEntryWrapper extends AdwEntryWrapperBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwEntryWrapperStyles);
  /** Progress fraction, 0–1 (GtkEntry:progress-fraction); null hides the bar. */
  readonly progress = input<number | null, unknown>(null, {
    transform: (v: unknown) => (v === null || v === undefined || v === '' ? null : numberAttribute(v)),
  });
  /** Accessible name of the progress bar. */
  readonly progressLabel = input($localize`:@@adw.entry.progress:Progress`);

  protected readonly percent = computed(() => {
    const p = this.progress();
    return p === null || Number.isNaN(p) ? null : Math.round(Math.min(1, Math.max(0, p)) * 100);
  });
}
