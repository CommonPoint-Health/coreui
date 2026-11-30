// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-breakpoint.c and adw-breakpoint-bin.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { DOCUMENT } from '@angular/common';
import {
  DestroyRef,
  Directive,
  Injectable,
  InjectionToken,
  Injector,
  Signal,
  TemplateRef,
  ViewContainerRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  runInInjectionContext,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { map } from 'rxjs';
import {
  breakpointConditionToMediaQuery,
  evaluateBreakpointCondition,
  parseBreakpointCondition,
  type BreakpointCondition,
  type BreakpointSize,
} from './breakpoint-condition';
import { __rootFontSize } from './root-attribute';

/**
 * Viewport breakpoints with libadwaita's condition syntax
 * (`max-width: 550sp`, `min-width: 400px and max-aspect-ratio: 4/3`).
 * SSR-safe: conditions never match on the server.
 */
@Injectable({ providedIn: 'root' })
export class BreakpointService implements CpuiBreakpointHost {
  private readonly observer = inject(BreakpointObserver);
  private readonly injector = inject(Injector);
  private readonly cache = new Map<string, Signal<boolean>>();
  private readonly entries = signal<readonly CpuiBreakpoint[]>([]);

  /**
   * The viewport breakpoint that applies: of the `cpuiBreakpoint` directives
   * outside any breakpoint bin, the last one created whose condition matches
   * (CpuiWindow:current-breakpoint; decision 0039). `matches()` stays independent.
   */
  readonly currentBreakpoint = computed<CpuiBreakpoint | null>(() => {
    const entries = this.entries();
    for (let i = entries.length - 1; i >= 0; i--) {
      if (this.matches(entries[i]!.condition())()) return entries[i]!;
    }
    return null;
  });

  /** @internal CpuiBreakpointHost: the viewport is the host of breakpoints outside a bin. */
  register(breakpoint: CpuiBreakpoint): { readonly applies: Signal<boolean>; unregister(): void } {
    this.entries.update((list) => [...list, breakpoint]);
    return {
      applies: computed(() => this.currentBreakpoint() === breakpoint),
      unregister: () => this.entries.update((list) => list.filter((b) => b !== breakpoint)),
    };
  }

  /** The media query a condition becomes. */
  toMediaQuery(condition: string): string {
    return breakpointConditionToMediaQuery(condition);
  }

  /** Whether the condition currently matches, as a signal (shared per condition). */
  matches(condition: string): Signal<boolean> {
    const query = this.toMediaQuery(condition);
    let signal = this.cache.get(query);
    if (!signal) {
      // untracked: callers may ask from inside an effect or computed.
      signal = untracked(() =>
        runInInjectionContext(this.injector, () =>
          toSignal(this.observer.observe(query).pipe(map((s) => s.matches)), { initialValue: false }),
        ),
      );
      this.cache.set(query, signal);
    }
    return signal;
  }
}

/**
 * Something that decides which breakpoints apply instead of the viewport, e.g.
 * `cpui-breakpoint-bin` (CpuiBreakpointBin), which checks them against its own
 * size. Provide it with CPUI_BREAKPOINT_HOST; `cpuiBreakpoint` uses the nearest one.
 */
export interface CpuiBreakpointHost {
  /** Adds a breakpoint (in document order); `applies` says whether it is the current one. */
  register(breakpoint: CpuiBreakpoint): { readonly applies: Signal<boolean>; unregister(): void };
}

/** The breakpoint host `cpuiBreakpoint` directives inside it use; the viewport when there is none. */
export const CPUI_BREAKPOINT_HOST = new InjectionToken<CpuiBreakpointHost>('CPUI_BREAKPOINT_HOST');

/**
 * @internal A breakpoint host that checks conditions against a size it is given
 * (adw-breakpoint-bin.c): the breakpoint bin and dialogs (CpuiDialog's child
 * breakpoint bin) measure an element and call `resize`. Only one breakpoint
 * applies, the last registered whose condition matches; none before the first
 * size. Plain signals and no DI, so a host can exist before what it measures.
 */
export class __SizeBreakpointHost implements CpuiBreakpointHost {
  private readonly measured = signal<BreakpointSize | null>(null);
  private readonly entries = signal<readonly { breakpoint: CpuiBreakpoint; condition: Signal<BreakpointCondition> }[]>([]);

  /** The measured size in CSS px, or null before the first measurement. */
  readonly size = this.measured.asReadonly();

  /** The breakpoint that applies: the last registered one whose condition matches. */
  readonly currentBreakpoint = computed<CpuiBreakpoint | null>(() => {
    const size = this.measured();
    if (!size) return null;
    const entries = this.entries();
    for (let i = entries.length - 1; i >= 0; i--) {
      if (evaluateBreakpointCondition(entries[i]!.condition(), size)) return entries[i]!.breakpoint;
    }
    return null;
  });

  /** Whether a condition matches the measured size, regardless of the other breakpoints. */
  matches(condition: string): Signal<boolean> {
    const parsed = parseBreakpointCondition(condition);
    return computed(() => {
      const size = this.measured();
      return !!size && evaluateBreakpointCondition(parsed, size);
    });
  }

  register(breakpoint: CpuiBreakpoint): { readonly applies: Signal<boolean>; unregister(): void } {
    const entry = { breakpoint, condition: computed(() => parseBreakpointCondition(breakpoint.condition())) };
    this.entries.update((list) => [...list, entry]);
    return {
      applies: computed(() => this.currentBreakpoint() === breakpoint),
      unregister: () => this.entries.update((list) => list.filter((e) => e !== entry)),
    };
  }

  /**
   * Sets the size measured on `element`. As adw-breakpoint-bin.c, focus inside the element stays on
   * the element that had it when the breakpoint changes, if that element is still there.
   */
  resizeElement(element: HTMLElement, width: number, height: number, injector: Injector): void {
    const document = injector.get(DOCUMENT);
    const before = this.currentBreakpoint();
    const rootFontSize = __rootFontSize(document);
    const active = document.activeElement as HTMLElement | null;
    const focused = active && element.contains(active) ? active : null;
    if (!this.resize({ width, height, rootFontSize })) return;
    if (!focused || this.currentBreakpoint() === before) return;
    afterNextRender(
      () => {
        if (focused.isConnected && document.activeElement !== focused) focused.focus({ preventScroll: true });
      },
      { injector },
    );
  }

  /** Sets the size; returns whether it changed. `null` forgets it (nothing applies). */
  resize(size: BreakpointSize | null): boolean {
    const previous = this.measured();
    if (previous === size) return false;
    if (previous && size && previous.width === size.width && previous.height === size.height && previous.rootFontSize === size.rootFontSize) {
      return false;
    }
    this.measured.set(size);
    return true;
  }
}

/**
 * Renders its template while its breakpoint applies, with an optional `else`
 * template (like CpuiBreakpoint setters, for structure instead of properties).
 * Conditions (or names from CPUI_BREAKPOINTS) apply to the viewport, or inside
 * an `cpui-breakpoint-bin` to the bin's size. In both, as in libadwaita, only
 * one breakpoint applies at a time: the last matching one (decision 0039).
 * For styles, the Sass `cpui.breakpoint()` mixin takes the same conditions.
 *
 * ```html
 * <cpui-sidebar *cpuiBreakpoint="'min-width: 600sp'; else narrow" />
 * <ng-template #narrow>…</ng-template>
 * ```
 *
 * `apply` fires after the breakpoint starts to apply (its template is created),
 * `unapply` before it stops (CpuiBreakpoint::apply / ::unapply). Outputs need the
 * long form: `<ng-template [cpuiBreakpoint]="'max-width: 400px'" (apply)="…">`.
 */
@Directive({ selector: '[cpuiBreakpoint]', exportAs: 'cpuiBreakpoint' })
export class CpuiBreakpoint {
  private readonly breakpoints = inject(BreakpointService);
  private readonly template = inject(TemplateRef<unknown>);
  private readonly container = inject(ViewContainerRef);

  /** A libadwaita breakpoint condition. */
  readonly condition = input.required<string>({ alias: 'cpuiBreakpoint' });
  /** Template shown while the condition does not match. */
  readonly elseTemplate = input<TemplateRef<unknown> | null>(null, { alias: 'cpuiBreakpointElse' });

  /** The breakpoint started to apply (CpuiBreakpoint::apply), after its template was created. */
  readonly apply = output<void>();
  /** The breakpoint stops applying (CpuiBreakpoint::unapply), before its template is removed. */
  readonly unapply = output<void>();

  /** Whether the breakpoint applies. */
  readonly applies: Signal<boolean>;

  constructor() {
    // A bin, or else the viewport: either way only the last matching breakpoint applies.
    const host = inject(CPUI_BREAKPOINT_HOST, { optional: true }) ?? this.breakpoints;
    const registration = host.register(this);
    this.applies = registration.applies;
    inject(DestroyRef).onDestroy(() => registration.unregister());

    let applied = false;
    effect(() => {
      const matches = this.applies();
      const template = matches ? this.template : this.elseTemplate();
      untracked(() => {
        if (applied && !matches) this.unapply.emit();
        this.container.clear();
        if (template) this.container.createEmbeddedView(template);
        if (!applied && matches) this.apply.emit();
        applied = matches;
      });
    });
  }
}
