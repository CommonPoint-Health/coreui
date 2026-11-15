// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-bottom-sheet.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { InteractivityChecker } from '@angular/cdk/a11y';
import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ADW_HEADER_BAR_CONTEXT, type AdwHeaderBarContext } from 'adwaita-clinical/header-bar';
import { ɵuniqueId as uniqueId } from 'adwaita-clinical/list';
import { SheetSwipe, canSwipeSheetFrom } from './sheet-swipe';

const SHEET_LABEL = $localize`:@@adw.bottom-sheet.label:Bottom Sheet`;

/**
 * The sheet of an `adw-bottom-sheet` (AdwBottomSheet:sheet). Header bars in it
 * hide their default title while the drag handle shows, as in libadwaita.
 */
@Directive({
  selector: '[adwBottomSheetSheet]',
  host: { class: 'adw-bottom-sheet-sheet' },
  providers: [
    {
      provide: ADW_HEADER_BAR_CONTEXT,
      useFactory: (): AdwHeaderBarContext => {
        const sheet = inject(AdwBottomSheet);
        return { hideDefaultTitle: computed(() => sheet.showDragHandle()) };
      },
    },
  ],
})
export class AdwBottomSheetSheet {}

/** The bottom bar of an `adw-bottom-sheet`, shown while the sheet is closed (AdwBottomSheet:bottom-bar). */
@Directive({ selector: '[adwBottomSheetBar]', host: { class: 'adw-bottom-sheet-bar' } })
export class AdwBottomSheetBar {}

/**
 * Content with a sheet that slides up from the bottom edge over it
 * (AdwBottomSheet), and optionally a bottom bar that stands in for the closed
 * sheet and opens it when clicked (a persistent "now playing" bar, a
 * selection summary).
 *
 * ```html
 * <adw-bottom-sheet [(open)]="showOrders" style="block-size: 100%">
 *   <main>…content…</main>
 *   <adw-toolbar-view adwBottomSheetSheet>
 *     <adw-header-bar adwTopBar />
 *     …the sheet…
 *   </adw-toolbar-view>
 *   <div adwBottomSheetBar>3 orders to sign</div>
 * </adw-bottom-sheet>
 * ```
 *
 * The sheet is full width unless `fullWidth` is false (then as wide as its
 * content, placed along the bottom by `align`, 0 start … 1 end). It is modal
 * by default: the content is dimmed and inert, and clicking the dimming or
 * pressing Escape closes it. A drag handle sits at the top (`showDragHandle`);
 * dragging it down closes the sheet, and on touch screens so does a swipe down
 * anywhere on it (content scrolled away from its top scrolls instead).
 * `canOpen` / `canClose` false stop the user from opening or closing it
 * (`closeAttempt` fires instead; no swipe then). Give the
 * bottom sheet a size: the sheet is at most its height minus a top margin.
 */
@Component({
  selector: 'adw-bottom-sheet',
  exportAs: 'adwBottomSheet',
  template: `
    <div class="content" [attr.inert]="blocking() ? '' : null"><ng-content /></div>
    <div class="dimming" [class.visible]="blocking()" (click)="onDimmingClick()"></div>
    <div class="sheet background" #sheet tabindex="-1" [id]="sheetId"
         [class.open]="open()" [class.full-width]="fullWidth()" [class.has-drag-handle]="showDragHandle()"
         [class.bottom-bar]="showingBar()" [class.hidden]="!open() && !showingBar()"
         [class.flush-start]="flushStart()" [class.flush-end]="flushEnd()" [class.dragging]="dragOffset() !== null"
         [style.--ac-bottom-sheet-align]="fullWidth() ? 0 : align()"
         [style.--ac-bottom-sheet-bar-height.px]="showingBar() ? bottomBarHeight() : 0"
         [style.--ac-bottom-sheet-drag.px]="dragOffset()"
         [attr.role]="open() ? 'dialog' : null" [attr.aria-modal]="open() && modal() ? 'true' : null"
         [attr.aria-label]="open() ? label() || sheetLabel : null"
         (keydown.escape)="onEscape($event)">
      <div class="sheet-page" #page [attr.inert]="open() ? null : ''" [attr.aria-hidden]="open() ? null : 'true'"
           (touchstart)="onTouchStart($event)" (touchmove)="onTouchMove($event)"
           (touchend)="onTouchEnd($event)" (touchcancel)="onTouchEnd($event)">
        <ng-content select="[adwBottomSheetSheet]" />
        @if (showDragHandle()) {
          <div class="drag-handle-area" aria-hidden="true"
               (pointerdown)="onDragStart($event)" (pointermove)="onDragMove($event)"
               (pointerup)="onDragEnd($event)" (pointercancel)="onDragEnd($event)">
            <div class="drag-handle"></div>
          </div>
        }
      </div>
      @if (bar()) {
        <div class="bottom-bar-page" #barPage [attr.inert]="showingBar() && !open() ? null : ''"
             [attr.aria-hidden]="showingBar() && !open() ? null : 'true'">
          @if (canOpen()) {
            <button type="button" class="bottom-bar-button" [attr.aria-labelledby]="barId" aria-expanded="false"
                    [attr.aria-controls]="sheetId" (click)="open.set(true)"></button>
          }
          <div class="bottom-bar-content" [id]="barId"><ng-content select="[adwBottomSheetBar]" /></div>
        </div>
      }
    </div>
  `,
  styleUrl: './bottom-sheet.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-bottom-sheet',
  },
})
export class AdwBottomSheet {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly checker = inject(InteractivityChecker);
  protected readonly sheetId = uniqueId('adw-bottom-sheet');
  protected readonly barId = uniqueId('adw-bottom-sheet-bar');
  protected readonly sheetLabel = SHEET_LABEL;

