// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-breakpoint-bin.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  PLATFORM_ID,
  ViewEncapsulation,
  forwardRef,
  inject,
  type Signal,
} from '@angular/core';
import {
  ADW_BREAKPOINT_HOST,
  AdwBreakpoint,
  type AdwBreakpointHost,
  type BreakpointSize,
  __SizeBreakpointHost as SizeBreakpointHost,
  __observeResize,
} from 'adwaita-clinical';

/**
 * A container whose breakpoints follow its own size, not the window's
 * (AdwBreakpointBin). `adwBreakpoint` directives inside it check their
 * conditions against the bin; as in libadwaita only one applies at a time, the
 * last one (in document order) whose condition matches: `currentBreakpoint`.
 *
 * ```html
 * <adw-breakpoint-bin style="flex: 1">
 *   <adw-sidebar *adwBreakpoint="'max-width: 500px'; else wide" />
 *   <ng-template #wide>…</ng-template>
 * </adw-breakpoint-bin>
 * ```
 *
 * As in GTK the bin has no minimum size of its own once it has breakpoints:
 * give it a size from its container (or min-inline-size / min-block-size), so
 * that what it shows does not decide which breakpoint applies. Nothing applies
 * until it has been measured (and never on the server). When the breakpoint
 * changes, focus inside the bin stays on the element that had it, if that
 * element is still there. `data-ac-breakpoint` on the bin holds the current
 * breakpoint's condition. The bin is also a CSS container named
 * `adw-breakpoint-bin` (inline size): in Sass, `@include adw.breakpoint(small,
 * $in: bin) { … }` styles its contents by its width (decision 0039).
 */
@Component({
  selector: 'adw-breakpoint-bin',
  exportAs: 'adwBreakpointBin',
  template: '<ng-content />',
  styleUrl: './breakpoint-bin.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: ADW_BREAKPOINT_HOST, useExisting: forwardRef(() => AdwBreakpointBin) }],
  host: {
    class: 'adw-breakpoint-bin',
    // The current breakpoint's condition: a styling and testing hook.
    '[attr.data-ac-breakpoint]': 'currentBreakpoint()?.condition() ?? null',
  },
})
export class AdwBreakpointBin implements AdwBreakpointHost {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly breakpoints = new SizeBreakpointHost();

  /** The bin's size in CSS px, once measured. */
  readonly size: Signal<BreakpointSize | null> = this.breakpoints.size;

  /** The breakpoint that applies (AdwBreakpointBin:current-breakpoint): the last one that matches. */
  readonly currentBreakpoint: Signal<AdwBreakpoint | null> = this.breakpoints.currentBreakpoint;

  constructor() {
    // Observed from the start (in the browser only): the first measurement decides what is created.
    if (isPlatformBrowser(inject(PLATFORM_ID)) && typeof ResizeObserver !== 'undefined') {
      const destroyRef = inject(DestroyRef);
      __observeResize(this.host, (records) => {
        const record = records.at(-1);
        if (record) this.resize(record.contentRect.width, record.contentRect.height);
      }, destroyRef);
    }
  }

  /** Whether a condition matches the bin's size, regardless of the other breakpoints. */
  matches(condition: string): Signal<boolean> {
    return this.breakpoints.matches(condition);
  }

  /** @internal AdwBreakpointHost */
  register(breakpoint: AdwBreakpoint): { readonly applies: Signal<boolean>; unregister(): void } {
    return this.breakpoints.register(breakpoint);
  }

  /** @internal Sets the measured size (the ResizeObserver calls it; tests may too). */
  resize(width: number, height: number): void {
    this.breakpoints.resizeElement(this.host, width, height, this.injector);
  }
}
