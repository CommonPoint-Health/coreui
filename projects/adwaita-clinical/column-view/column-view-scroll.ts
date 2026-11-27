// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtklistview.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import { FixedSizeVirtualScrollStrategy, VIRTUAL_SCROLL_STRATEGY } from '@angular/cdk/scrolling';
import { __observeResize } from 'adwaita-clinical';

/** The row height assumed until a row is measured: `--ac-table-row-min-height` in the regular density. */
const ROW_HEIGHT_GUESS = 36;

/**
 * Virtual scrolling for `adw-column-view` (GtkColumnView renders only the rows in view, as
 * GtkListView does). Put the table in a CDK viewport with this attribute and give the viewport
 * a height; CdkTable then renders the rows in view plus a buffer.
 *
 * ```html
 * <cdk-virtual-scroll-viewport adwColumnViewScroll style="block-size: 320px">
 *   <table adw-column-view [dataSource]="patients">…
 *     <tr cdk-header-row *cdkHeaderRowDef="cols; sticky: true"></tr>
 *     <tr cdk-row *cdkRowDef="let p; columns: cols" [adwRow]="p"></tr>
 *   </table>
 * </cdk-virtual-scroll-viewport>
 * ```
 *
 * CDK's fixed-size strategy needs one row height. Rows are as tall as the first rendered row
 * (measured again when it resizes, so it follows the density and the font), or `rowHeight`.
 * Keep rows one line tall. Not with `reorderableRows` or conditional row definitions.
 * Own code over `FixedSizeVirtualScrollStrategy`: CDK's `itemSize` is a fixed number.
 */
@Directive({
  selector: 'cdk-virtual-scroll-viewport[adwColumnViewScroll]',
  exportAs: 'adwColumnViewScroll',
  host: { class: 'adw-column-view-scroll' },
  providers: [{ provide: VIRTUAL_SCROLL_STRATEGY, useFactory: () => inject(AdwColumnViewScroll).strategy }],
})
export class AdwColumnViewScroll {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** A fixed row height in px; by default the first rendered row's. */
  readonly rowHeight = input<number | null, unknown>(null, {
    transform: (v: unknown) => (v === null || v === undefined || v === '' ? null : numberAttribute(v)),
  });
  /** Rendered rows reach at least this far (px) past the edges of the view (CdkFixedSizeVirtualScroll). */
  readonly minBufferPx = input(200, { transform: numberAttribute });
  /** When the buffer drops below `minBufferPx`, rows are added up to this far (px). */
  readonly maxBufferPx = input(400, { transform: numberAttribute });

  /** @internal */
  readonly strategy = new FixedSizeVirtualScrollStrategy(ROW_HEIGHT_GUESS, 200, 400);
  private measured = ROW_HEIGHT_GUESS;

  constructor() {
    const destroyRef = inject(DestroyRef);
    effect(() => this.apply());
    afterNextRender(() => {
      const wrapper = this.host.querySelector(':scope > .cdk-virtual-scroll-content-wrapper');
      if (wrapper) __observeResize(wrapper, () => this.measure(), destroyRef, { skipHidden: true });
      this.measure();
    });
  }

  private measure(): void {
    if (this.rowHeight() !== null) return;
    const row = this.host.querySelector<HTMLElement>(
      '.adw-column-view > tbody > tr:not(.adw-column-view-placeholder, .cdk-no-data-row)',
    );
    const height = row ? Math.round(row.getBoundingClientRect().height * 100) / 100 : 0;
    if (height <= 0 || Math.abs(height - this.measured) < 0.5) return;
    this.measured = height;
    this.apply();
  }

  private apply(): void {
    const min = this.minBufferPx();
    this.strategy.updateItemAndBufferSize(this.rowHeight() ?? this.measured, min, Math.max(min, this.maxBufferPx()));
  }
}