  /** Whether the sheet is open (AdwBottomSheet:open). */
  readonly open = model(false);
  /** Where the sheet sits along the bottom when not full width: 0 start … 1 end (AdwBottomSheet:align). */
  readonly align = input(0.5, { transform: numberAttribute });
  /** The sheet takes the whole width (AdwBottomSheet:full-width). */
  readonly fullWidth = input(true, { transform: booleanAttribute });
  /** A drag handle at the top of the sheet; dragging it closes the sheet (AdwBottomSheet:show-drag-handle). */
  readonly showDragHandle = input(true, { transform: booleanAttribute });
  /** Dim the content and make it inert while open (AdwBottomSheet:modal). */
  readonly modal = input(true, { transform: booleanAttribute });
  /** The user can open the sheet from the bottom bar (AdwBottomSheet:can-open). */
  readonly canOpen = input(true, { transform: booleanAttribute });
  /** The user can close the sheet (Escape, the dimming, dragging) (AdwBottomSheet:can-close). */
  readonly canClose = input(true, { transform: booleanAttribute });
  /** Show the bottom bar while the sheet is closed (AdwBottomSheet:reveal-bottom-bar). */
  readonly revealBottomBar = input(true, { transform: booleanAttribute });
  /** The open sheet's accessible name (a dialog); default "Bottom Sheet". */
  readonly label = input<string>('');

  /** The user tried to close the sheet while `canClose` is false (AdwBottomSheet::close-attempt). */
  readonly closeAttempt = output<void>();

  /** The sheet's natural height in px (AdwBottomSheet:sheet-height, for moving content out of its way). */
  readonly sheetHeight = signal(0);
  /** The bottom bar's height in px, 0 when hidden (AdwBottomSheet:bottom-bar-height). */
  readonly bottomBarHeight = signal(0);

  protected readonly bar = contentChild(AdwBottomSheetBar);
  protected readonly showingBar = computed(() => !!this.bar() && this.revealBottomBar());
  protected readonly blocking = computed(() => this.open() && this.modal());
  protected readonly dragOffset = signal<number | null>(null);

  protected readonly flushStart = computed(() => this.fullWidth() || this.align() <= 0);
  protected readonly flushEnd = computed(() => this.fullWidth() || this.align() >= 1);

  private readonly sheet = viewChild.required<ElementRef<HTMLElement>>('sheet');
  private readonly page = viewChild.required<ElementRef<HTMLElement>>('page');
  private readonly barPage = viewChild<ElementRef<HTMLElement>>('barPage');

