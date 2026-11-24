// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-dialog.c, src/adw-floating-sheet.c and src/adw-bottom-sheet.c
// (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  DestroyRef,
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  ElementRef,
  Injector,
  type Signal,
  type TemplateRef,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { CdkDialogContainer, DialogConfig } from '@angular/cdk/dialog';
import { CdkPortalOutlet } from '@angular/cdk/portal';
import { toSignal } from '@angular/core/rxjs-interop';
import { __attachSheetSwipe as attachSheetSwipe } from 'adwaita-clinical/bottom-sheet';
import { AdwButton } from 'adwaita-clinical/button';
import type { AdwHeaderBarContext } from 'adwaita-clinical/header-bar';
import { AdwIcon } from 'adwaita-clinical/icon';
import { __SizeBreakpointHost as SizeBreakpointHost, __observeResize as observeResize } from 'adwaita-clinical';

/** How a dialog is shown (AdwDialogPresentationMode). */
export type DialogPresentation = 'auto' | 'floating' | 'bottom-sheet';

/** Options of an Adwaita dialog, carried in the CDK config. Internal. */
export interface AdwDialogOptions {
  presentation: DialogPresentation;
  contentWidth: number | null;
  contentHeight: number | null;
  /** Extra classes on the sheet (`.alert`, `.view`, `.osd`). */
  sheetClass: string[];
  /** Called when the dimming is clicked. */
  dimmingClick: () => void;
  /** The title header bars in the dialog show (AdwDialog:title). */
  title: string;
  /** Called by the header bars' close button (adw_dialog_close). */
  closeClick: () => void;
  /** Whether a bottom sheet may be swiped down to close (AdwDialog:can-close). */
  canSwipeClose: () => boolean;
  /** A swipe down closed the bottom sheet. */
  swipeClose: () => void;
  /** AdwDialog:follows-content-size. */
  followsContentSize: Signal<boolean>;
  /** The dialog's breakpoints (AdwDialog's child breakpoint bin), checked against the sheet's size. */
  breakpoints: SizeBreakpointHost;
}

export interface AdwDialogConfig extends DialogConfig {
  adw: AdwDialogOptions;
}

// adw-dialog.c PORTRAIT_CONDITION / LANDSCAPE_CONDITION.
const NARROW = '(max-width: 450px)';
const SHORT = '(max-height: 360px)';

/**
 * The dialog host (AdwDialog's floating sheet or bottom sheet). It covers the
 * viewport with the dimming and lays the sheet out. Internal.
 */
@Component({
  selector: 'adw-dialog-container',
  imports: [CdkPortalOutlet, AdwButton, AdwIcon],
  styleUrl: './dialog.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-dialog-host',
    '[class.floating]': '!bottomSheet()',
    '[class.bottom-sheet]': 'bottomSheet()',
    '[class.narrow]': 'narrow()',
    '[class.short]': 'short()',
    '[class.closing]': 'closing()',
    '[style.--ac-dialog-content-width]': 'width()',
    '[style.--ac-dialog-content-height]': 'height()',
    '[style.--ac-dialog-natural-height]': 'naturalHeight()',
    '[style.--ac-dialog-drag.px]': 'dragOffset()',
    '[style.--ac-dialog-drag-progress]': 'dragProgress()',
    '[class.dragging]': 'dragging()',
    '(click)': 'onClick($event)',
  },
  template: `
    <div class="adw-dialog-dimming" aria-hidden="true"></div>
    <div class="adw-dialog-sheet" #sheet [class]="sheetClasses()"
         [attr.data-ac-breakpoint]="options.breakpoints.currentBreakpoint()?.condition() ?? null">
      <ng-template cdkPortalOutlet />
    </div>
    <!-- The close button header bars in the dialog show at their end (adw-header-bar.c in an AdwDialog).
         GTK draws it as a window control; those styles are not ported, so it is a circular image button,
         flat in the bar (decision 0018). -->
    <ng-template #closeButton>
      <button adw-button circular class="close" [attr.aria-label]="closeLabel" [title]="closeLabel"
              (click)="options.closeClick()"><adw-icon name="window-close-symbolic" /></button>
    </ng-template>
  `,
})
export class AdwDialogContainer extends CdkDialogContainer<AdwDialogConfig> {
  private readonly breakpoints = inject(BreakpointObserver);
  protected readonly options = this._config.adw;
  protected readonly closeLabel = $localize`:@@adw.dialog.close:Close`;
  private readonly closeButton = viewChild.required<TemplateRef<unknown>>('closeButton');

  /** What header bars in the dialog get: its title and the close button. Internal. */
  readonly headerBarContext: AdwHeaderBarContext = {
    title: signal(this.options.title).asReadonly(),
    endTitleButtons: computed(() => this.closeButton()),
  };

  // CDK BreakpointObserver: SSR-safe (no match on the server).
  private readonly narrowState = toSignal(this.breakpoints.observe(NARROW));
  private readonly shortState = toSignal(this.breakpoints.observe(SHORT));
  /** adw-dialog.c `.narrow` / `.short`: for content that adapts. */
  readonly narrow = computed(() => !!this.narrowState()?.matches);
  readonly short = computed(() => !!this.shortState()?.matches);
  /** adw-dialog.c: bottom sheet when asked, or in auto mode when narrow or short. */
  readonly bottomSheet = computed(() => {
    const mode = this.options.presentation;
    return mode === 'bottom-sheet' || (mode === 'auto' && (this.narrow() || this.short()));
  });
  readonly closing = signal(false);

