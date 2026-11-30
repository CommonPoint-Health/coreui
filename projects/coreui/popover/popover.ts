// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkpopover.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  TemplateRef,
  ViewContainerRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  contentChild,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { InputModalityDetector, InteractivityChecker } from '@angular/cdk/a11y';
import { Directionality } from '@angular/cdk/bidi';
import { ConnectedPosition, ConnectionPositionPair, Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { Subscription } from 'rxjs';
import { __uniqueId as uniqueId, __observeResize, __tabbables, __twoWay } from 'commonpoint-health-coreui';
import { hasModifierKey } from '@angular/cdk/keycodes';

/** Where the popover opens relative to its anchor; `start` / `end` follow the text direction. */
export type PopoverPosition = 'below' | 'above' | 'start' | 'end';

/** Where focus goes when the popover opens. */
export type PopoverFocus = 'first' | 'last' | 'none';

// gtkpopover.c
/** TAIL_GAP_WIDTH: the arrow's base. */
const TAIL_GAP_WIDTH = 24;
/** $popover_radius (adw: _common.scss): the arrow stays clear of the corners. */
const POPOVER_RADIUS = 15;

/** How the popover lines up with its anchor along the side it is on. */
export type PopoverAlign = 'center' | 'start';

/**
 * CDK positions for each side: the preferred one, then the opposite one (GTK
 * flips, never changes axis). `align` start lines up the start edges
 * (GtkDropDown's popup, halign start); `gap` is the space to the anchor.
 */
export function popoverPositions(position: PopoverPosition, align: PopoverAlign = 'center', gap = 0): ConnectedPosition[] {
  const x = align === 'start' ? 'start' : 'center';
  const y = align === 'start' ? 'top' : 'center';
  const below: ConnectedPosition = { originX: x, originY: 'bottom', overlayX: x, overlayY: 'top', offsetY: gap };
  const above: ConnectedPosition = { originX: x, originY: 'top', overlayX: x, overlayY: 'bottom', offsetY: -gap };
  const end: ConnectedPosition = { originX: 'end', originY: y, overlayX: 'start', overlayY: y, offsetX: gap };
  const start: ConnectedPosition = { originX: 'start', originY: y, overlayX: 'end', overlayY: y, offsetX: -gap };
  switch (position) {
    case 'below':
      return [below, above];
    case 'above':
      return [above, below];
    case 'end':
      return [end, start];
    case 'start':
      return [start, end];
  }
}

/** The side of the anchor a CDK connection pair puts the popover on. */
export function popoverSide(pair: ConnectionPositionPair): PopoverPosition {
  if (pair.originY === 'bottom' && pair.overlayY === 'top') return 'below';
  if (pair.originY === 'top' && pair.overlayY === 'bottom') return 'above';
  return pair.overlayX === 'start' ? 'end' : 'start';
}

/**
 * Lazy content for `cpui-popover`: created when the popover opens.
 *
 * ```html
 * <cpui-popover><ng-template cpuiPopoverContent>…</ng-template></cpui-popover>
 * ```
 */
@Directive({ selector: 'ng-template[cpuiPopoverContent]' })
export class CpuiPopoverContent {
  readonly template = inject(TemplateRef);
}

/**
 * A popover (GtkPopover; APG Dialog, non-modal): a box with an arrow pointing
 * at the element that opened it.
 *
 * ```html
 * <button cpui-button [cpuiPopoverTrigger]="info">Details</button>
 * <cpui-popover #info aria-label="Details">…</cpui-popover>
 * ```
 *
 * Below its anchor by default, flipped to the other side when there is no
 * room and pushed into the viewport; the arrow keeps pointing at the anchor's
 * centre. With `autohide` (the default, as GTK) it takes focus when it
 * opens, closes on a click outside, on Escape or when focus leaves it, and
 * gives focus back to its anchor. Without it, it stays open until closed.
 */
@Component({
  selector: 'cpui-popover',
  exportAs: 'cpuiPopover',
  imports: [NgTemplateOutlet],
  styleUrl: './popover.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cpui-popover-host' },
  template: `
    <ng-template #panel>
      <div
        class="cpui-popover"
        [class.osd]="osd()"
        [class.menu]="menu()"
        [class.has-arrow]="hasArrow()"
        [attr.data-cpui-side]="side()"
        [attr.id]="id"
        [attr.role]="role()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        tabindex="-1"
        (focusout)="onFocusOut($event)"
      >
        @if (hasArrow()) {
          <svg class="cpui-popover-arrow" aria-hidden="true" viewBox="0 0 24 13" focusable="false">
            <path class="fill" d="M0 13 12 1 24 13Z" />
            <path class="edge" d="M0 13 12 1 24 13" />
          </svg>
        }
        <div class="contents">
          @if (lazy(); as lazy) {
            <ng-container [ngTemplateOutlet]="lazy.template" />
          } @else {
            <ng-content />
          }
        </div>
      </div>
    </ng-template>
  `,
})
export class CpuiPopover {
  private readonly overlay = inject(Overlay);
  private readonly vcr = inject(ViewContainerRef);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dir = inject(Directionality);
  private readonly checker = inject(InteractivityChecker);
  private readonly modality = inject(InputModalityDetector);
  private readonly document = inject(DOCUMENT);

