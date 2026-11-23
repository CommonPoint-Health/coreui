// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-breakpoint.c and adw-breakpoint-bin.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  DestroyRef,
  Directive,
  Injectable,
  InjectionToken,
  Injector,
  Signal,
  TemplateRef,
  ViewContainerRef,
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
import { breakpointConditionToMediaQuery } from './breakpoint-condition';

/**
 * Viewport breakpoints with libadwaita's condition syntax
 * (`max-width: 550sp`, `min-width: 400px and max-aspect-ratio: 4/3`).
 * SSR-safe: conditions never match on the server.
 */
@Injectable({ providedIn: 'root' })
export class BreakpointService implements AdwBreakpointHost {
  private readonly observer = inject(BreakpointObserver);
  private readonly injector = inject(Injector);
  private readonly cache = new Map<string, Signal<boolean>>();
  private readonly entries = signal<readonly AdwBreakpoint[]>([]);

  /**
   * The viewport breakpoint that applies: of the `adwBreakpoint` directives
   * outside any breakpoint bin, the last one created whose condition matches
   * (AdwWindow:current-breakpoint; decision 0039). `matches()` stays independent.
   */
  readonly currentBreakpoint = computed<AdwBreakpoint | null>(() => {
    const entries = this.entries();
    for (let i = entries.length - 1; i >= 0; i--) {
      if (this.matches(entries[i]!.condition())()) return entries[i]!;
    }
    return null;
  });

  /** @internal AdwBreakpointHost: the viewport is the host of breakpoints outside a bin. */
  register(breakpoint: AdwBreakpoint): { readonly applies: Signal<boolean>; unregister(): void } {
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
 * `adw-breakpoint-bin` (AdwBreakpointBin), which checks them against its own
 * size. Provide it with ADW_BREAKPOINT_HOST; `adwBreakpoint` uses the nearest one.
 */
export interface AdwBreakpointHost {
  /** Adds a breakpoint (in document order); `applies` says whether it is the current one. */
  register(breakpoint: AdwBreakpoint): { readonly applies: Signal<boolean>; unregister(): void };
}

/** The breakpoint host `adwBreakpoint` directives inside it use; the viewport when there is none. */
export const ADW_BREAKPOINT_HOST = new InjectionToken<AdwBreakpointHost>('ADW_BREAKPOINT_HOST');

/**
 * Renders its template while its breakpoint applies, with an optional `else`
 * template (like AdwBreakpoint setters, for structure instead of properties).
 * Conditions (or names from ADW_BREAKPOINTS) apply to the viewport, or inside
 * an `adw-breakpoint-bin` to the bin's size. In both, as in libadwaita, only
 * one breakpoint applies at a time: the last matching one (decision 0039).
 * For styles, the Sass `adw.breakpoint()` mixin takes the same conditions.
 *
 * ```html
 * <adw-sidebar *adwBreakpoint="'min-width: 600sp'; else narrow" />
 * <ng-template #narrow>…</ng-template>
 * ```
 *
 * `apply` fires after the breakpoint starts to apply (its template is created),
 * `unapply` before it stops (AdwBreakpoint::apply / ::unapply). Outputs need the
 * long form: `<ng-template [adwBreakpoint]="'max-width: 400px'" (apply)="…">`.
 */
@Directive({ selector: '[adwBreakpoint]', exportAs: 'adwBreakpoint' })
export class AdwBreakpoint {
  private readonly breakpoints = inject(BreakpointService);
  private readonly template = inject(TemplateRef<unknown>);
  private readonly container = inject(ViewContainerRef);

  /** A libadwaita breakpoint condition. */
  readonly condition = input.required<string>({ alias: 'adwBreakpoint' });
  /** Template shown while the condition does not match. */
  readonly elseTemplate = input<TemplateRef<unknown> | null>(null, { alias: 'adwBreakpointElse' });

  /** The breakpoint started to apply (AdwBreakpoint::apply), after its template was created. */
  readonly apply = output<void>();
  /** The breakpoint stops applying (AdwBreakpoint::unapply), before its template is removed. */
  readonly unapply = output<void>();

  /** Whether the breakpoint applies. */
  readonly applies: Signal<boolean>;

  constructor() {
    // A bin, or else the viewport: either way only the last matching breakpoint applies.
    const host = inject(ADW_BREAKPOINT_HOST, { optional: true }) ?? this.breakpoints;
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