  // ------------------------------------------------------------ size (adw-dialog.c set_content_size)
  // content-width / -height, else the content's natural size, measured once when the dialog opens.
  // With follows-content-size the dialog always takes its content's size.
  /** The width / height measured when it opened (followsContentSize false), in px. */
  private readonly measured = signal<{ width: number | null; height: number | null } | null>(null);
  protected readonly width = computed(() => {
    if (this.options.followsContentSize()) return null;
    const w = this.options.contentWidth ?? this.measured()?.width ?? null;
    return w === null ? null : `${w}px`;
  });
  protected readonly height = computed(() => {
    const h = this.options.followsContentSize() ? null : this.options.contentHeight;
    return h === null ? null : `${h}px`;
  });
  /** The measured height is a minimum: content that grows still fits (GTK keeps the minimum size). */
  protected readonly naturalHeight = computed(() => {
    const h = this.options.followsContentSize() || this.options.contentHeight !== null ? null : this.measured()?.height;
    return h === null || h === undefined ? null : `${h}px`;
  });

  constructor() {
    super();
    const injector = inject(Injector);
    effect(() => {
      if (this.options.followsContentSize()) {
        this.measured.set(null);
        return;
      }
      untracked(() => afterNextRender(() => this.measure(), { injector }));
    });
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      destroyRef.onDestroy(this.enableSwipe());
      this.observeBreakpoints(injector, destroyRef);
    });
  }

  /**
   * adw-dialog.c wraps the child in an AdwBreakpointBin: the dialog's breakpoints follow the sheet's
   * size, not the window's. The sheet has no minimum size (min-inline-size 0), so as in libadwaita a
   * dialog with breakpoints should set contentWidth / contentHeight. Nothing applies once it closes.
   */
  private observeBreakpoints(injector: Injector, destroyRef: DestroyRef): void {
    const breakpoints = this.options.breakpoints;
    const sheet = this.sheetEl().nativeElement;
    if (typeof ResizeObserver !== 'undefined') {
      observeResize(sheet, (records) => {
        const rect = records.at(-1)?.contentRect;
        if (rect && !this.closing()) breakpoints.resizeElement(sheet, rect.width, rect.height, injector);
      }, destroyRef);
    }
    destroyRef.onDestroy(() => breakpoints.resize(null));
  }

  /** Records the floating sheet's current size as its natural size, once the fonts are in. */
  private measure(): void {
    const doc = this._elementRef.nativeElement.ownerDocument;
    const fonts = (doc as Document & { fonts?: FontFaceSet }).fonts;
    const read = () => {
      if (this.options.followsContentSize() || this.bottomSheet() || this.closing() || this.measured()) return;
      const cs = doc.defaultView?.getComputedStyle(this.sheetEl().nativeElement);
      const width = parseFloat(cs?.width ?? '');
      const height = parseFloat(cs?.height ?? '');
      if (!(width > 0) || !(height > 0)) return;
      this.measured.set({ width, height });
    };
    if (fonts?.ready) fonts.ready.then(read, read);
    else read();
  }
  protected readonly sheetClasses = computed(() =>
    ['adw-dialog-sheet', ...this.options.sheetClass, this.bottomSheet() ? 'bottom-sheet' : 'floating'].join(' '),
  );

  // ------------------------------------------------------------ swipe down to close (bottom sheet)
  // adw-dialog.c: the bottom sheet has no drag handle, so swipes are touch only (adw-bottom-sheet.c
  // allow-mouse-drag), anywhere on the sheet; none while the dialog cannot close (prepare_cb).

  private readonly sheetEl = viewChild.required<ElementRef<HTMLElement>>('sheet');
  /** The sheet's offset while swiped, in px; kept while it closes so the slide starts there. */
  protected readonly dragOffset = signal<number | null>(null);
  protected readonly dragging = signal(false);
  /** The sheet's height, measured when a swipe starts (in the tracker's prepare, not here). */
  private readonly dragHeight = signal(1);
  /** How far the sheet is swiped, 0–1: the dimming fades with it, as adw-bottom-sheet.c's progress. */
  protected readonly dragProgress = computed(() => {
    const offset = this.dragOffset();
    return offset === null ? null : Math.min(1, offset / this.dragHeight());
  });

  private enableSwipe(): () => void {
    return attachSheetSwipe(this.sheetEl().nativeElement, {
      height: () => {
        this.dragHeight.set(this.sheetEl().nativeElement.offsetHeight || 1);
        return this.dragHeight();
      },
      canStart: () => this.bottomSheet() && !this.closing() && this.options.canSwipeClose(),
      drag: (offset) => {
        this.dragging.set(offset !== null);
        if (offset !== null) this.dragOffset.set(offset);
      },
      end: (closes) => {
        this.dragging.set(false);
        if (closes) this.options.swipeClose(); // the slide out starts from the offset
        else this.dragOffset.set(null); // springs back (CSS transition)
      },
    });
  }

  protected onClick(event: MouseEvent): void {
    const target = event.target as Element | null;
    // A click on the dimming, not on the sheet (adw-floating-sheet.c released_cb).
    if (target?.classList.contains('adw-dialog-dimming') || target === this._elementRef.nativeElement) {
      this.options.dimmingClick();
    }
  }

  /** Plays the close animation; resolves when it has finished (at once without motion). */
  animateClose(): Promise<void> {
    this.closing.set(true);
    this._changeDetectorRef.detectChanges();
    const sheet = this._elementRef.nativeElement.querySelector<HTMLElement>('.adw-dialog-sheet');
    const animations = sheet?.getAnimations?.() ?? [];
    if (!animations.length) return Promise.resolve();
    return Promise.all(animations.map((a) => a.finished.catch(() => undefined))).then(() => undefined);
  }
}