  /** Preferred side (GtkPopover:position; GTK's default is below). */
  readonly position = input<PopoverPosition>('below');
  /** Internal: menus and dropdowns pick the side when opening. */
  readonly __position = signal<PopoverPosition | null>(null);
  /**
   * Internal: an element that belongs with the anchor (a combo row whose arrow
   * is the anchor): clicks and focus there do not count as outside.
   */
  readonly __owner = signal<HTMLElement | null>(null);
  /** Internal: boxes of nested popovers opened from this one (nested menus): theirs count as this one's. */
  readonly __owners = signal<readonly HTMLElement[]>([]);
  /** Internal: dropdowns line up with the button's start, with a gap. */
  readonly __align = signal<PopoverAlign>('center');
  readonly __gap = signal(0);
  /** Draw the arrow (GtkPopover:has-arrow). */
  readonly hasArrow = input(true, { transform: booleanAttribute });
  /** Close on outside clicks and when focus leaves; take focus when opening (GtkPopover:autohide). */
  readonly autohide = input(true, { transform: booleanAttribute });
  /** On-screen-display look (`.osd popover`). */
  readonly osd = input(false, { transform: booleanAttribute });
  /** The box's role; menus and lists use the box with their own role inside. */
  readonly role = input<string | null>('dialog');
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
  /** Whether it is open. Opening needs an anchor: open it from a trigger or with `show(anchor)`. */
  readonly open = input(false, { transform: booleanAttribute });
  readonly openChange = output<boolean>();
  /** Current `open`: follows the input; `set()` changes it from code and emits `openChange`. */
  readonly openState = __twoWay(this.open, this.openChange);
  /** Emitted after it closes. */
  readonly closed = output<void>();

  /** Internal: popover menus set the `.menu` look. */
  readonly menu = signal(false);
  /** The side it is on now (after flipping). */
  readonly side = signal<PopoverPosition>('below');
  readonly id = uniqueId('cpui-popover');

  protected readonly lazy = contentChild(CpuiPopoverContent);
  private readonly panel = viewChild.required<TemplateRef<unknown>>('panel');

