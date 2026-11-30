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
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { CPUI_HEADER_BAR_CONTEXT, type CpuiHeaderBarContext } from 'commonpoint-health-coreui/header-bar';
import { __uniqueId as uniqueId, __observeResize, __twoWay } from 'commonpoint-health-coreui';
import { attachSheetSwipe } from './sheet-swipe';

const SHEET_LABEL = $localize`:@@cpui.bottom-sheet.label:Bottom Sheet`;

/**
 * The sheet of an `cpui-bottom-sheet` (CpuiBottomSheet:sheet). Header bars in it
 * hide their default title while the drag handle shows, as in libadwaita.
 */
@Directive({
  selector: '[cpuiBottomSheetSheet]',
  host: { class: 'cpui-bottom-sheet-sheet' },
  providers: [
    {
      provide: CPUI_HEADER_BAR_CONTEXT,
      useFactory: (): CpuiHeaderBarContext => {
        const sheet = inject(CpuiBottomSheet);
        return { hideDefaultTitle: computed(() => sheet.showDragHandle()) };
      },
    },
  ],
})
export class CpuiBottomSheetSheet {}

/** The bottom bar of an `cpui-bottom-sheet`, shown while the sheet is closed (CpuiBottomSheet:bottom-bar). */
@Directive({ selector: '[cpuiBottomSheetBar]', host: { class: 'cpui-bottom-sheet-bar' } })
export class CpuiBottomSheetBar {}

