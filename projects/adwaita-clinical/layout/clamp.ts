// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from libadwaita src/adw-clamp.c and src/adw-clamp-layout.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { ContentObserver } from '@angular/cdk/observers';
import { __isRendered, __observeResize } from 'adwaita-clinical';

/** AdwLengthUnit: `px` as is; `pt` and `sp` follow the text size (adw-length-unit.c). */
export type ClampUnit = 'px' | 'pt' | 'sp';

/** The size class AdwClampLayout gives each child: `.small`, `.medium` or `.large`. */
export type ClampSizeClass = 'small' | 'medium' | 'large';

/** adw-clamp-layout.c ADW_EASE_OUT_TAN_CUBIC: the slope of ease-out-cubic at 0. */
const EASE_OUT_TAN_CUBIC = 3;

/** One unit in px at the given root font size (16px = 100 % text scale; adw_length_unit_to_px). */
export function clampUnitToPx(unit: ClampUnit, rootFontSize = 16): number {
  const scale = rootFontSize / 16;
  switch (unit) {
    case 'px':
      return 1;
    case 'pt':
      return (96 / 72) * scale;
    case 'sp':
      return scale;
  }
}

/** A length in an AdwLengthUnit as CSS: `pt` as CSS points, `sp` relative to the root font size. */
export function lengthUnitCss(value: number, unit: ClampUnit): string {
  switch (unit) {
    case 'px':
      return `${value}px`;
    case 'pt':
      return `${value}pt`;
    case 'sp':
      return `calc(${value} * 1rem / 16)`;
  }
}

/**
 * The child's size for the clamp's size `forSize` (adw-clamp-layout.c
 * child_size_from_clamp, without the child's minimum): up to the tightening
 * threshold the child takes all of it; from there it grows along an
 * ease-out-cubic curve, reaching `maximum` once the clamp is
 * `lower + 3 × (maximum − lower)` wide. All values in px.
 */
export function clampChildSize(
  forSize: number,
  maximum: number,
  tighteningThreshold: number,
): { size: number; sizeClass: ClampSizeClass } {
  const lower = Math.max(Math.min(tighteningThreshold, maximum), 0);
  const max = Math.max(lower, maximum);
  const upper = lower + EASE_OUT_TAN_CUBIC * (max - lower);
  let size: number;
  if (forSize <= lower) size = forSize;
  else if (forSize >= upper) size = Math.ceil(max);
  else {
    const progress = (forSize - lower) / (upper - lower);
    const eased = 1 - Math.pow(1 - progress, 3); // ADW_EASE_OUT_CUBIC
    size = Math.floor(lower + (max - lower) * eased);
  }
  // adw_clamp_layout_allocate: large at the maximum, small at or below the threshold.
  const sizeClass: ClampSizeClass = size >= Math.ceil(max) ? 'large' : size <= Math.ceil(lower) ? 'small' : 'medium';
  return { size, sizeClass };
}

const SIZE_CLASSES: readonly ClampSizeClass[] = ['small', 'medium', 'large'];

/**
 * Limits its children's width to `maximumSize` and centres them (AdwClamp).
 * Below `tighteningThreshold` the children take the whole width; between the
 * two, the margins grow gradually, so text never jumps from edge-to-edge to
 * a narrow column.
 *
 * ```html
 * <adw-clamp [maximumSize]="600" [tighteningThreshold]="400">
 *   <adw-boxed-list>…</adw-boxed-list>
 * </adw-clamp>
 * ```
 *
 * Each element child gets the class `small`, `medium` or `large`, as GTK
 * gives them, to style it by the room it has. `unit` (default `sp`) makes the
 * sizes follow the text size; `orientation` `vertical` clamps the height
 * instead (give the clamp a height).
 */
@Component({
  selector: 'adw-clamp',
  exportAs: 'adwClamp',
  template: '<ng-content />',
  styleUrl: './clamp.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-clamp',
    '[class.vertical]': 'orientation() === "vertical"',
    // Before (or without) measuring: a plain maximum, in the same unit.
    '[style.--ac-clamp-maximum]': 'maximumCss()',
    '[style.--ac-clamp-size.px]': 'childSize()',
  },
})
export class AdwClamp {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly contentObserver = inject(ContentObserver);
  private readonly document = inject(DOCUMENT);

  /** The largest size the children get, in `unit` (AdwClamp:maximum-size, 600). */
  readonly maximumSize = input(600, { transform: numberAttribute });
  /** Below this size the children take all the room, in `unit` (AdwClamp:tightening-threshold, 400). */
  readonly tighteningThreshold = input(400, { transform: numberAttribute });
  /** Unit of the two sizes (AdwClamp:unit, `sp`: follows the text size). */
  readonly unit = input<ClampUnit>('sp');
  /** `horizontal` clamps the width (default), `vertical` the height. */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');

  /** The size class the children have now (null until measured). */
  readonly sizeClass = signal<ClampSizeClass | null>(null);
  /** The children's size in px (null until measured). */
  protected readonly childSize = signal<number | null>(null);

  protected readonly maximumCss = computed(() => lengthUnitCss(this.maximumSize(), this.unit()));

  constructor() {
    const destroyRef = inject(DestroyRef);
    let resizeObserver: ResizeObserver | null = null;
    const measured = signal(false);
    destroyRef.onDestroy(() => {
      resizeObserver?.disconnect();
    });

    // Measure in the browser only (SSR: the plain maximum applies).
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      resizeObserver = __observeResize(this.host, () => this.allocate(), destroyRef, { skipHidden: true });
      const sub = this.contentObserver.observe(this.host).subscribe(() => this.applySizeClass());
      destroyRef.onDestroy(() => sub.unsubscribe());
      measured.set(true);
    });
    effect(() => {
      // Inputs changed: allocate again.
      this.maximumSize();
      this.tighteningThreshold();
      this.unit();
      this.orientation();
      if (measured()) this.allocate();
    });
  }

  /** adw_clamp_layout_allocate. */
  private allocate(): void {
    // Not rendered (a hidden view stack page): keep the last size; a 0 would show the children
    // one letter per line for a frame when the page is shown again.
    if (!__isRendered(this.host)) return;
    const vertical = this.orientation() === 'vertical';
    const style = this.document.defaultView?.getComputedStyle(this.host);
    if (!style) return;
    const forSize = vertical
      ? this.host.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
      : this.host.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const rootFontSize = parseFloat(
      this.document.defaultView?.getComputedStyle(this.document.documentElement).fontSize ?? '16',
    );
    const px = clampUnitToPx(this.unit(), rootFontSize || 16);
    const { size, sizeClass } = clampChildSize(
      Math.max(forSize, 0),
      this.maximumSize() * px,
      this.tighteningThreshold() * px,
    );
    this.childSize.set(size);
    this.sizeClass.set(sizeClass);
    this.applySizeClass();
  }

  private applySizeClass(): void {
    const current = this.sizeClass();
    if (!current) return;
    for (const child of Array.from(this.host.children)) {
      for (const c of SIZE_CLASSES) child.classList.toggle(c, c === current);
    }
  }
}