  private readonly anchorSig = signal<HTMLElement | null>(null);
  private get anchor(): HTMLElement | null {
    return this.anchorSig();
  }
  private hosted: HTMLElement | null = null;
  private placeholder: Comment | null = null;
  private overlayRef: OverlayRef | null = null;
  private subs = new Subscription();
  private resize: ResizeObserver | null | undefined;
  private initialFocus: PopoverFocus = 'first';
  private releaseTabTrap: (() => void) | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.detach(false, false);
      this.overlayRef?.dispose();
    });
    // Keep the overlay in step with `open` set from outside (e.g. `[(open)]`).
    effect(() => {
      const open = this.openState();
      untracked(() => {
        if (open && !this.overlayRef?.hasAttached()) {
          if (this.anchor) this.attach();
          else this.openState.set(false);
        } else if (!open && this.overlayRef?.hasAttached()) {
          this.detach(true);
        }
      });
    });
  }

  /** The element the popover points at. */
  readonly anchorElement = this.anchorSig.asReadonly();

  /** The popover's box while open. */
  get element(): HTMLElement | null {
    return (this.overlayRef?.overlayElement.querySelector('.cpui-popover') as HTMLElement | null) ?? null;
  }

  /** Sets the element the popover points at, without opening it. */
  setAnchor(anchor: HTMLElement): void {
    if (this.anchorSig() === anchor) return;
    if (this.overlayRef?.hasAttached()) this.hide(false);
    this.anchorSig.set(anchor);
    if (this.overlayRef) {
      this.overlayRef.dispose();
      this.overlayRef = null;
    }
  }

  /** Opens the popover at `anchor` (or the last anchor). `focus` says what gets focus with autohide. */
  show(anchor?: HTMLElement, focus: PopoverFocus = 'first'): void {
    if (anchor) this.setAnchor(anchor);
    if (!this.anchor) throw new Error('cpui-popover: show() needs an anchor element.');
    this.initialFocus = focus;
    if (this.overlayRef?.hasAttached()) {
      this.focusInitial();
      return;
    }
    this.attach();
    this.openState.set(true);
  }

  /** Closes the popover. `restoreFocus` (default) moves focus back to the anchor if it was inside. */
  hide(restoreFocus = true): void {
    if (!this.overlayRef?.hasAttached()) return;
    this.detach(restoreFocus);
    this.openState.set(false);
  }

  /** Opens or closes the popover. */
  toggle(anchor?: HTMLElement, focus: PopoverFocus = 'first'): void {
    if (this.overlayRef?.hasAttached()) this.hide();
    else this.show(anchor, focus);
  }

  /**
   * Internal (popover menus): shows `el` in the box instead of the projected
   * content. The element is moved into the box while open and put back after.
   */
  __setElement(el: HTMLElement | null): void {
    this.unmountElement();
    this.hosted = el;
    this.mountElement();
  }

  /** Re-measures the position (after content changes the popover's size). */
  updatePosition(): void {
    this.overlayRef?.updatePosition();
  }

  private attach(): void {
    const anchor = this.anchor!;
    this.overlayRef ??= this.overlay.create({
      positionStrategy: this.overlay
        .position()
        .flexibleConnectedTo(anchor)
        .withFlexibleDimensions(false)
        .withViewportMargin(6)
        .withPush(true),
      scrollStrategy: this.overlay.scrollStrategies.reposition({ scrollThrottle: 20 }),
      direction: this.dir,
      panelClass: 'cpui-popover-pane',
    });
    const ref = this.overlayRef;
    const position = this.__position() ?? this.position();
    const strategy = ref.getConfig().positionStrategy as ReturnType<
      ReturnType<Overlay['position']>['flexibleConnectedTo']
    >;
    strategy.withPositions(popoverPositions(position, this.__align(), this.__gap()));
    this.side.set(position);
    ref.attach(new TemplatePortal(this.panel(), this.vcr));
    this.mountElement();

    this.subs = new Subscription();
    this.subs.add(
      strategy.positionChanges.subscribe((change) => {
        this.side.set(popoverSide(change.connectionPair));
        this.placeArrow();
      }),
    );
    this.subs.add(
      ref.outsidePointerEvents().subscribe((event) => {
        const target = event.target as Node | null;
        if (!this.autohide() || (target && this.isOwn(target))) return;
        this.hide(false);
      }),
    );
    this.subs.add(
      ref.keydownEvents().subscribe((event) => {
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        this.hide();
      }),
    );
    // The anchor too: a label that grows (a web font swapping in) moves its centre, and
    // CDK only repositions on scroll and viewport resize.
    const watched = this.anchor ? [ref.overlayElement, this.anchor] : ref.overlayElement;
    this.resize = __observeResize(watched, () => {
      ref.updatePosition();
      this.placeArrow();
    }, this.destroyRef);
    afterNextRender(
      () => {
        ref.updatePosition();
        this.placeArrow();
        this.trapFocus();
        this.focusInitial();
      },
      { injector: this.injector },
    );
  }

  private detach(restoreFocus: boolean, emit = true): void {
    this.subs.unsubscribe();
    this.releaseTabTrap?.();
    this.releaseTabTrap = null;
    this.resize?.disconnect();
    this.resize = undefined;
    const ref = this.overlayRef;
    if (!ref?.hasAttached()) {
      if (ref && !this.anchor) ref.dispose();
      return;
    }
    const active = this.document.activeElement;
    const focusInside = !!active && (ref.overlayElement.contains(active) || active === this.document.body);
    this.unmountElement();
    ref.detach();
    if (restoreFocus && focusInside) this.anchor?.focus();
    if (emit) this.closed.emit();
  }

  private isOwn(node: Node): boolean {
    return (
      !!this.anchor?.contains(node) || !!this.__owner()?.contains(node) || this.__owners().some((o) => o.contains(node))
    );
  }

  private mountElement(): void {
    const contents = this.overlayRef?.hasAttached()
      ? this.overlayRef.overlayElement.querySelector('.cpui-popover > .contents')
      : null;
    if (!contents || !this.hosted || this.placeholder) return;
    this.placeholder = this.document.createComment('cpui-popover');
    this.hosted.before(this.placeholder);
    contents.append(this.hosted);
  }

  private unmountElement(): void {
    if (this.placeholder && this.hosted) this.placeholder.replaceWith(this.hosted);
    this.placeholder = null;
  }

  /**
   * An autohide popover is modal in GTK: Tab and Shift+Tab cycle inside it. Without this a
   * forward Tab from the last control left the page (the overlay is the last thing in the
   * document) and the popover stayed open behind it.
   *
   * Own code rather than CDK's FocusTrap: its anchors are `tabindex="0"` elements with
   * `aria-hidden="true"`, which fail axe `aria-hidden-focus` (WCAG 4.1.2). Every Tab moves focus
   * itself, to the next or previous tabbable element, wrapping at the ends: leaving it to the
   * browser let WebKit on macOS, whose Tab skips buttons, jump out past the last link or field.
   */
  private trapFocus(): void {
    const box = this.element;
    if (!box || !this.autohide() || this.releaseTabTrap) return;
    const onKeydown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || event.defaultPrevented || hasModifierKey(event, 'altKey', 'ctrlKey', 'metaKey')) return;
      event.preventDefault();
      const tabbable = __tabbables(box, this.checker);
      const n = tabbable.length;
      if (!n) return;
      // From a non-tabbable element (the box, a roving item): step from where it sits in the order.
      const active = this.document.activeElement;
      let at = tabbable.findIndex((el) => el === active);
      if (at < 0 && active) {
        const next = tabbable.findIndex((el) => !!(active.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING));
        // Forward lands on `next`, backward on the one before it; past the last, both wrap.
        at = next < 0 ? (event.shiftKey ? n : n - 1) : event.shiftKey ? next : next - 1;
      }
      tabbable[(at + (event.shiftKey ? -1 : 1) + n) % n].focus();
    };
    box.addEventListener('keydown', onKeydown);
    this.releaseTabTrap = () => box.removeEventListener('keydown', onKeydown);
  }

  private focusInitial(): void {
    const box = this.element;
    if (!box || !this.autohide() || this.initialFocus === 'none') return;
    const focusable = __tabbables(box, this.checker);
    const target = (this.initialFocus === 'last' ? focusable.at(-1) : focusable[0]) ?? box;
    target.focus();
  }

  /** gtk_popover_get_gap_coords: the tip points at the anchor's centre, the base stays off the corners. */
  private placeArrow(): void {
    const box = this.element;
    if (!box || !this.anchor || !this.hasArrow()) return;
    const a = this.anchor.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    const side = this.side();
    const half = TAIL_GAP_WIDTH / 2;
    let offset: number;
    let size: number;
    if (side === 'below' || side === 'above') {
      const tip = a.left + a.width / 2;
      const rtl = this.dir.value === 'rtl';
      offset = rtl ? b.right - tip : tip - b.left;
      size = b.width;
    } else {
      offset = a.top + a.height / 2 - b.top;
      size = b.height;
    }
    const clamped = Math.min(Math.max(offset, POPOVER_RADIUS + half), size - POPOVER_RADIUS - half);
    box.style.setProperty('--cpui-popover-arrow', `${Math.round(clamped)}px`);
  }

  /**
   * Internal: closes when keyboard focus moves out of the popover and its anchor (autohide).
   * Pointer presses are left to the outside-pointer handler, which spares the anchor: WebKit
   * does not focus a pressed button, so focus went to the page, the popover closed here and
   * the following click on the anchor reopened it.
   */
  protected onFocusOut(event: FocusEvent): void {
    if (!this.autohide() || this.modality.mostRecentModality !== 'keyboard') return;
    const next = event.relatedTarget as Node | null;
    if (!next) return; // focus went nowhere (a click on a non-focusable spot); the outside click handles it
    const box = event.currentTarget as HTMLElement;
    // The focus trap's anchors sit beside the box in the pane; they send focus back inside.
    if (box.contains(next) || this.isOwn(next) || this.overlayRef?.overlayElement.contains(next)) return;
    if (next instanceof Element && next.closest('.cdk-overlay-pane') && !next.closest('.cpui-popover-pane')) return;
    this.hide(false);
  }
}

/**
 * Opens an `cpui-popover` from a button (GtkMenuButton with a popover).
 *
 * Sets `aria-haspopup`, `aria-expanded` and `aria-controls`; a click toggles
 * the popover, which points at this element.
 */
@Directive({
  selector: '[cpuiPopoverTrigger]',
  exportAs: 'cpuiPopoverTrigger',
  host: {
    class: 'cpui-popover-trigger',
    '[attr.aria-haspopup]': 'popover().role() === "dialog" ? "dialog" : popover().role()',
    '[attr.aria-expanded]': 'popover().openState()',
    '[attr.aria-controls]': 'popover().openState() ? popover().id : null',
    '[class.has-open-popup]': 'popover().openState()',
    '(click)': 'popover().toggle(el)',
  },
})
export class CpuiPopoverTrigger {
  readonly popover = input.required<CpuiPopover>({ alias: 'cpuiPopoverTrigger' });
  protected readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    effect(() => this.popover().setAnchor(this.el));
  }
}