/**
 * Content with a sheet that slides up from the bottom edge over it
 * (CpuiBottomSheet), and optionally a bottom bar that stands in for the closed
 * sheet and opens it when clicked (a persistent "now playing" bar, a
 * selection summary).
 *
 * ```html
 * <cpui-bottom-sheet [(open)]="showOrders" style="block-size: 100%">
 *   <main>…content…</main>
 *   <cpui-toolbar-view cpuiBottomSheetSheet>
 *     <cpui-header-bar cpuiTopBar />
 *     …the sheet…
 *   </cpui-toolbar-view>
 *   <div cpuiBottomSheetBar>3 orders to sign</div>
 * </cpui-bottom-sheet>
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
  selector: 'cpui-bottom-sheet',
  exportAs: 'cpuiBottomSheet',
  template: `
    <div class="content" [attr.inert]="blocking() ? '' : null"><ng-content /></div>
    <div class="dimming" aria-hidden="true" [class.visible]="blocking()" (click)="onDimmingClick()"></div>
    <div class="sheet background" #sheet tabindex="-1" [id]="sheetId"
         [class.open]="openState()" [class.full-width]="fullWidth()" [class.has-drag-handle]="showDragHandle()"
         [class.bottom-bar]="showingBar()" [class.hidden]="!openState() && !showingBar()"
         [class.flush-start]="flushStart()" [class.flush-end]="flushEnd()" [class.dragging]="dragOffset() !== null"
         [style.--cpui-bottom-sheet-align]="fullWidth() ? 0 : align()"
         [style.--cpui-bottom-sheet-bar-height.px]="showingBar() ? bottomBarHeight() : 0"
         [style.--cpui-bottom-sheet-drag.px]="dragOffset()"
         [attr.role]="openState() ? 'dialog' : null" [attr.aria-modal]="openState() && modal() ? 'true' : null"
         [attr.aria-label]="openState() ? ariaLabel() || sheetLabel : null"
         (keydown.escape)="onEscape($event)">
      <div class="sheet-page" #page [attr.inert]="openState() ? null : ''" [attr.aria-hidden]="openState() ? null : 'true'">
        <ng-content select="[cpuiBottomSheetSheet]" />
        @if (showDragHandle()) {
          <div class="drag-handle-area" aria-hidden="true">
            <div class="drag-handle"></div>
          </div>
        }
      </div>
      @if (bar()) {
        <div class="bottom-bar-page" #barPage [attr.inert]="showingBar() && !openState() ? null : ''"
             [attr.aria-hidden]="showingBar() && !openState() ? null : 'true'">
          @if (canOpen()) {
            <button type="button" class="bottom-bar-button" [attr.aria-labelledby]="barId" aria-expanded="false"
                    [attr.aria-controls]="sheetId" (click)="openState.set(true)"></button>
          }
          <div class="bottom-bar-content" [id]="barId"><ng-content select="[cpuiBottomSheetBar]" /></div>
        </div>
      }
    </div>
  `,
  styleUrl: './bottom-sheet.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-bottom-sheet',
  },
})
export class CpuiBottomSheet {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly checker = inject(InteractivityChecker);
  protected readonly sheetId = uniqueId('cpui-bottom-sheet');
  protected readonly barId = uniqueId('cpui-bottom-sheet-bar');
  protected readonly sheetLabel = SHEET_LABEL;

  /** Whether the sheet is open (CpuiBottomSheet:open). */
  readonly open = input(false, { transform: booleanAttribute });
  readonly openChange = output<boolean>();
  /** Current `open`: follows the input; `set()` changes it from code and emits `openChange`. */
  readonly openState = __twoWay(this.open, this.openChange);
  /** Where the sheet sits along the bottom when not full width: 0 start … 1 end (CpuiBottomSheet:align). */
  readonly align = input(0.5, { transform: numberAttribute });
  /** The sheet takes the whole width (CpuiBottomSheet:full-width). */
  readonly fullWidth = input(true, { transform: booleanAttribute });
  /** A drag handle at the top of the sheet; dragging it closes the sheet (CpuiBottomSheet:show-drag-handle). */
  readonly showDragHandle = input(true, { transform: booleanAttribute });
  /** Dim the content and make it inert while open (CpuiBottomSheet:modal). */
  readonly modal = input(true, { transform: booleanAttribute });
  /** The user can open the sheet from the bottom bar (CpuiBottomSheet:can-open). */
  readonly canOpen = input(true, { transform: booleanAttribute });
  /** The user can close the sheet (Escape, the dimming, dragging) (CpuiBottomSheet:can-close). */
  readonly canClose = input(true, { transform: booleanAttribute });
  /** Show the bottom bar while the sheet is closed (CpuiBottomSheet:reveal-bottom-bar). */
  readonly revealBottomBars = input(true, { transform: booleanAttribute });
  /** The open sheet's accessible name (a dialog); default "Bottom Sheet". */
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

  /** The user tried to close the sheet while `canClose` is false (CpuiBottomSheet::close-attempt). */
  readonly closeAttempt = output<void>();

  /** The sheet's natural height in px (CpuiBottomSheet:sheet-height, for moving content out of its way). */
  readonly sheetHeight = signal(0);
  /** The bottom bar's height in px, 0 when hidden (CpuiBottomSheet:bottom-bar-height). */
  readonly bottomBarHeight = signal(0);

  protected readonly bar = contentChild(CpuiBottomSheetBar);
  protected readonly showingBar = computed(() => !!this.bar() && this.revealBottomBars());
  protected readonly blocking = computed(() => this.openState() && this.modal());
  protected readonly dragOffset = signal<number | null>(null);

  protected readonly flushStart = computed(() => this.fullWidth() || this.align() <= 0);
  protected readonly flushEnd = computed(() => this.fullWidth() || this.align() >= 1);

  private readonly sheet = viewChild.required<ElementRef<HTMLElement>>('sheet');
  private readonly page = viewChild.required<ElementRef<HTMLElement>>('page');
  private readonly barPage = viewChild<ElementRef<HTMLElement>>('barPage');

  private returnFocus: HTMLElement | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);
    let observer: ResizeObserver | null = null;
    destroyRef.onDestroy(() => observer?.disconnect());
    afterNextRender(() => {
      destroyRef.onDestroy(this.enableSwipe());
      if (typeof ResizeObserver === 'undefined') return;
      const targets = [this.page().nativeElement];
      const barPage = this.barPage()?.nativeElement;
      if (barPage) targets.push(barPage);
      observer = __observeResize(targets, () => this.measure(), destroyRef);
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
    let wasOpen = this.openState();
    let pendingRestore: HTMLElement | null = null;
    effect(() => {
      const open = this.openState();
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
      const open = this.openState();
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
    if (this.canClose()) this.openState.set(false);
    else this.closeAttempt.emit();
  }

  protected onDimmingClick(): void {
    if (this.blocking()) this.userClose();
  }

  protected onEscape(event: Event): void {
    if (!this.openState()) return;
    event.preventDefault();
    event.stopPropagation();
    this.userClose();
  }

  // swipe to close
  // adw-bottom-sheet.c: the swipe tracker covers the whole sheet for touch (get_swipe_area); a mouse
  // drags only the handle (allow-mouse-drag with the handle as the area). None while it cannot close
  // (prepare_cb).

  private enableSwipe(): () => void {
    return attachSheetSwipe(
      this.page().nativeElement,
      {
        height: () => this.sheetHeight() || this.page().nativeElement.offsetHeight,
        canStart: (target, start) =>
          this.openState() && this.canClose() && (start.pointer === 'touch' || !!target?.closest('.drag-handle-area')),
        drag: (offset) => this.dragOffset.set(offset),
        end: (closes) => {
          this.dragOffset.set(null);
          if (closes) this.userClose();
        },
      },
      { mouse: true },
    );
  }
}
