// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-navigation-split-view.c and adw-overlay-split-view.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { Directionality } from '@angular/cdk/bidi';
import { DOCUMENT } from '@angular/common';
import {
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { __observeResize as observeResize, __rootFontSize, __uniqueId as uniqueId } from 'commonpoint-health-coreui';
import { __panedKeyTarget as panedKeyTarget } from 'commonpoint-health-coreui/paned';
import { hasModifierKey } from '@angular/cdk/keycodes';

const RESIZE_LABEL = $localize`:@@cpui.split-view.resize-sidebar:Resize Sidebar`;

/** Which side the sidebar is on: `start` (left in LTR) or `end` (CpuiNavigationSplitView:sidebar-position). */
export type SidebarPosition = 'start' | 'end';

/** What a split view shares with its panes. Internal. */
export interface CpuiSplitViewHost {
  readonly isCollapsed: Signal<boolean>;
  readonly sidebarPosition: Signal<SidebarPosition>;
  /** Whether the sidebar is shown (always true for the navigation split view when not collapsed). */
  readonly sidebarShown: Signal<boolean>;
  /** An overlay split view: the collapsed sidebar slides over the content. */
  readonly overlay: boolean;
  /** The view's element (the resize handle measures it). */
  readonly el: HTMLElement;
  /** The sidebar's element, once projected. */
  readonly sidebarEl: Signal<HTMLElement | undefined>;
  readonly minSidebarWidth: Signal<number>;
  readonly maxSidebarWidth: Signal<number>;
  /** The width the user gave the sidebar, sp; null: from the fraction. */
  readonly sidebarWidth: WritableSignal<number | null>;
  /** The resize handle is being dragged (the views drop their width transition). */
  readonly resizing: WritableSignal<boolean>;
}

/**
 * The inputs both split views take for collapsing and sizing the sidebar
 * (CpuiNavigationSplitView and CpuiOverlaySplitView have the same properties),
 * plus the resizable sidebar. Internal.
 */
@Directive()
export abstract class __CpuiSplitViewSidebar {
  /** Collapse while this libadwaita breakpoint condition matches, e.g. `max-width: 400sp`. */
  readonly collapseAt = input<string | null>(null);
  /** The sidebar's side (:sidebar-position). */
  readonly sidebarPosition = input<SidebarPosition>('start');
  /** Minimum sidebar width in sp (:min-sidebar-width). */
  readonly minSidebarWidth = input(180, { transform: numberAttribute });
  /** Maximum sidebar width in sp (:max-sidebar-width). */
  readonly maxSidebarWidth = input(280, { transform: numberAttribute });
  /** Preferred sidebar width as a fraction of the view (:sidebar-width-fraction). */
  readonly sidebarWidthFraction = input(0.25, { transform: numberAttribute });
  /**
   * Side by side, the user can resize the sidebar by dragging its edge or with
   * the keyboard (not in libadwaita; decision 0049). Off by default.
   */
  readonly resizable = input(false, { transform: booleanAttribute });
  /**
   * The sidebar width the user set, sp, kept between `minSidebarWidth` and
   * `maxSidebarWidth`; null (default) follows `sidebarWidthFraction`. Only
   * used while `resizable`; bind it to save the width.
   */
  readonly sidebarWidth = model<number | null>(null);
}

/** The split view around a pane. Internal. */
export const CPUI_SPLIT_VIEW = new InjectionToken<CpuiSplitViewHost>('CPUI_SPLIT_VIEW');

/** What a widget in a split view pane can read about the pane and its split view. Internal. */
export interface CpuiSplitViewPane {
  readonly pane: 'sidebar' | 'content';
  readonly collapsed: Signal<boolean>;
  readonly sidebarPosition: Signal<SidebarPosition>;
  readonly sidebarShown: Signal<boolean>;
}

/** The split view pane a widget is in. Internal. */
export const CPUI_SPLIT_VIEW_PANE = new InjectionToken<CpuiSplitViewPane>('CPUI_SPLIT_VIEW_PANE');

function pane(kind: 'sidebar' | 'content'): CpuiSplitViewPane {
  const host = inject(CPUI_SPLIT_VIEW, { optional: true });
  return {
    pane: kind,
    collapsed: host?.isCollapsed ?? signal(false).asReadonly(),
    sidebarPosition: host?.sidebarPosition ?? signal<SidebarPosition>('start').asReadonly(),
    sidebarShown: host?.sidebarShown ?? signal(true).asReadonly(),
  };
}

/**
 * Marks the sidebar of a split view (CpuiNavigationSplitView:sidebar,
 * CpuiOverlaySplitView:sidebar) and gives it libadwaita's pane classes.
 */
@Directive({
  selector: '[cpuiSplitSidebar]',
  providers: [{ provide: CPUI_SPLIT_VIEW_PANE, useFactory: () => pane('sidebar') }],
  host: {
    class: 'cpui-split-sidebar',
    '[class.sidebar-pane]': '!collapsed()',
    '[class.overlay-pane]': 'overlay && collapsed()',
    '[class.end]': 'end()',
    '[attr.inert]': 'overlay && !shown() ? "" : null',
  },
})
export class CpuiSplitSidebar {
  private readonly host = inject(CPUI_SPLIT_VIEW, { optional: true });
  /** @internal */
  readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly overlay = this.host?.overlay ?? false;
  protected readonly collapsed = computed(() => this.host?.isCollapsed() ?? false);
  protected readonly shown = computed(() => this.host?.sidebarShown() ?? true);
  // .end only while side by side in the navigation split view; the overlay one keeps it.
  protected readonly end = computed(
    () => this.host?.sidebarPosition() === 'end' && (this.overlay || !this.collapsed()),
  );
}

/** Marks the content of a split view (CpuiNavigationSplitView:content, CpuiOverlaySplitView:content). */
@Directive({
  selector: '[cpuiSplitContent]',
  providers: [{ provide: CPUI_SPLIT_VIEW_PANE, useFactory: () => pane('content') }],
  host: {
    class: 'cpui-split-content',
    '[class.content-pane]': '!collapsed()',
    // The sidebar overlays it: dimmed and out of reach, as behind a modal.
    '[attr.inert]': 'overlay && collapsed() && shown() ? "" : null',
  },
})
export class CpuiSplitContent {
  private readonly host = inject(CPUI_SPLIT_VIEW, { optional: true });
  /** @internal */
  readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly overlay = this.host?.overlay ?? false;
  protected readonly collapsed = computed(() => this.host?.isCollapsed() ?? false);
  protected readonly shown = computed(() => this.host?.sidebarShown() ?? true);
}

/**
 * The sidebar width as CSS: min / max in sp (as rem, so they follow the text
 * size), and between them the width the user gave it (sp) or else the
 * fraction of the view. Internal.
 */
export function sidebarWidth(min: number, max: number, fraction: number, width: number | null = null): string {
  const preferred = width === null ? `${fraction * 100}%` : `${width / 16}rem`;
  return `clamp(${min / 16}rem, ${preferred}, ${Math.max(min, max) / 16}rem)`;
}

/**
 * The split views' sidebar resize handle (`resizable`; decision 0049): a
 * separator over the sidebar's inner edge, built like CpuiPaned's divider
 * (decision 0015). Its value is the sidebar's share of the view in percent,
 * its pointer area 24px across; keys follow gtk_paned_move_handle (arrows
 * 1px, Ctrl+arrows and Page Up / Down 75px, mirrored in RTL), Home / End give
 * the sidebar its minimum / maximum width, Escape puts back the width it had
 * when the handle got focus. The width stays within min / max sidebar width.
 * Internal: the views render it.
 */
@Directive({
  selector: '[cpuiSplitHandle]',
  host: {
    class: 'sidebar-handle',
    role: 'separator',
    tabindex: '0',
    'aria-orientation': 'vertical',
    '[attr.aria-label]': 'label',
    '[attr.aria-controls]': 'controls()',
    '[attr.aria-valuenow]': 'valueNow()',
    '[attr.aria-valuemin]': 'valueMin()',
    '[attr.aria-valuemax]': 'valueMax()',
    '[attr.aria-valuetext]': 'valueText()',
    '[class.pointer-focus]': 'pointerFocus()',
    '(blur)': 'pointerFocus.set(false)',
    '(pointerdown)': 'onPointerDown($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'endDrag($event)',
    '(pointercancel)': 'endDrag($event)',
    '(lostpointercapture)': 'view.resizing.set(false)',
    '(keydown)': 'onKeydown($event)',
    '(focus)': 'onFocus()',
  },
})
export class CpuiSplitHandle {
  protected readonly view = inject(CPUI_SPLIT_VIEW);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly dir = inject(Directionality);
  protected readonly label = RESIZE_LABEL;

  /** The view's and the sidebar's widths, px, and px per sp (the root font size / 16). */
  private readonly total = signal(0);
  private readonly width = signal(0);
  private readonly spPx = signal(1);
  protected readonly controls = signal<string | null>(null);
  /**
   * Focused by a pointer press: no focus ring until a key is pressed. Browsers
   * sometimes count the focus() on the first press after load as keyboard focus.
   */
  protected readonly pointerFocus = signal(false);
  /** The sidebar's id when it has none of its own (aria-controls). */
  private readonly sidebarId = uniqueId('cpui-split-sidebar');

  private readonly minPx = computed(() => Math.min(this.view.minSidebarWidth() * this.spPx(), this.total()));
  private readonly maxPx = computed(() =>
    Math.max(this.minPx(), Math.min(this.view.maxSidebarWidth() * this.spPx(), this.total())),
  );
  private readonly share = (px: number): number => (this.total() > 0 ? Math.round((px / this.total()) * 100) : 0);
  protected readonly valueNow = computed(() => this.share(this.width()));
  protected readonly valueMin = computed(() => this.share(this.minPx()));
  protected readonly valueMax = computed(() => this.share(this.maxPx()));
  protected readonly valueText = computed(() => `${this.valueNow()}% (${Math.round(this.width())}px)`);

  /** The width when the handle got focus (gtk_paned_cancel_position restores it). */
  private originalWidth: number | null = null;
  private dragOffset = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const sidebar = this.view.sidebarEl();
      if (sidebar && !sidebar.id) sidebar.id = this.sidebarId;
      this.controls.set(sidebar?.id || null);
      const measure = () => {
        this.spPx.set(__rootFontSize(this.document) / 16);
        this.total.set(this.view.el.clientWidth);
        this.width.set(sidebar?.getBoundingClientRect().width ?? 0);
      };
      observeResize(sidebar ? [this.view.el, sidebar] : [this.view.el], measure, destroyRef);
      measure();
    });
  }

  private get rtl(): boolean {
    return this.dir.value === 'rtl';
  }

  private get atStart(): boolean {
    return this.view.sidebarPosition() === 'start';
  }

  /** Sets the sidebar to `px` wide, within its limits; stored in sp. */
  private setWidth(px: number): void {
    const clamped = Math.min(Math.max(px, this.minPx()), this.maxPx());
    this.view.sidebarWidth.set(Math.round((clamped / this.spPx()) * 100) / 100);
    // Shown at once; the observer confirms it after layout.
    this.width.set(clamped);
  }

  // pointer

  /** The divider's distance from the view's inline start edge, px. */
  private dividerPos(): number {
    return this.atStart ? this.width() : this.total() - this.width();
  }

  private pointerPos(event: PointerEvent): number {
    const rect = this.view.el.getBoundingClientRect();
    return this.rtl ? rect.right - event.clientX : event.clientX - rect.left;
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    event.preventDefault();
    this.el.setPointerCapture?.(event.pointerId);
    this.pointerFocus.set(true);
    this.el.focus({ preventScroll: true });
    this.dragOffset = this.pointerPos(event) - this.dividerPos();
    this.view.resizing.set(true);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (!this.view.resizing()) return;
    const pos = this.pointerPos(event) - this.dragOffset;
    this.setWidth(this.atStart ? pos : this.total() - pos);
  }

  protected endDrag(event: PointerEvent): void {
    if (!this.view.resizing()) return;
    this.el.releasePointerCapture?.(event.pointerId);
    this.view.resizing.set(false);
    this.originalWidth = this.view.sidebarWidth();
  }

  // keyboard

  protected onFocus(): void {
    this.originalWidth = this.view.sidebarWidth();
  }

  protected onKeydown(event: KeyboardEvent): void {
    this.pointerFocus.set(false);
    if (hasModifierKey(event, 'altKey', 'metaKey')) return;
    switch (event.key) {
      // APG Window Splitter: Home / End give the sidebar (the primary pane) its limits.
      case 'Home':
        event.preventDefault();
        this.setWidth(this.minPx());
        return;
      case 'End':
        event.preventDefault();
        this.setWidth(this.maxPx());
        return;
      case 'Escape':
        if (this.originalWidth !== this.view.sidebarWidth()) {
          event.preventDefault();
          this.view.sidebarWidth.set(this.originalWidth);
        }
        return;
      case 'Enter':
        this.originalWidth = this.view.sidebarWidth();
        return;
    }
    // Arrows move the divider on screen (mirrored in RTL), whichever side the sidebar is on.
    const total = this.total();
    const next = panedKeyTarget(event, this.dividerPos(), 0, total, this.rtl);
    if (next === null) return;
    event.preventDefault();
    this.setWidth(this.atStart ? next : total - next);
  }
}
