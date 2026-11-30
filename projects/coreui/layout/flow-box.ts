// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkflowbox.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { Directionality } from '@angular/cdk/bidi';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  forwardRef,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  __CPUI_LIST as CPUI_LIST,
  __CPUI_LIST_ROW as CPUI_LIST_ROW,
  __CpuiListBase as CpuiListBase,
  __CpuiListRowBase as CpuiListRowBase,
  __ROW_ACTIVATOR as ROW_ACTIVATOR,
} from 'commonpoint-health-coreui/list';
import { __uniqueId as uniqueId, __isRendered, __observeResize, __loadStyles } from 'commonpoint-health-coreui';
import { __CpuiFlowBoxStyles } from './flow-box-styles';
import { __CpuiListStyles } from 'commonpoint-health-coreui/list';

/**
 * A child of `cpui-flow-box` (GtkFlowBoxChild): any content, selectable in a
 * selectable flow box, or `activatable` (with `activated`) in a plain one.
 * `value` identifies it in the selection.
 */
@Component({
  selector: 'cpui-flow-box-child',
  exportAs: 'cpuiFlowBoxChild',
  template: `${ROW_ACTIVATOR}<div class="cpui-flow-box-child-content" [id]="contentId"><ng-content /></div>`,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: CPUI_LIST_ROW, useExisting: forwardRef(() => CpuiFlowBoxChild) }],
  host: { class: 'cpui-flow-box-child' },
})
export class CpuiFlowBoxChild extends CpuiListRowBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiListStyles, __CpuiFlowBoxStyles);
  protected readonly contentId = uniqueId('cpui-flow-box-child');

  /** The child's value in a selectable flow box (defaults to the child itself). */
  readonly value = input<unknown>(undefined);

  protected override rowValue(): unknown {
    return this.value();
  }

  labelId(): string | null {
    return this.contentId;
  }

  descriptionId(): string | null {
    return null;
  }
}

/**
 * Children in lines that wrap (GtkFlowBox): as many per line as fit, between
 * `minChildrenPerLine` and `maxChildrenPerLine`. Children keep their natural
 * width; `homogeneous` gives them all the width of the widest, in equal
 * columns (GtkFlowBox:homogeneous, the look of GtkGridView).
 *
 * ```html
 * <cpui-flow-box homogeneous [columnSpacing]="6" [rowSpacing]="6" selectionMode="single" [(value)]="bed">
 *   @for (b of beds; track b.id) {
 *     <cpui-flow-box-child [value]="b.id">{{ b.label }}</cpui-flow-box-child>
 *   }
 * </cpui-flow-box>
 * ```
 *
 * `selectionMode` none (default; GTK's is single) makes a plain `list`; the
 * others an APG listbox with `[(value)]` / Angular forms. Arrow keys move in
 * two dimensions: Left / Right in reading order, Up / Down to the nearest
 * child in the line above or below.
 */
