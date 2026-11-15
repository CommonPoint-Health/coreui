// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-dialog.c, src/adw-floating-sheet.c and src/adw-bottom-sheet.c
// (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  inject,
  signal,
} from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { CdkDialogContainer, DialogConfig } from '@angular/cdk/dialog';
import { CdkPortalOutlet } from '@angular/cdk/portal';
import { toSignal } from '@angular/core/rxjs-interop';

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
  imports: [CdkPortalOutlet],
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
    '[style.--ac-dialog-content-width]': 'width',
    '[style.--ac-dialog-content-height]': 'height',
    '(click)': 'onClick($event)',
  },
  template: `
    <div class="adw-dialog-dimming" aria-hidden="true"></div>
    <div class="adw-dialog-sheet" [class]="sheetClasses()">
      <ng-template cdkPortalOutlet />
    </div>
  `,
})
export class AdwDialogContainer extends CdkDialogContainer<AdwDialogConfig> {
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly options = this._config.adw;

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

  protected readonly width = this.options.contentWidth !== null ? `${this.options.contentWidth}px` : null;
  protected readonly height = this.options.contentHeight !== null ? `${this.options.contentHeight}px` : null;
  protected readonly sheetClasses = computed(() =>
    ['adw-dialog-sheet', ...this.options.sheetClass, this.bottomSheet() ? 'bottom-sheet' : 'floating'].join(' '),
  );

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
