// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkprogressbar.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  LOCALE_ID,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  numberAttribute,
} from '@angular/core';

/**
 * A progress bar (GtkProgressBar) with `role="progressbar"`.
 *
 * ```html
 * <adw-progress-bar aria-label="Uploading scan" [fraction]="0.42" showText />
 * <adw-progress-bar aria-label="Loading results" indeterminate />
 * ```
 *
 * `indeterminate` is GTK's activity mode: a block moves back and forth (it
 * stands still when the user asks for reduced motion) and the bar sets
 * `aria-busy`. `showText` shows the percentage (for `LOCALE_ID`) or `text`.
 * `osd` is the thin trough-less bar used under header bars. Give it a label.
 */
@Component({
  selector: 'adw-progress-bar',
  exportAs: 'adwProgressBar',
  template: `
    @if (showText() && !vertical()) {
      <span class="adw-progress-bar-text" aria-hidden="true">{{ shownText() }}</span>
    }
    <span class="adw-progress-bar-trough" [class.empty]="!indeterminate() && clamped() === 0">
      <span class="adw-progress-bar-progress" [class.pulse]="indeterminate()" [style.--ac-progress-fill]="clamped()"></span>
    </span>
    @if (showText() && vertical()) {
      <span class="adw-progress-bar-text" aria-hidden="true">{{ shownText() }}</span>
    }
  `,
  styleUrl: './progress-bar.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-progress-bar',
    role: 'progressbar',
    '[class.horizontal]': '!vertical()',
    '[class.vertical]': 'vertical()',
    '[class.inverted]': 'inverted()',
    '[class.osd]': 'osd()',
    '[attr.aria-valuemin]': 'indeterminate() ? null : 0',
    '[attr.aria-valuemax]': 'indeterminate() ? null : 100',
    '[attr.aria-valuenow]': 'indeterminate() ? null : percent()',
    '[attr.aria-valuetext]': 'indeterminate() || !text() ? null : text()',
    '[attr.aria-busy]': 'indeterminate() ? "true" : null',
  },
})
export class AdwProgressBar {
  private readonly locale = inject(LOCALE_ID);

  /** Completed share, 0–1 (GtkProgressBar:fraction). */
  readonly fraction = input(0, { transform: numberAttribute });
  /** Unknown progress: GTK's activity (pulse) mode. */
  readonly indeterminate = input(false, { transform: booleanAttribute });
  /** Show the text (GtkProgressBar:show-text). */
  readonly showText = input(false, { transform: booleanAttribute });
  /** Text to show instead of the percentage (GtkProgressBar:text); also the aria-valuetext. */
  readonly text = input<string | null>(null);
  /** Fill from the other end (GtkProgressBar:inverted). */
  readonly inverted = input(false, { transform: booleanAttribute });
  /** Vertical bar, filled from the top (GtkOrientable). */
  readonly vertical = input(false, { transform: booleanAttribute });
  /** Thin bar without a trough (`.osd`). */
  readonly osd = input(false, { transform: booleanAttribute });

  protected readonly clamped = computed(() => {
    const f = this.fraction();
    return Number.isNaN(f) ? 0 : Math.min(1, Math.max(0, f));
  });
  protected readonly percent = computed(() => Math.round(this.clamped() * 100));
  private readonly percentFormat = computed(() => new Intl.NumberFormat(this.locale, { style: 'percent' }));
  protected readonly shownText = computed(() => this.text() ?? (this.indeterminate() ? '' : this.percentFormat().format(this.clamped())));
}
