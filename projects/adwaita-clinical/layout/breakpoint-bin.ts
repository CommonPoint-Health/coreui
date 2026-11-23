// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-breakpoint-bin.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  PLATFORM_ID,
  ViewEncapsulation,
  afterNextRender,
  computed,
  forwardRef,
  inject,
  signal,
  type Signal,
} from '@angular/core';
import {
  ADW_BREAKPOINT_HOST,
  AdwBreakpoint,
  evaluateBreakpointCondition,
  parseBreakpointCondition,
  type AdwBreakpointHost,
  type BreakpointCondition,
  type BreakpointSize,
  __observeResize,
} from 'adwaita-clinical';

interface Entry {
  readonly breakpoint: AdwBreakpoint;
  readonly condition: Signal<BreakpointCondition>;
}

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
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  private readonly measured = signal<BreakpointSize | null>(null);
  /** The bin's size in CSS px, once measured. */
  readonly size = this.measured.asReadonly();

  private readonly entries = signal<readonly Entry[]>([]);

  /** The breakpoint that applies (AdwBreakpointBin:current-breakpoint): the last one that matches. */
  readonly currentBreakpoint = computed<AdwBreakpoint | null>(() => {
    const size = this.measured();
    if (!size) return null;
    const entries = this.entries();
    for (let i = entries.length - 1; i >= 0; i--) {
      const entry = entries[i]!;
      if (evaluateBreakpointCondition(entry.condition(), size)) return entry.breakpoint;
    }
    return null;
  });

  constructor() {
    // Observed from the start (in the browser only): the first measurement decides what is created.
    if (isPlatformBrowser(inject(PLATFORM_ID)) && typeof ResizeObserver !== 'undefined') {
      const destroyRef = inject(DestroyRef);
      const observer = __observeResize(this.host, (records) => {
        const record = records.at(-1);
        if (record) this.resize(record.contentRect.width, record.contentRect.height);
      }, destroyRef);
    }
  }

  /** Whether a condition matches the bin's size, regardless of the other breakpoints. */
  matches(condition: string): Signal<boolean> {
    const parsed = parseBreakpointCondition(condition);
    return computed(() => {
      const size = this.measured();
      return !!size && evaluateBreakpointCondition(parsed, size);
    });
  }

  /** @internal AdwBreakpointHost */
  register(breakpoint: AdwBreakpoint): { readonly applies: Signal<boolean>; unregister(): void } {
    const entry: Entry = { breakpoint, condition: computed(() => parseBreakpointCondition(breakpoint.condition())) };
    this.entries.update((list) => [...list, entry]);
    return {
      applies: computed(() => this.currentBreakpoint() === breakpoint),
      unregister: () => this.entries.update((list) => list.filter((e) => e !== entry)),
    };
  }

  /** @internal Sets the measured size (the ResizeObserver calls it; tests may too). */
  resize(width: number, height: number): void {
    const previous = this.measured();
    if (previous && previous.width === width && previous.height === height) return;
    const before = this.currentBreakpoint();
    const rootFontSize = parseFloat(this.document.defaultView?.getComputedStyle(this.document.documentElement).fontSize ?? '') || 16;
    // adw-breakpoint-bin.c keeps the focus across a breakpoint change.
    const active = this.document.activeElement as HTMLElement | null;
    const focused = active && this.host.contains(active) ? active : null;
    this.measured.set({ width, height, rootFontSize });
    if (!focused || this.currentBreakpoint() === before) return;
    afterNextRender(
      () => {
        if (focused.isConnected && this.document.activeElement !== focused) focused.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }
}
