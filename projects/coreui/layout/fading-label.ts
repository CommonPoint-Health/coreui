// SPDX-License-Identifier: LGPL-3.0-or-later
// Derived from libadwaita src/adw-fading-label.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { __observeResize } from 'commonpoint-health-coreui';

/**
 * One line of text that fades out where it does not fit, instead of an
 * ellipsis (CpuiFadingLabel, used by libadwaita's tabs).
 *
 * ```html
 * <cpui-fading-label [label]="patient.name" />
 * <cpui-fading-label [label]="path" [align]="1" />  <!-- keeps the end in view -->
 * ```
 *
 * `align` places the text along the line (0 start, 1 end; mirrored for
 * right-to-left text): a label wider than the line shows the part `align`
 * points at, fading 18px at each edge where text is cut. Its direction comes
 * from the text (`dir="auto"`), as upstream's is_rtl(). The whole text stays in
 * the DOM for assistive technology and is the tooltip while it is cut.
 */
@Component({
  selector: 'cpui-fading-label',
  exportAs: 'cpuiFadingLabel',
  template: '<span class="label" #text>{{ label() }}</span>',
  styleUrl: './fading-label.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-fading-label',
    dir: 'auto',
    '[class.fade-start]': 'clipped() && align() > 0',
    '[class.fade-end]': 'clipped() && align() < 1',
    '[style.--cpui-fading-label-align]': 'align()',
    '[attr.title]': 'clipped() ? label() : null',
  },
})
export class CpuiFadingLabel {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly labelRef = viewChild.required<ElementRef<HTMLElement>>('text');

  /** The text (CpuiFadingLabel:label). */
  readonly label = input<string>('');
  /** Where the text sits along the line, 0 (start) to 1 (end) (CpuiFadingLabel:align). */
  readonly align = input(0, { transform: (v: unknown) => Math.min(1, Math.max(0, Number(v) || 0)) });

  private readonly clippedSig = signal(false);
  /** Whether the text is wider than the line, and cut. */
  readonly clipped = computed(() => this.clippedSig());

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Whether the text is cut needs both widths; CSS cannot compare them (adw_fading_label_snapshot).
    afterNextRender(() => {
      const label = this.labelRef().nativeElement;
      const update = () => this.clippedSig.set(label.offsetWidth > this.host.clientWidth + 0.5);
      update();
      __observeResize([this.host, label], update, destroyRef);
    });
  }
}
