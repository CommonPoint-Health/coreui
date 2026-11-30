// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from libadwaita src/adw-carousel-indicator-dots.c and src/adw-carousel-indicator-lines.c
// (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input } from '@angular/core';
import type { CpuiCarousel } from './carousel';
import { __CpuiCarouselStyles } from './carousel-styles';
import { __loadStyles } from 'commonpoint-health-coreui';

// adw-carousel-indicator-dots.c
const DOTS_RADIUS = 3;
const DOTS_RADIUS_SELECTED = 4;
const DOTS_OPACITY = 0.3;
const DOTS_OPACITY_SELECTED = 0.9;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** One dot's look at a carousel position: snapshot_dots with every page one unit wide. */
export interface CarouselDot {
  /** Radius in px, 3 → 4 as the page becomes current. */
  radius: number;
  /** Opacity, 0.3 → 0.9. */
  opacity: number;
  /** The page nearest the position. */
  current: boolean;
}

/** adw-carousel-indicator-dots.c snapshot_dots: how far each dot is "current" at `position`. */
export function carouselDots(position: number, nPages: number): CarouselDot[] {
  const dots: CarouselDot[] = [];
  let currentPosition = 0;
  let remaining = 1;
  const nearest = Math.round(position);
  for (let i = 0; i < nPages; i++) {
    currentPosition += 1;
    const progress = Math.min(Math.max(currentPosition - position, 0), remaining);
    remaining -= progress;
    dots.push({
      radius: lerp(DOTS_RADIUS, DOTS_RADIUS_SELECTED, progress),
      opacity: lerp(DOTS_OPACITY, DOTS_OPACITY_SELECTED, progress),
      current: i === nearest,
    });
  }
  return dots;
}

/**
 * Dots for each page of a carousel; the current page's dot is larger and more opaque,
 * changing gradually with the position (CpuiCarouselIndicatorDots). Decorative: the
 * carousel names its slides itself.
 */
@Component({
  selector: 'cpui-carousel-indicator-dots',
  template: `
    @for (dot of dots(); track $index) {
      <span class="dot" [class.current]="dot.current" [style.--cpui-dot-radius.px]="dot.radius" [style.opacity]="dot.opacity"></span>
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-carousel-indicator-dots',
    'aria-hidden': 'true',
    '[class.vertical]': 'orientation() === "vertical"',
    '[class.empty]': 'carousel().nPages() < 2',
    '[style.--cpui-carousel-pages]': 'carousel().nPages()',
  },
})
export class CpuiCarouselIndicatorDots {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiCarouselStyles);
  /** The carousel it shows (CpuiCarouselIndicatorDots:carousel). */
  readonly carousel = input.required<CpuiCarousel>();
  /** `horizontal` (default) or `vertical`. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');

  protected readonly dots = computed(() => carouselDots(this.carousel().position(), this.carousel().nPages()));
}

/**
 * A line for each page with a brighter one sliding along with the position
 * (CpuiCarouselIndicatorLines). Decorative.
 */
@Component({
  selector: 'cpui-carousel-indicator-lines',
  template: `
    @for (page of pages(); track $index) {
      <span class="line"></span>
    }
    <span class="line active"></span>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-carousel-indicator-lines',
    'aria-hidden': 'true',
    '[class.vertical]': 'orientation() === "vertical"',
    '[class.empty]': 'carousel().nPages() < 2',
    '[style.--cpui-carousel-pages]': 'carousel().nPages()',
    '[style.--cpui-carousel-position]': 'carousel().position()',
  },
})
export class CpuiCarouselIndicatorLines {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiCarouselStyles);
  /** The carousel it shows (CpuiCarouselIndicatorLines:carousel). */
  readonly carousel = input.required<CpuiCarousel>();
  /** `horizontal` (default) or `vertical`. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');

  protected readonly pages = computed(() => Array.from({ length: this.carousel().nPages() }));
}
