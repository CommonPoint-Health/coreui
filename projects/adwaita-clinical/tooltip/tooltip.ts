// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtktooltip.c and gtk/gtktooltipwindow.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { AriaDescriber } from '@angular/cdk/a11y';
import { Directionality } from '@angular/cdk/bidi';
import { ConnectedPosition, Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { __observeResize } from 'adwaita-clinical';

/** Where the tooltip sits; `start` / `end` follow the text direction. */
export type TooltipPosition = 'below' | 'above' | 'start' | 'end';

// gtktooltip.c
const HOVER_TIMEOUT = 500;
const BROWSE_TIMEOUT = 60;
const BROWSE_DISABLE_TIMEOUT = 500;
/** gtktooltip.c anchor_rect_padding: the gap between the element and the tooltip. */
const ANCHOR_PADDING = 4;
/** Time to move the pointer from the element onto the tooltip (WCAG 1.4.13 hoverable). */
const LEAVE_GRACE = 100;

// GTK's browse mode is per display: once a tooltip has been shown, the next
// one shows after BROWSE_TIMEOUT, until none has been shown for BROWSE_DISABLE_TIMEOUT.
let visibleCount = 0;
let lastHiddenAt = -Infinity;
function startDelay(hoverDelay: number): number {
  const browsing = visibleCount > 0 || performance.now() - lastHiddenAt < BROWSE_DISABLE_TIMEOUT;
  return browsing ? Math.min(BROWSE_TIMEOUT, hoverDelay) : hoverDelay;
}

/** The tooltip box (GtkTooltipWindow). Internal. */
@Component({
  selector: 'adw-tooltip-panel',
  template: '{{ text() }}',
  styleUrl: './tooltip.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    // Not GTK's `.background` class: the library's .background utility would
    // repaint it in the window colours.
    class: 'adw-tooltip',
    // AriaDescriber gives the element its description; the box is for sight.
    'aria-hidden': 'true',
    '(pointerenter)': 'hovered.set(true)',
    '(pointerleave)': 'hovered.set(false); left()',
  },
})
export class AdwTooltipPanel {
  readonly text = signal('');
  readonly hovered = signal(false);
  /** Set by the directive: the pointer left the tooltip. */
  left: () => void = () => {};
}

const POSITIONS: Record<TooltipPosition, ConnectedPosition[]> = {
  // GDK_GRAVITY_SOUTH → GDK_GRAVITY_NORTH, flipped when there is no room.
  below: [
    { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: ANCHOR_PADDING },
    { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -ANCHOR_PADDING },
  ],
  above: [
    { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -ANCHOR_PADDING },
    { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: ANCHOR_PADDING },
  ],
  // CDK's start / end follow the direction.
  start: [
    { originX: 'start', originY: 'center', overlayX: 'end', overlayY: 'center', offsetX: -ANCHOR_PADDING },
    { originX: 'end', originY: 'center', overlayX: 'start', overlayY: 'center', offsetX: ANCHOR_PADDING },
  ],
  end: [
    { originX: 'end', originY: 'center', overlayX: 'start', overlayY: 'center', offsetX: ANCHOR_PADDING },
    { originX: 'start', originY: 'center', overlayX: 'end', overlayY: 'center', offsetX: -ANCHOR_PADDING },
  ],
};

/**
 * A tooltip (GtkWidget:tooltip-text, APG Tooltip) on any element.
 *
 * ```html
 * <button adw-button flat aria-label="Print" adwTooltip="Print the summary"><adw-icon name="printer-symbolic" /></button>
 * ```
 *
 * Shows after 500ms of hover, or 60ms while moving between tooltips (GTK's
 * browse mode), and at once on keyboard focus. It stays while the pointer
 * is over it, and Escape hides it (WCAG 1.4.13). Screen readers get the text
 * as the element's description (unless it equals the element's
 * `aria-label`). Not shown for touch. Disabled native controls get no
 * pointer events in browsers: put the tooltip on a wrapper for those.
 */
@Directive({
  selector: '[adwTooltip]',
  exportAs: 'adwTooltip',
  host: {
    class: 'adw-tooltip-trigger',
    '(pointerenter)': 'onPointerEnter($event)',
    '(pointerleave)': 'scheduleHide(LEAVE_GRACE)',
    '(focusin)': 'onFocus()',
    '(focusout)': 'hide()',
    '(keydown.escape)': 'onEscape($event)',
    '(pointerdown)': 'hide()',
  },
})
export class AdwTooltip {
  private readonly overlay = inject(Overlay);
  private readonly describer = inject(AriaDescriber);
  private readonly dir = inject(Directionality, { optional: true });
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly destroyRef = inject(DestroyRef);

