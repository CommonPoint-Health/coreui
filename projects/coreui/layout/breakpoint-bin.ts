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
  CPUI_BREAKPOINT_HOST,
  CpuiBreakpoint,
  type CpuiBreakpointHost,
  type BreakpointSize,
  __SizeBreakpointHost as SizeBreakpointHost,
  __observeResize,
} from 'commonpoint-health-coreui';

/**
 * A container whose breakpoints follow its own size, not the window's
 * (CpuiBreakpointBin). `cpuiBreakpoint` directives inside it check their
 * conditions against the bin; as in libadwaita only one applies at a time, the
 * last one (in document order) whose condition matches: `currentBreakpoint`.
 *
 * ```html
 * <cpui-breakpoint-bin style="flex: 1">
 *   <cpui-sidebar *cpuiBreakpoint="'max-width: 500px'; else wide" />
 *   <ng-template #wide>…</ng-template>
 * </cpui-breakpoint-bin>
 * ```
 *
 * As in GTK the bin has no minimum size of its own once it has breakpoints:
 * give it a size from its container (or min-inline-size / min-block-size), so
 * that what it shows does not decide which breakpoint applies. Nothing applies
 * until it has been measured (and never on the server). When the breakpoint
 * changes, focus inside the bin stays on the element that had it, if that
 * element is still there. `data-cpui-breakpoint` on the bin holds the current
 * breakpoint's condition. The bin is also a CSS container named
 * `cpui-breakpoint-bin` (inline size): in Sass, `@include cpui.breakpoint(small,
 * $in: bin) { … }` styles its contents by its width (decision 0039).
 */
@Component({
  selector: 'cpui-breakpoint-bin',
  exportAs: 'cpuiBreakpointBin',
  template: '<ng-content />',
  styleUrl: './breakpoint-bin.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: CPUI_BREAKPOINT_HOST, useExisting: forwardRef(() => CpuiBreakpointBin) }],
  host: {
    class: 'cpui-breakpoint-bin',
    // The current breakpoint's condition: a styling and testing hook.
    '[attr.data-cpui-breakpoint]': 'currentBreakpoint()?.condition() ?? null',
  },
})
export class CpuiBreakpointBin implements CpuiBreakpointHost {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly breakpoints = new SizeBreakpointHost();

  /** The bin's size in CSS px, once measured. */
  readonly size: Signal<BreakpointSize | null> = this.breakpoints.size;

  /** The breakpoint that applies (CpuiBreakpointBin:current-breakpoint): the last one that matches. */
  readonly currentBreakpoint: Signal<CpuiBreakpoint | null> = this.breakpoints.currentBreakpoint;

  constructor() {
    // Observed from the start (in the browser only): the first measurement decides what is created.
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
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

  /** @internal CpuiBreakpointHost */
  register(breakpoint: CpuiBreakpoint): { readonly applies: Signal<boolean>; unregister(): void } {
    return this.breakpoints.register(breakpoint);
  }

  /** @internal Sets the measured size (the ResizeObserver calls it; tests may too). */
  resize(width: number, height: number): void {
    this.breakpoints.resizeElement(this.host, width, height, this.injector);
  }
}
