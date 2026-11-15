// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-breakpoint.c and adw-breakpoint-bin.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  Directive,
  Injectable,
  Injector,
  Signal,
  TemplateRef,
  ViewContainerRef,
  effect,
  inject,
  input,
  runInInjectionContext,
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
export class BreakpointService {
  private readonly observer = inject(BreakpointObserver);
  private readonly injector = inject(Injector);
  private readonly cache = new Map<string, Signal<boolean>>();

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
 * Renders its template while a breakpoint condition matches, with an optional
 * `else` template (like AdwBreakpoint setters, for structure instead of
 * properties).
 *
 * ```html
 * <adw-sidebar *adwBreakpoint="'min-width: 600sp'; else narrow" />
 * <ng-template #narrow>…</ng-template>
 * ```
 */
@Directive({ selector: '[adwBreakpoint]' })
export class AdwBreakpoint {
  private readonly breakpoints = inject(BreakpointService);
  private readonly template = inject(TemplateRef<unknown>);
  private readonly container = inject(ViewContainerRef);

  /** A libadwaita breakpoint condition. */
  readonly condition = input.required<string>({ alias: 'adwBreakpoint' });
  /** Template shown while the condition does not match. */
  readonly elseTemplate = input<TemplateRef<unknown> | null>(null, { alias: 'adwBreakpointElse' });

  constructor() {
    effect(() => {
      const matches = this.breakpoints.matches(this.condition())();
      const template = matches ? this.template : this.elseTemplate();
      this.container.clear();
      if (template) this.container.createEmbeddedView(template);
    });
  }
}