  /** The tooltip text; empty for none. */
  readonly message = input('', { alias: 'adwTooltip' });
  readonly position = input<TooltipPosition>('below', { alias: 'adwTooltipPosition' });
  readonly disabled = input(false, { alias: 'adwTooltipDisabled', transform: booleanAttribute });
  /** Hover delay in ms (gtktooltip.c HOVER_TIMEOUT). */
  readonly showDelay = input(HOVER_TIMEOUT, { alias: 'adwTooltipShowDelay', transform: numberAttribute });

  protected readonly LEAVE_GRACE = LEAVE_GRACE;
  private overlayRef: OverlayRef | null = null;
  private panel: AdwTooltipPanel | null = null;
  private showTimer: ReturnType<typeof setTimeout> | undefined;
  private hideTimer: ReturnType<typeof setTimeout> | undefined;
  private described: string | null = null;
  private resize: ResizeObserver | null | undefined;

  /** Whether the tooltip is on screen. */
  readonly visible = signal(false);

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.clearTimers();
      this.hide();
      this.overlayRef?.dispose();
      if (this.described) this.describer.removeDescription(this.el, this.described, 'tooltip');
    });
    // Keep the description and an open tooltip's text in step with the message.
    afterRenderEffect(() => {
      const message = this.message().trim();
      const disabled = this.disabled();
      if (this.described) this.describer.removeDescription(this.el, this.described, 'tooltip');
      this.described = null;
      if (message && !disabled && message !== this.el.getAttribute('aria-label')?.trim()) {
        this.describer.describe(this.el, message, 'tooltip');
        this.described = message;
      }
      this.panel?.text.set(message);
      if (!message || disabled) this.hide();
    });
  }

  /** Shows the tooltip after `delay` ms. */
  show(delay = 0): void {
    if (this.disabled() || !this.message().trim()) return;
    clearTimeout(this.hideTimer);
    if (this.visible()) return;
    clearTimeout(this.showTimer);
    this.showTimer = setTimeout(() => this.open(), delay);
  }

  /** Hides the tooltip now. */
  hide(): void {
    this.clearTimers();
    if (!this.visible()) return;
    this.resize?.disconnect();
    this.resize = undefined;
    this.overlayRef?.detach();
    this.panel = null;
    this.visible.set(false);
    visibleCount--;
    lastHiddenAt = performance.now();
  }

  protected onPointerEnter(event: PointerEvent): void {
    if (event.pointerType === 'touch') return;
    this.show(startDelay(this.showDelay()));
  }

  protected onFocus(): void {
    // Keyboard focus only: a click also focuses.
    if (this.el.matches(':focus-visible') || this.el.querySelector(':focus-visible')) this.show(0);
  }

  protected onEscape(event: Event): void {
    if (!this.visible()) return;
    event.stopPropagation(); // Escape closes the tooltip, not the dialog around it
    this.hide();
  }

  protected scheduleHide(delay: number): void {
    clearTimeout(this.showTimer);
    clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => {
      if (!this.panel?.hovered()) this.hide();
    }, delay);
  }

  private open(): void {
    if (this.visible()) return;
    this.overlayRef ??= this.overlay.create({
      positionStrategy: this.overlay
        .position()
        .flexibleConnectedTo(this.el)
        .withPositions(POSITIONS[this.position()])
        .withFlexibleDimensions(false)
        .withViewportMargin(8)
        .withPush(true),
      scrollStrategy: this.overlay.scrollStrategies.reposition({ scrollThrottle: 20 }),
      direction: this.dir ?? undefined,
      panelClass: 'adw-tooltip-pane',
    });
    const ref = this.overlayRef.attach(new ComponentPortal(AdwTooltipPanel));
    this.panel = ref.instance;
    this.panel.text.set(this.message().trim());
    this.panel.left = () => this.scheduleHide(LEAVE_GRACE);
    ref.changeDetectorRef.detectChanges();
    this.overlayRef.updatePosition();
    // Centred placement depends on the box's size, which can change after it
    // opens (a web font finishing loading, a new message, user text spacing).
    if (typeof ResizeObserver !== 'undefined') {
      const overlayRef = this.overlayRef;
      this.resize = __observeResize(ref.location.nativeElement as HTMLElement, () => overlayRef.updatePosition(), this.destroyRef);
    }
    this.visible.set(true);
    visibleCount++;
  }

  private clearTimers(): void {
    clearTimeout(this.showTimer);
    clearTimeout(this.hideTimer);
  }
}