  private returnFocus: HTMLElement | null = null;
  private drag: { pointerId: number; swipe: SheetSwipe } | null = null;
  private touch: { id: number; startX: number; startY: number; swipe: SheetSwipe | null } | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);
    let observer: ResizeObserver | null = null;
    destroyRef.onDestroy(() => observer?.disconnect());
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      observer = new ResizeObserver(() => this.measure());
      observer.observe(this.page().nativeElement);
      const barPage = this.barPage()?.nativeElement;
      if (barPage) observer.observe(barPage);
      this.measure();
    });
    // The bar appears with the content projection; observe it as well.
    afterRenderEffect(() => {
      const barPage = this.barPage()?.nativeElement;
      if (barPage && observer) {
        observer.observe(barPage);
        this.measure();
      }
    });

    // Focus: into the sheet when it opens, back where it was when it closes. The
    // element to go back to is chosen before the render, focused after it
    // (when the bottom bar is no longer inert).
    let wasOpen = this.open();
    let pendingRestore: HTMLElement | null = null;
    effect(() => {
      const open = this.open();
      untracked(() => {
        if (open === wasOpen) return;
        wasOpen = open;
        const active = this.document.activeElement as HTMLElement | null;
        if (open) {
          this.returnFocus = active && !this.page().nativeElement.contains(active) ? active : null;
        } else {
          if (active && this.sheet().nativeElement.contains(active)) {
            pendingRestore =
              this.returnFocus ?? this.barPage()?.nativeElement.querySelector<HTMLElement>('.bottom-bar-button') ?? null;
          }
          this.returnFocus = null;
        }
      });
    });
    let firstRender = true;
    afterRenderEffect(() => {
      const open = this.open();
      if (firstRender) {
        firstRender = false;
        return;
      }
      untracked(() => {
        if (open) {
          this.focusSheet();
        } else if (pendingRestore) {
          const restore = pendingRestore;
          pendingRestore = null;
          restore.focus();
        }
      });
    });
  }

  private measure(): void {
    this.sheetHeight.set(Math.round(this.page().nativeElement.getBoundingClientRect().height));
    const barPage = this.barPage()?.nativeElement;
    this.bottomBarHeight.set(barPage ? Math.round(barPage.getBoundingClientRect().height) : 0);
  }

  /** adw_widget_grab_focus_child_or_self: the first tabbable element in the sheet, else the sheet. */
  private focusSheet(): void {
    const page = this.page().nativeElement;
    const active = this.document.activeElement;
    if (active && page.contains(active)) return;
    // Not inert any more (Angular removes it in this render; make sure before focusing).
    page.removeAttribute('inert');
    const first = [...page.querySelectorAll<HTMLElement>('*')].find((el) => this.checker.isTabbable(el));
    (first ?? this.sheet().nativeElement).focus({ preventScroll: true });
  }

  /** Close as the user asked, or report the attempt (maybe_close_cb). */
  private userClose(): void {
    if (this.canClose()) this.open.set(false);
    else this.closeAttempt.emit();
  }

  protected onDimmingClick(): void {
    if (this.blocking()) this.userClose();
  }

  protected onEscape(event: Event): void {
    if (!this.open()) return;
    event.preventDefault();
    event.stopPropagation();
    this.userClose();
  }

  // ------------------------------------------------------------ dragging the handle (swipe to close)

  protected onDragStart(event: PointerEvent): void {
    if (event.button !== 0 || !this.open()) return;
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    this.drag = { pointerId: event.pointerId, swipe: new SheetSwipe(event.clientY, event.timeStamp) };
    this.dragOffset.set(0);
  }

  protected onDragMove(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    this.dragOffset.set(drag.swipe.move(event.clientY, event.timeStamp));
  }

  protected onDragEnd(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    this.drag = null;
    this.dragOffset.set(null);
    if (drag.swipe.closes(this.sheetHeight())) this.userClose();
  }

  // ------------------------------------------------------------ touch swipes anywhere on the sheet
  // adw-bottom-sheet.c: the swipe tracker covers the whole sheet for touch (get_swipe_area); none
  // while it cannot close (prepare_cb). The handle keeps its own pointer drag (mouse too).

  protected onTouchStart(event: TouchEvent): void {
    const target = event.target instanceof Element ? event.target : null;
    if (!this.open() || !this.canClose() || event.touches.length !== 1 || target?.closest('.drag-handle-area')) {
      this.touch = null;
      return;
    }
    const t = event.touches[0]!;
    this.touch = { id: t.identifier, startX: t.clientX, startY: t.clientY, swipe: null };
  }

  protected onTouchMove(event: TouchEvent): void {
    const touch = this.touch;
    const t = touch && Array.from(event.changedTouches).find((c) => c.identifier === touch.id);
    if (!touch || !t) return;
    if (!touch.swipe) {
      // Decide on the first move (only it can stop scrolling): down, mostly vertical, nothing under
      // the finger scrolled away from its top. Otherwise the touch scrolls the content.
      const dx = t.clientX - touch.startX;
      const dy = t.clientY - touch.startY;
      if (dy <= 0 || Math.abs(dx) > dy || !canSwipeSheetFrom(event.target, this.page().nativeElement)) {
        this.touch = null;
        return;
      }
      touch.swipe = new SheetSwipe(touch.startY, event.timeStamp);
    }
    if (event.cancelable) event.preventDefault();
    this.dragOffset.set(touch.swipe.move(t.clientY, event.timeStamp));
  }

  protected onTouchEnd(event: TouchEvent): void {
    const touch = this.touch;
    if (!touch || !Array.from(event.changedTouches).some((c) => c.identifier === touch.id)) return;
    this.touch = null;
    if (!touch.swipe) return;
    this.dragOffset.set(null);
    if (event.type === 'touchend' && touch.swipe.closes(this.sheetHeight())) this.userClose();
  }
}
