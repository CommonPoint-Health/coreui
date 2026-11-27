// SPDX-License-Identifier: LGPL-3.0-or-later
// Not in libadwaita (decision 0058).
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ViewEncapsulation,
  afterNextRender,
  computed,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';

/** What the skeleton stands in for: lines of text, an avatar, or media and cards. */
export type SkeletonShape = 'text' | 'circle' | 'rect';

/** Widths of the lines of a paragraph: near full, varied a little, the last one shorter. */
function lineWidths(lines: number): number[] {
  return Array.from({ length: lines }, (_, i) => (lines > 1 && i === lines - 1 ? 55 : 92 + ((i * 7) % 9)));
}

/**
 * A placeholder for content that is still loading.
 *
 * ```html
 * <section aria-busy="true">
 *   <adw-skeleton lines="3" />
 * </section>
 * <adw-skeleton shape="circle" style="inline-size: 32px; block-size: 32px" />
 * ```
 *
 * Text lines are each one line-height tall in the surrounding font, so the
 * skeleton takes exactly the space of the text it stands in for; the last
 * line of a paragraph is shorter. `width` sets a single line's width (%).
 * Circles and rectangles take their size from the app's CSS. `delay` (ms,
 * default 300) keeps the skeleton invisible, though still taking its space,
 * so a fast load never flashes it.
 *
 * Hidden from assistive technology. Mark the loading region with
 * `aria-busy="true"` and announce "Loading…" once (CDK `LiveAnnouncer`); a
 * plain element with the `skeleton` class does for shapes that need no delay.
 */
@Component({
  selector: 'adw-skeleton',
  exportAs: 'adwSkeleton',
  template: `
    @if (shape() === 'text') {
      @for (w of widths(); track $index) {
        <span class="adw-skeleton-line"><span class="skeleton" [style.inline-size.%]="w"></span></span>
      }
    }
  `,
  styleUrl: './skeleton.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-skeleton',
    'aria-hidden': 'true',
    '[class.skeleton]': "shape() !== 'text'",
    '[class.circle]': "shape() === 'circle'",
    '[class.waiting]': '!shown()',
  },
})
export class AdwSkeleton {
  /** Text lines (default), a circle or a rectangle. */
  readonly shape = input<SkeletonShape>('text');
  /** How many lines of text. */
  readonly lines = input(1, { transform: numberAttribute });
  /** Width of a single line, in % (several lines vary on their own). */
  readonly width = input<number | null, unknown>(null, {
    transform: (v: unknown) => (v === null || v === undefined || v === '' ? null : numberAttribute(v)),
  });
  /** Milliseconds before the skeleton shows; its space is kept meanwhile. */
  readonly delay = input(300, { transform: numberAttribute });

  protected readonly widths = computed(() => {
    const lines = Math.max(1, Math.floor(this.lines()) || 1);
    const width = this.width();
    return lines === 1 && width !== null ? [width] : lineWidths(lines);
  });

  protected readonly shown = signal(false);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const delay = this.delay();
      if (!(delay > 0)) {
        this.shown.set(true);
        return;
      }
      const timer = setTimeout(() => this.shown.set(true), delay);
      destroyRef.onDestroy(() => clearTimeout(timer));
    });
  }
}