@Component({
  selector: 'cpui-flow-box',
  exportAs: 'cpuiFlowBox',
  template: '<ng-content />',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: CPUI_LIST, useExisting: forwardRef(() => CpuiFlowBox) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CpuiFlowBox), multi: true },
  ],
  host: {
    class: 'cpui-flow-box',
    '[class.homogeneous]': 'homogeneous()',
    '[style.--cpui-flow-box-column-spacing.px]': 'columnSpacing()',
    '[style.--cpui-flow-box-row-spacing.px]': 'rowSpacing()',
    '[style.--cpui-flow-box-max-per-line]': 'maxChildrenPerLine()',
    '[style.--cpui-flow-box-min-per-line]': 'minChildrenPerLine() || 1',
    '[style.--cpui-flow-box-child-size.px]': 'homogeneous() ? childSize() : null',
  },
})
export class CpuiFlowBox extends CpuiListBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiListStyles, __CpuiFlowBoxStyles);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly dir = inject(Directionality);

  /** All children as wide as the widest, in equal columns (GtkFlowBox:homogeneous). */
  readonly homogeneous = input(false, { transform: booleanAttribute });
  /** Space between children in a line, px (GtkFlowBox:column-spacing). */
  readonly columnSpacing = input(0, { transform: numberAttribute });
  /** Space between lines, px (GtkFlowBox:row-spacing). */
  readonly rowSpacing = input(0, { transform: numberAttribute });
  /** At least this many children per line, narrowing them if needed (GtkFlowBox:min-children-per-line). */
  readonly minChildrenPerLine = input(0, { transform: numberAttribute });
  /** At most this many children per line (GtkFlowBox:max-children-per-line). */
  readonly maxChildrenPerLine = input(7, { transform: numberAttribute });

  /** Natural width of the widest child, for homogeneous columns. */
  protected readonly childSize = signal(0);

  constructor() {
    super();
    // Homogeneous: measure the widest child's natural width (GTK sizes the
    // columns from it). The contents are sized to max-content only while
    // measuring, so they fill their columns otherwise. Measured again when the
    // children change and when the box resizes (fonts, text size).
    const destroyRef = inject(DestroyRef);
    let observer: ResizeObserver | null = null;
    destroyRef.onDestroy(() => observer?.disconnect());
    afterRenderEffect(() => {
      this.rows();
      observer?.disconnect();
      observer = null;
      if (!this.homogeneous() || typeof ResizeObserver === 'undefined') return;
      const measure = (): number | null => {
        if (!__isRendered(this.host)) return null; // hidden: keep the last size (see __observeResize)
        this.host.classList.add('measuring');
        let widest = 0;
        for (const content of this.host.querySelectorAll<HTMLElement>(
          ':scope > .cpui-flow-box-child > .cpui-flow-box-child-content',
        )) {
          widest = Math.max(widest, content.getBoundingClientRect().width);
        }
        this.host.classList.remove('measuring');
        return Math.ceil(widest);
      };
      // From the observer, the box is measured and sized a frame later: inside the observer's
      // delivery, the measuring layout and the new size (change detection runs in a microtask) resized
      // the box again, and the browser reported a "ResizeObserver loop" error (seen when OpenDyslexic
      // loaded). A host resize alone does not change the children's natural width, so the lag shows
      // only when their text changes size.
      let frame = 0;
      const view = this.host.ownerDocument.defaultView;
      observer = __observeResize(
        this.host,
        () => {
          if (!view) return;
          view.cancelAnimationFrame(frame);
          frame = view.requestAnimationFrame(() => {
            const size = measure();
            if (size !== null) this.childSize.set(size);
          });
        },
        destroyRef,
        { skipHidden: true },
      );
      destroyRef.onDestroy(() => view?.cancelAnimationFrame(frame));
      const size = measure();
      if (size !== null) this.childSize.set(size);
    });
  }

  /** 2-D movement (gtkflowbox.c gtk_flow_box_move_cursor). */
  protected override usesFocusKeyManager(): boolean {
    return false;
  }

  protected override adjacent(
    key: string,
    current: HTMLElement,
    items: readonly HTMLElement[],
  ): HTMLElement | null | undefined {
    const index = items.indexOf(current);
    const rtl = this.dir.value === 'rtl';
    switch (key) {
      case 'ArrowRight':
        return items[index + (rtl ? -1 : 1)] ?? null;
      case 'ArrowLeft':
        return items[index + (rtl ? 1 : -1)] ?? null;
      case 'Home':
        return items[0] ?? null;
      case 'End':
        return items[items.length - 1] ?? null;
      case 'ArrowDown':
      case 'ArrowUp':
        return nearestInNextLine(current, items, key === 'ArrowDown' ? 1 : -1);
      default:
        return undefined;
    }
  }
}

/** The item in the adjacent line (above / below) whose centre is closest to `current`'s. */
function nearestInNextLine(current: HTMLElement, items: readonly HTMLElement[], direction: 1 | -1): HTMLElement | null {
  const from = current.getBoundingClientRect();
  const centre = (r: DOMRect) => (r.left + r.right) / 2;
  let lineTop: number | null = null;
  let best: HTMLElement | null = null;
  let bestDx = Infinity;
  const rects = items.map((el) => ({ el, r: el.getBoundingClientRect() }));
  // The nearest line in that direction.
  for (const { r } of rects) {
    const beyond = direction === 1 ? r.top >= from.bottom - 1 : r.bottom <= from.top + 1;
    if (!beyond) continue;
    if (lineTop === null || (direction === 1 ? r.top < lineTop : r.top > lineTop)) lineTop = r.top;
  }
  if (lineTop === null) return null;
  for (const { el, r } of rects) {
    if (Math.abs(r.top - lineTop) > 1) continue;
    const dx = Math.abs(centre(r) - centre(from));
    if (dx < bestDx) {
      bestDx = dx;
      best = el;
    }
  }
  return best;
}
