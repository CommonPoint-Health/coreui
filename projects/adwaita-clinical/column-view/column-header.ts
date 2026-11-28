// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkcolumnviewtitle.c, gtk/gtkcolumnviewcolumn.c (resizable, fixed-width)
// and gtk/gtkcolumnview.c (header drag and resize) (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  OnDestroy,
  afterRenderEffect,
  booleanAttribute,
  inject,
  input,
  model,
} from '@angular/core';
import { CdkColumnDef } from '@angular/cdk/table';
import { Directionality } from '@angular/cdk/bidi';
import { type DragRef, createDragRef } from '@angular/cdk/drag-drop';
import { AdwColumnView } from './column-view';
import { hasModifierKey } from '@angular/cdk/keycodes';

// gtkcolumnview.c: a resize grip of DRAG_WIDTH (8px) at the header's end; the column's minimum width.
const MIN_WIDTH = 40;
const STEP = 10;
const LARGE_STEP = 50;

const RESIZE = (name: string) => $localize`:@@adw.column-view.resize:Resize ${name}:column:`;

/**
 * A column header of `adw-column-view` (GtkColumnViewColumn's title):
 * `th[adwColumnHeader]` on a `cdk-header-cell`. It lets the column be moved
 * when the table's `reorderableColumns` is on (drag, or Ctrl+Shift+Left / Right
 * on the header), and resized with `resizable` (GtkColumnViewColumn:resizable):
 * a separator at the header's end takes a drag, Left / Right (Shift for larger
 * steps; mirrored in RTL), Home for the minimum and End or a double click for
 * the natural width. `[(width)]` is GtkColumnViewColumn:fixed-width in px
 * (null: natural). Decision 0040.
 *
 * ```html
 * <th cdk-header-cell *cdkHeaderCellDef adwColumnHeader resizable [(width)]="wardWidth">Ward</th>
 * ```
 */
@Directive({
  selector: 'th[adwColumnHeader]',
  exportAs: 'adwColumnHeader',
  host: {
    class: 'adw-column-header',
    '[class.resizable]': 'resizable()',
    '[class.reorderable]': 'table.reorderableColumns()',
    // A header that is neither a sort button nor otherwise focusable takes focus for the move keys.
    '[attr.tabindex]': 'table.reorderableColumns() && !hasButton() ? "0" : null',
    '[style.inline-size.px]': 'width()',
    '[style.min-inline-size.px]': 'width()',
    '[style.max-inline-size.px]': 'width()',
    '(keydown)': 'onKeydown($event)',
    '(click)': 'onClick($event)',
  },
})
export class AdwColumnHeader implements OnDestroy {
  readonly element = inject<ElementRef<HTMLTableCellElement>>(ElementRef).nativeElement;
  protected readonly table = inject<AdwColumnView<unknown>>(AdwColumnView);
  private readonly columnDef = inject(CdkColumnDef);
  private readonly dir = inject(Directionality, { optional: true });
  private readonly injector = inject(Injector);

  /** The column can be resized by the user (GtkColumnViewColumn:resizable). */
  readonly resizable = input(false, { transform: booleanAttribute });
  /** The column's width in px (GtkColumnViewColumn:fixed-width); null: its natural width. */
  readonly width = model<number | null>(null);

  /** The column's id (`cdkColumnDef`). */
  get column(): string {
    return this.columnDef.name;
  }

  /** @internal The header's drag, created by the table while columns are reorderable. */
  dragRef: DragRef<AdwColumnHeader> | null = null;
  private handle: HTMLElement | null = null;
  // A click that ends a drag is not a sort.
  private suppressClick = false;

  constructor() {
    this.table.registerHeader(this);
    // After rendering: the handle reads the header's laid-out width.
    afterRenderEffect(() => {
      this.resizable();
      this.width();
      this.syncHandle();
    });
    inject(DestroyRef).onDestroy(() => this.handle?.remove());
  }

  protected hasButton(): boolean {
    return !!this.element.querySelector(':scope > button');
  }

  /** The header's keyboard focus target: its sort button, else itself. */
  focusTarget(): HTMLElement {
    return this.element.querySelector<HTMLElement>(':scope > button') ?? this.element;
  }

