// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkpaned.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { Directionality } from '@angular/cdk/bidi';
import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { __uniqueId as uniqueId, __isRendered, __observeResize } from 'adwaita-clinical';

const HANDLE_LABEL = $localize`:@@adw.paned.handle:Resize Panes`;

/** gtk_paned_move_handle: SINGLE_STEP_SIZE and PAGE_STEP_SIZE, px. */
const STEP = 1;
const PAGE = 75;

/**
 * Where a key moves a divider (gtk_paned_move_handle), or null for other keys:
 * arrows by 1px, Ctrl+arrows and Page Up / Down by 75px (mirrored in RTL),
 * Home / End to `min` / `max`. `current` is the distance from the start edge.
 * Shared with the split views' resize handle. Internal.
 */
export function panedKeyTarget(
  event: Pick<KeyboardEvent, 'key' | 'ctrlKey'>,
  current: number,
  min: number,
  max: number,
  rtl: boolean,
): number | null {
  const flip = rtl ? -1 : 1;
  const step = event.ctrlKey ? PAGE : STEP;
  switch (event.key) {
    case 'ArrowLeft':
    case 'ArrowUp':
      return current - step * flip;
    case 'ArrowRight':
    case 'ArrowDown':
      return current + step * flip;
    case 'PageUp':
      return current - PAGE * flip;
    case 'PageDown':
      return current + PAGE * flip;
    case 'Home':
      return min;
    case 'End':
      return max;
    default:
      return null;
  }
}

/** The start child of an `adw-paned` (GtkPaned:start-child). */
@Directive({ selector: '[adwPanedStart]' })
export class AdwPanedStart {}

/** The end child of an `adw-paned` (GtkPaned:end-child). */
@Directive({ selector: '[adwPanedEnd]' })
export class AdwPanedEnd {}

/**
 * The position for a new allocation (gtk_paned_compute_position): min / max
 * from the children's minimum sizes unless they may shrink; an unset position
 * follows the minimum sizes' ratio; a set one keeps its offset or ratio as
 * the size changes, by which children resize.
 */
export function panedComputePosition(o: {
  allocation: number;
  lastAllocation: number;
  position: number | null;
  startMin: number;
  endMin: number;
  resizeStart: boolean;
  resizeEnd: boolean;
  shrinkStart: boolean;
  shrinkEnd: boolean;
}): { position: number; min: number; max: number } {
  const min = o.shrinkStart ? 0 : o.startMin;
  let max = o.allocation;
  if (!o.shrinkEnd) max = Math.max(1, max - o.endMin);
  max = Math.max(min, max);
  let pos: number;
  if (o.position === null) {
    if (o.resizeStart && !o.resizeEnd) pos = Math.max(0, o.allocation - o.endMin);
    else if (!o.resizeStart && o.resizeEnd) pos = o.startMin;
    else if (o.startMin + o.endMin !== 0) pos = Math.floor(o.allocation * (o.startMin / (o.startMin + o.endMin)) + 0.5);
    else pos = Math.floor(o.allocation * 0.5 + 0.5);
  } else if (o.lastAllocation > 0) {
    if (o.resizeStart && !o.resizeEnd) pos = o.position + o.allocation - o.lastAllocation;
    else if (!(!o.resizeStart && o.resizeEnd)) pos = Math.floor(o.allocation * (o.position / o.lastAllocation) + 0.5);
    else pos = o.position;
  } else pos = o.position;
  return { position: Math.min(Math.max(pos, min), max), min, max };
}

/**
 * Two panes side by side (or stacked) with a divider between them that the
 * user drags or moves with the keyboard (GtkPaned; APG Window Splitter).
 *
 * ```html
 * <adw-paned [(position)]="listWidth" [shrinkStartChild]="false">
 *   <adw-list-box adwPanedStart aria-label="Patients">…</adw-list-box>
 *   <section adwPanedEnd>…</section>
 * </adw-paned>
 * ```
 *
 * `position` is the start child's size in px (null: from the children's
 * minimum sizes). The divider (role separator) is a tab stop; arrows move it
 * by 1px, Ctrl+arrows and Page Up / Down by 75px (mirrored in RTL), Home / End
 * to the limits; Escape puts it back where it was when it got focus. F8 in a
 * child jumps to the divider, and Enter / Space or Escape go back. When the
 * paned resizes, `resizeStartChild` / `resizeEndChild` decide which child
 * takes the change; `shrinkStartChild` / `shrinkEndChild` false keep a child
 * at least at its minimum size. `wideHandle` draws a 5px divider.
 */
