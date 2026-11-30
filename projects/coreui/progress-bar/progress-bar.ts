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
  linkedSignal,
  numberAttribute,
  signal,
} from '@angular/core';
import { type StatusVariant } from 'commonpoint-health-coreui';

/**
 * A progress bar (GtkProgressBar) with `role="progressbar"`.
 *
 * ```html
 * <cpui-progress-bar aria-label="Uploading scan" [fraction]="0.42" showText />
 * <cpui-progress-bar aria-label="Loading results" indeterminate />
 * ```
 *
 * `indeterminate` is GTK's activity mode: a block moves back and forth (it
 * stands still when the user asks for reduced motion) and the bar sets
 * `aria-busy`. `pulse()` is the stepped form of the same mode
 * (gtk_progress_bar_pulse): each call moves the block one `pulseStep`,
 * bouncing at the ends, so the app shows that work happens without a
 * percentage. Setting `fraction` again leaves it, as in GTK. `showText` shows the percentage (for `LOCALE_ID`) or `text`.
 * `osd` is the thin trough-less bar used under header bars. Give it a label.
 */
@Component({
  selector: 'cpui-progress-bar',
  exportAs: 'cpuiProgressBar',
  template: `
    @if (showText() && !vertical()) {
      <span class="cpui-progress-bar-text" aria-hidden="true">{{ shownText() }}</span>
    }
    <span class="cpui-progress-bar-trough" [class.empty]="!busy() && clamped() === 0">
      <span
        class="cpui-progress-bar-progress"
        [class]="variant() ?? ''"
        [class.pulse]="indeterminate() || pulsing()"
        [class.stepped]="pulsing() && !indeterminate()"
        [style.--cpui-progress-fill]="clamped()"
        [style.--cpui-pulse-pos]="pulsePos()"
        [style.--cpui-pulse-duration.ms]="pulseDuration()"
      ></span>
    </span>
    @if (showText() && vertical()) {
      <span class="cpui-progress-bar-text" aria-hidden="true">{{ shownText() }}</span>
    }
  `,
  styleUrl: './progress-bar.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-progress-bar',
    role: 'progressbar',
    '[class.horizontal]': '!vertical()',
    '[class.vertical]': 'vertical()',
    '[attr.data-cpui-variant]': 'variant()',
    '[class.inverted]': 'inverted()',
    '[class.osd]': 'osd()',
    '[attr.aria-valuemin]': 'busy() ? null : 0',
    '[attr.aria-valuemax]': 'busy() ? null : 100',
    '[attr.aria-valuenow]': 'busy() ? null : percent()',
    '[attr.aria-valuetext]': 'busy() || !text() ? null : text()',
    '[attr.aria-busy]': 'busy() ? "true" : null',
  },
})
export class CpuiProgressBar {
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
  /** GtkOrientable: a `vertical` bar fills from the top. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  protected readonly vertical = computed(() => this.orientation() === 'vertical');
  /**
   * A status colour for the fill (decision 0068), e.g. `critical` for a
   * value in the critical range. Say what it means in the label or nearby
   * text; colour alone does not (WCAG 1.4.1).
   */
  readonly variant = input<StatusVariant | null>(null);
  /** Thin bar without a trough (`.osd`). */
  readonly osd = input(false, { transform: booleanAttribute });
  /** Share of the free track the block moves on each `pulse()` (GtkProgressBar:pulse-step). */
  readonly pulseStep = input(0.1, { transform: numberAttribute });

  /** Stepped activity mode, entered by `pulse()` and left when `fraction` changes (act_mode_leave). */
  protected readonly pulsing = linkedSignal({ source: this.fraction, computation: () => false });
  /** Block position, 0 (start) to 1 (end), and direction (gtkprogressbar.c activity_pos / activity_dir). */
  protected readonly pulsePos = signal(0);
  private pulseForward = true;
  private lastPulse = 0;
  /** Time the block takes for one step: the interval between the last two calls, as GTK spreads a step over it. */
  protected readonly pulseDuration = signal(0);
  protected readonly busy = computed(() => this.indeterminate() || this.pulsing());

  protected readonly clamped = computed(() => {
    const f = this.fraction();
    return Number.isNaN(f) ? 0 : Math.min(1, Math.max(0, f));
  });
  protected readonly percent = computed(() => Math.round(this.clamped() * 100));
  private readonly percentFormat = computed(() => new Intl.NumberFormat(this.locale, { style: 'percent' }));
  protected readonly shownText = computed(() => this.text() ?? (this.busy() ? '' : this.percentFormat().format(this.clamped())));

  /**
   * Moves the activity block one `pulseStep`, bouncing at either end
   * (gtk_progress_bar_pulse). The first call enters activity mode at the
   * start (the end when inverted). The block is placed with logical
   * properties, so RTL mirrors it without GTK's physical-x flip.
   */
  pulse(): void {
    const now = typeof performance === 'undefined' ? Date.now() : performance.now();
    if (!this.pulsing()) {
      const fromEnd = this.inverted();
      this.pulsePos.set(fromEnd ? 1 : 0);
      this.pulseForward = !fromEnd;
      this.pulseDuration.set(0);
      this.lastPulse = now;
      this.pulsing.set(true);
      return;
    }
    // gtkprogressbar.c tick_cb: a step takes as long as the interval between pulses; a
    // pause longer than three intervals is not animated over.
    const interval = now - this.lastPulse;
    this.lastPulse = now;
    this.pulseDuration.set(interval > 0 && interval < 3000 ? interval : 0);
    const step = Math.min(1, Math.max(0, Number.isNaN(this.pulseStep()) ? 0.1 : this.pulseStep()));
    let pos = this.pulsePos() + (this.pulseForward ? step : -step);
    if (pos >= 1) {
      pos = 1;
      this.pulseForward = false;
    } else if (pos <= 0) {
      pos = 0;
      this.pulseForward = true;
    }
    this.pulsePos.set(pos);
  }
}
