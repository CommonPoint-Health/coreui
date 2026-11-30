// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from libadwaita src/adw-wrap-box.c and src/adw-wrap-layout.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { ContentObserver } from '@angular/cdk/observers';
import { __observeResize } from 'commonpoint-health-coreui';
import { type ClampUnit, lengthUnitCss } from './clamp';

/** CpuiJustifyMode: how complete lines fill the box. */
export type WrapBoxJustify = 'none' | 'fill' | 'spread';
/** CpuiPackDirection. */
export type WrapBoxPackDirection = 'start-to-end' | 'end-to-start';
/** CpuiWrapPolicy. */
export type WrapBoxWrapPolicy = 'natural' | 'minimum';

/**
 * A box that wraps its children into lines, like words in a paragraph (CpuiWrapBox).
 *
 * ```html
 * <cpui-wrap-box [childSpacing]="6" [lineSpacing]="6" justify="fill">
 *   <button cpui-button>Allergies</button> <button cpui-button>Medications</button> …
 * </cpui-wrap-box>
 * ```
 *
 * Built on flexbox (adw-wrap-layout.c's allocation, by the browser). Where CSS
 * can't follow GTK exactly (decision 0034): `align` takes start (< 0.25),
 * centre or end (> 0.75); an unjustified last line packs at its start;
 * `spread` stretches a box's only child, not each line's only child.
 */
@Component({
  selector: 'cpui-wrap-box',
  exportAs: 'cpuiWrapBox',
  template: '<ng-content />',
  styleUrl: './wrap-box.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-wrap-box',
    '[class.vertical]': 'orientation() === "vertical"',
    '[class.justify-fill]': 'justify() === "fill"',
    '[class.justify-spread]': 'justify() === "spread"',
    '[class.justify-last-line]': 'justifyLastLine()',
    '[class.end-to-start]': 'packDirection() === "end-to-start"',
    '[class.wrap-reverse]': 'wrapReverse()',
    '[class.wrap-minimum]': 'wrapPolicy() === "minimum"',
    '[class.line-homogeneous]': 'lineHomogeneous()',
    '[class.natural-line-length]': 'naturalLineLength() >= 0',
    '[attr.data-cpui-align]': 'alignKeyword()',
    '[style.--cpui-wrap-child-spacing]': 'childSpacingCss()',
    '[style.--cpui-wrap-line-spacing]': 'lineSpacingCss()',
    '[style.--cpui-wrap-natural-line-length]': 'naturalLineLengthCss()',
    '[style.--cpui-wrap-line-size.px]': 'lineSize()',
  },
})
export class CpuiWrapBox {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** Spacing between children in a line (CpuiWrapBox:child-spacing, 0). */
  readonly childSpacing = input(0, { transform: numberAttribute });
  /** Unit of `childSpacing` (`px`; `pt` / `sp` follow the text size). */
  readonly childSpacingUnit = input<ClampUnit>('px');
  /** Spacing between lines (CpuiWrapBox:line-spacing, 0). */
  readonly lineSpacing = input(0, { transform: numberAttribute });
  /** Unit of `lineSpacing`. */
  readonly lineSpacingUnit = input<ClampUnit>('px');
  /**
   * The box's natural line length, where it is sized to its content (a popover, an
   * inline-block); -1 = all children on one line (CpuiWrapBox:natural-line-length). Horizontal only.
   */
  readonly naturalLineLength = input(-1, { transform: numberAttribute });
  /** Unit of `naturalLineLength`. */
  readonly naturalLineLengthUnit = input<ClampUnit>('px');
  /** Where lines without justification sit: 0 start, 0.5 centre, 1 end (CpuiWrapBox:align). */
  readonly align = input(0, { transform: numberAttribute });
  /** `fill` stretches the children, `spread` the spacing, of each complete line. */
  readonly justify = input<WrapBoxJustify>('none');
  /** Justify the last line too (CpuiWrapBox:justify-last-line). */
  readonly justifyLastLine = input(false, { transform: booleanAttribute });
  /** Every line as large as the largest (CpuiWrapBox:line-homogeneous). */
  readonly lineHomogeneous = input(false, { transform: booleanAttribute });
  /** Pack children in each line from the end (CpuiWrapBox:pack-direction). */
  readonly packDirection = input<WrapBoxPackDirection>('start-to-end');
  /** Lines wrap upwards (horizontal) or towards the start (vertical) (CpuiWrapBox:wrap-reverse). */
  readonly wrapReverse = input(false, { transform: booleanAttribute });
  /** `natural` wraps before shrinking a child; `minimum` shrinks children first (CpuiWrapBox:wrap-policy). */
  readonly wrapPolicy = input<WrapBoxWrapPolicy>('natural');
  /** `horizontal` lines (default) or `vertical` columns (give the box a height). */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');

  protected readonly childSpacingCss = computed(() => lengthUnitCss(this.childSpacing(), this.childSpacingUnit()));
  protected readonly lineSpacingCss = computed(() => lengthUnitCss(this.lineSpacing(), this.lineSpacingUnit()));
  protected readonly naturalLineLengthCss = computed(() =>
    this.naturalLineLength() >= 0 ? lengthUnitCss(this.naturalLineLength(), this.naturalLineLengthUnit()) : null,
  );
  /** `justify-content` has three positions; GTK's float rounds to the nearest. */
  protected readonly alignKeyword = computed(() => {
    const a = this.align();
    return a < 0.25 ? 'start' : a > 0.75 ? 'end' : 'center';
  });
  /** The largest child's block size while `lineHomogeneous` (null otherwise / before measuring). */
  protected readonly lineSize = signal<number | null>(null);

  constructor() {
    const destroyRef = inject(DestroyRef);
    const contentObserver = inject(ContentObserver);
    const ready = signal(false);

    // Flex lines can't be sized alike in CSS: measure the children and give each the
    // largest one's size, as box_allocate_homogeneous gives each line the same share.
    afterNextRender(() => {
      const observer = __observeResize(this.host, () => this.measureLines(), destroyRef, { skipHidden: true });
      if (!observer) return;
      const sub = contentObserver.observe(this.host).subscribe(() => {
        this.observeChildren(observer);
        this.measureLines();
      });
      destroyRef.onDestroy(() => sub.unsubscribe());
      this.observeChildren(observer);
      ready.set(true);
    });
    effect(() => {
      this.lineHomogeneous();
      this.orientation();
      if (ready()) this.measureLines();
    });
  }

  private observeChildren(observer: ResizeObserver): void {
    for (const child of Array.from(this.host.children)) observer.observe(child);
  }

  private measureLines(): void {
    if (!this.lineHomogeneous()) {
      if (this.lineSize() !== null) this.lineSize.set(null);
      return;
    }
    const vertical = this.orientation() === 'vertical';
    // Read the children's own sizes, without the size set last time.
    this.host.style.removeProperty('--cpui-wrap-line-size');
    let max = 0;
    for (const child of Array.from(this.host.children)) {
      const rect = child.getBoundingClientRect();
      max = Math.max(max, vertical ? rect.width : rect.height);
    }
    const size = Math.ceil(max);
    // Set it back now (the binding only writes on change) so nothing flickers.
    this.host.style.setProperty('--cpui-wrap-line-size', `${size}px`);
    this.lineSize.set(size);
  }
}