@Component({
  selector: 'adw-paned',
  exportAs: 'adwPaned',
  template: `
    <div class="start-child" #start [id]="startId" [class.hidden]="hideStart()"
         [style.flex-basis]="startBasis()"><ng-content select="[adwPanedStart]" /></div>
    <div class="separator" #handle tabindex="0" role="separator" [class.wide]="wideHandle()"
         [attr.aria-orientation]="orientation() === 'horizontal' ? 'vertical' : 'horizontal'"
         [attr.aria-label]="label() || handleLabel" [attr.aria-controls]="startId"
         [attr.aria-valuenow]="valueNow()" aria-valuemin="0" aria-valuemax="100"
         [attr.aria-valuetext]="valueText()"
         (pointerdown)="onPointerDown($event)" (pointermove)="onPointerMove($event)"
         (pointerup)="endDrag($event)" (pointercancel)="endDrag($event)" (lostpointercapture)="dragging.set(false)"
         (keydown)="onHandleKeydown($event)" (focus)="onHandleFocus()"></div>
    <div class="end-child" [class.hidden]="hideEnd()"><ng-content select="[adwPanedEnd]" /></div>
  `,
  styleUrl: './paned.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-paned',
    '[class.horizontal]': 'orientation() === "horizontal"',
    '[class.vertical]': 'orientation() === "vertical"',
    '[class.dragging]': 'dragging()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class AdwPaned {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly dir = inject(Directionality, { optional: true });
  private readonly destroyRef = inject(DestroyRef);
  protected readonly startId = uniqueId('adw-paned-start');
  protected readonly handleLabel = HANDLE_LABEL;

  /** `horizontal`: side by side (default); `vertical`: stacked (GtkOrientable:orientation). */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** The start child's size in px; null until the user or the app sets it (GtkPaned:position). */
  readonly position = model<number | null>(null);
  /** A 5px divider instead of 1px (GtkPaned:wide-handle). */
  readonly wideHandle = input(false, { transform: booleanAttribute });
  /** The start child takes size changes (GtkPaned:resize-start-child). */
  readonly resizeStartChild = input(true, { transform: booleanAttribute });
  /** The end child takes size changes (GtkPaned:resize-end-child). */
  readonly resizeEndChild = input(true, { transform: booleanAttribute });
  /** The start child may get smaller than its minimum size (GtkPaned:shrink-start-child). */
  readonly shrinkStartChild = input(true, { transform: booleanAttribute });
  /** The end child may get smaller than its minimum size (GtkPaned:shrink-end-child). */
  readonly shrinkEndChild = input(true, { transform: booleanAttribute });
  /** The divider's accessible name (default "Resize Panes"); e.g. name it after the start pane. */
  readonly label = input<string>('');

  /** The smallest position the divider can take now, px (GtkPaned:min-position). */
  readonly minPosition = signal(0);
  /** The largest position the divider can take now, px (GtkPaned:max-position). */
  readonly maxPosition = signal(0);

  /** The divider's current position, px; null before the first layout. */
  protected readonly current = signal<number | null>(null);
  protected readonly dragging = signal(false);
  private readonly allocation = signal(0);
  private lastAllocation = 0;
  private startMin = 0;
  private endMin = 0;
  /** Position when the divider got focus (gtk_paned_cancel_position restores it). */
  private originalPosition: number | null = null;
  /** The element focused before F8 jumped to the divider. */
  private savedFocus: HTMLElement | null = null;
  private dragOffset = 0;

  private readonly start = viewChild.required<ElementRef<HTMLElement>>('start');
  private readonly handle = viewChild.required<ElementRef<HTMLElement>>('handle');

  protected readonly startBasis = computed(() => {
    const current = this.current() ?? this.position();
    return current === null ? '50%' : `${current}px`;
  });
  protected readonly hideStart = computed(() => this.current() === 0);
  protected readonly hideEnd = computed(() => {
    const current = this.current();
    return current !== null && this.allocation() > 0 && current >= this.allocation();
  });
  /** APG: the start pane's share, 0–100. */
  protected readonly valueNow = computed(() => {
    const current = this.current();
    const allocation = this.allocation();
    if (current === null || allocation <= 0) return 50;
    return Math.round((current / allocation) * 100);
  });
  protected readonly valueText = computed(() => {
    const current = this.current();
    return current === null ? null : `${this.valueNow()}% (${current}px)`;
  });

  constructor() {
    let observer: ResizeObserver | null = null;
    this.destroyRef.onDestroy(() => observer?.disconnect());
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      observer = __observeResize(this.host, () => this.allocate(), this.destroyRef, { skipHidden: true });
      this.allocate();
    });
    // The app set the position: clamp it to the limits (gtk_paned_set_position).
    effect(() => {
      const position = this.position();
      untracked(() => {
        if (position === null || position === this.current() || this.allocation() <= 0) return;
        this.setCurrent(position, false);
      });
    });
    // The limits change with the shrink inputs.
    effect(() => {
      this.shrinkStartChild();
      this.shrinkEndChild();
      this.orientation();
      untracked(() => {
        if (this.allocation() > 0) this.allocate();
      });
    });
  }

  private get vertical(): boolean {
    return this.orientation() === 'vertical';
  }

  private get rtl(): boolean {
    if (this.vertical) return false;
    if (this.dir) return this.dir.value === 'rtl';
    return this.document.defaultView?.getComputedStyle(this.host).direction === 'rtl';
  }

  /** gtk_paned_size_allocate → gtk_paned_calc_position. */
  private allocate(): void {
    if (!__isRendered(this.host)) return; // hidden: keep the position (see __observeResize)
    const handle = this.handle().nativeElement;
    const total = this.vertical ? this.host.clientHeight : this.host.clientWidth;
    const handleSize = this.vertical ? handle.offsetHeight : handle.offsetWidth;
    const allocation = Math.max(0, total - handleSize);
    this.measureMinimums();
    const { position, min, max } = panedComputePosition({
      allocation,
      lastAllocation: this.lastAllocation,
      position: this.current() ?? this.position(),
      startMin: this.startMin,
      endMin: this.endMin,
      resizeStart: this.resizeStartChild(),
      resizeEnd: this.resizeEndChild(),
      shrinkStart: this.shrinkStartChild(),
      shrinkEnd: this.shrinkEndChild(),
    });
    this.lastAllocation = allocation;
    this.allocation.set(allocation);
    this.minPosition.set(min);
    this.maxPosition.set(max);
    this.current.set(position);
    // Only report a position once one was set (GtkPaned:position-set).
    if (this.position() !== null && this.position() !== position) this.position.set(position);
  }

  /** The children's minimum sizes along the orientation (their min-content). */
  private measureMinimums(): void {
    const measure = (pane: Element | null): number => {
      const el = pane as HTMLElement | null;
      if (!el) return 0;
      // Briefly sized to its content's minimum; the inline style (flex-basis) is put back as it was.
      const css = el.style.cssText;
      el.style.flex = 'none';
      if (this.vertical) el.style.blockSize = 'min-content';
      else el.style.inlineSize = 'min-content';
      const size = this.vertical ? el.getBoundingClientRect().height : el.getBoundingClientRect().width;
      el.style.cssText = css;
      return Math.ceil(size);
    };
    const start = this.start().nativeElement;
    this.startMin = measure(start);
    this.endMin = measure(this.host.querySelector(':scope > .end-child'));
  }

  private setCurrent(position: number, report = true): void {
    const clamped = Math.min(Math.max(Math.round(position), this.minPosition()), this.maxPosition());
    this.current.set(clamped);
    if (report || this.position() !== null) this.position.set(clamped);
  }

  // ------------------------------------------------------------ pointer

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 || this.current() === null) return;
    event.preventDefault();
    const handle = this.handle().nativeElement;
    handle.setPointerCapture?.(event.pointerId);
    handle.focus({ preventScroll: true });
    this.dragOffset = this.pointerPos(event) - (this.current() ?? 0);
    this.dragging.set(true);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (!this.dragging()) return;
    this.setCurrent(this.pointerPos(event) - this.dragOffset);
  }

  protected endDrag(event: PointerEvent): void {
    if (!this.dragging()) return;
    this.handle().nativeElement.releasePointerCapture?.(event.pointerId);
    this.dragging.set(false);
    this.originalPosition = this.current();
  }

  /** The pointer's distance from the paned's start edge (the right edge in RTL). */
  private pointerPos(event: PointerEvent): number {
    const rect = this.host.getBoundingClientRect();
    if (this.vertical) return event.clientY - rect.top;
    return this.rtl ? rect.right - event.clientX : event.clientX - rect.left;
  }

  // ------------------------------------------------------------ keyboard

  protected onHandleFocus(): void {
    this.originalPosition = this.current();
  }

  /** gtk_paned_move_handle, cancel_position, accept_position. */
  protected onHandleKeydown(event: KeyboardEvent): void {
    const current = this.current();
    if (current === null) return;
    const next = panedKeyTarget(event, current, this.minPosition(), this.maxPosition(), this.rtl);
    if (next !== null) {
      event.preventDefault();
      this.setCurrent(next);
      return;
    }
    switch (event.key) {
      case 'Escape':
        if (this.originalPosition !== null && this.originalPosition !== current) {
          event.preventDefault();
          this.setCurrent(this.originalPosition);
        }
        this.returnFocus(event);
        return;
      case 'Enter':
      case ' ':
        this.originalPosition = current;
        this.returnFocus(event);
        return;
    }
  }

  /** F8 / Shift+F8 in a child: to the divider (gtk_paned_cycle_handle_focus). */
  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'F8' || event.defaultPrevented) return;
    const handle = this.handle().nativeElement;
    const target = event.target as HTMLElement | null;
    if (!target || target === handle) return;
    // Only from this paned's own children, not a nested paned's.
    if (target.closest('.adw-paned') !== this.host) return;
    event.preventDefault();
    this.savedFocus = this.document.activeElement as HTMLElement | null;
    handle.focus();
  }

  private returnFocus(event: KeyboardEvent): void {
    if (!this.savedFocus) return;
    event.preventDefault();
    const saved = this.savedFocus;
    this.savedFocus = null;
    saved.focus();
  }
}