  /** @internal Creates the header's drag (CDK drag-drop) for the table's header drop list. */
  createDrag(): DragRef<AdwColumnHeader> {
    if (this.dragRef) return this.dragRef;
    const ref = createDragRef<AdwColumnHeader>(this.injector, this.element, {
      dragStartThreshold: 5,
      pointerDirectionChangeThreshold: 5,
    });
    ref.data = this;
    ref.lockAxis = 'x';
    // adw: columnview button.dnd (_column-view.scss L63–69): the dragged header.
    ref.previewClass = ['adw-column-header', 'dnd'];
    ref.withPreviewContainer('parent');
    ref.dragStartDelay = { touch: 300, mouse: 0 };
    ref.ended.subscribe(() => {
      this.suppressClick = true;
      setTimeout(() => (this.suppressClick = false));
    });
    this.dragRef = ref;
    return ref;
  }

  /** @internal */
  disposeDrag(): void {
    this.dragRef?.dispose();
    this.dragRef = null;
  }

  protected onClick(event: MouseEvent): void {
    if (!this.suppressClick) return;
    event.stopPropagation();
    event.preventDefault();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.target === this.handle) return;
    if (!this.table.reorderableColumns() || !event.ctrlKey || !event.shiftKey || event.altKey || event.metaKey) return;
    const rtl = this.dir?.value === 'rtl';
    let step = 0;
    if (event.key === 'ArrowLeft') step = rtl ? 1 : -1;
    else if (event.key === 'ArrowRight') step = rtl ? -1 : 1;
    else return;
    event.preventDefault();
    const order = this.table.columnOrder();
    this.table.moveColumn(this.column, order.indexOf(this.column) + step);
  }

  // ------------------------------------------------------------ resizing
  // Own code, as the paned separator (decision 0015): CSS `resize` has no keyboard support and
  // does not apply to table cells.

  private syncHandle(): void {
    if (!this.resizable()) {
      this.handle?.remove();
      this.handle = null;
      return;
    }
    if (typeof document === 'undefined' || !this.element.isConnected) return;
    if (!this.handle) {
      const handle = this.element.ownerDocument.createElement('span');
      handle.className = 'adw-column-resize-handle';
      handle.setAttribute('role', 'separator');
      handle.setAttribute('aria-orientation', 'vertical');
      handle.tabIndex = 0;
      handle.addEventListener('pointerdown', (e) => this.onHandlePointerdown(e));
      // CDK drag starts on mousedown / touchstart: the grip resizes instead.
      handle.addEventListener('mousedown', (e) => e.stopPropagation());
      handle.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
      handle.addEventListener('click', (e) => e.stopPropagation());
      handle.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        this.width.set(null);
      });
      handle.addEventListener('keydown', (e) => this.onHandleKeydown(e));
      this.element.appendChild(handle);
      this.handle = handle;
    }
    const current = this.currentWidth();
    this.handle.setAttribute('aria-label', RESIZE(this.element.textContent?.trim() || this.column));
    this.handle.setAttribute('aria-valuemin', String(MIN_WIDTH));
    this.handle.setAttribute('aria-valuemax', String(Math.max(MIN_WIDTH, this.maxWidth())));
    this.handle.setAttribute('aria-valuenow', String(current));
  }

  private currentWidth(): number {
    return Math.round(this.width() ?? this.element.getBoundingClientRect().width);
  }

  /** The table's container width: a column can take at most that. */
  private maxWidth(): number {
    const table = this.element.closest('table');
    return Math.round(table?.parentElement?.clientWidth || table?.clientWidth || 0);
  }

  private setWidth(width: number): void {
    const max = Math.max(MIN_WIDTH, this.maxWidth() || Number.POSITIVE_INFINITY);
    this.width.set(Math.round(Math.min(max, Math.max(MIN_WIDTH, width))));
  }

  private onHandleKeydown(event: KeyboardEvent): void {
    if (hasModifierKey(event, 'altKey', 'ctrlKey', 'metaKey')) return;
    const rtl = this.dir?.value === 'rtl';
    const step = event.shiftKey ? LARGE_STEP : STEP;
    const current = this.currentWidth();
    switch (event.key) {
      case 'ArrowRight':
        this.setWidth(current + (rtl ? -step : step));
        break;
      case 'ArrowLeft':
        this.setWidth(current + (rtl ? step : -step));
        break;
      case 'Home':
        this.setWidth(MIN_WIDTH);
        break;
      case 'End':
        this.width.set(null);
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  private onHandlePointerdown(event: PointerEvent): void {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget as HTMLElement;
    handle.setPointerCapture?.(event.pointerId);
    handle.focus({ preventScroll: true });
    const start = this.currentWidth();
    const startX = event.clientX;
    const rtl = this.dir?.value === 'rtl';
    const move = (e: PointerEvent) => this.setWidth(start + (rtl ? startX - e.clientX : e.clientX - startX));
    const up = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  }

  ngOnDestroy(): void {
    this.disposeDrag();
    this.table.unregisterHeader(this);
  }
}
