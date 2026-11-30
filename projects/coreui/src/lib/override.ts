// SPDX-License-Identifier: LGPL-3.0-or-later
import { InjectionToken, type Signal } from '@angular/core';

/**
 * A control whose unavailable values can be overridden (decision 0070): the
 * date, date-range, time and date-time entries with `allowOverride`. An
 * unavailable value first is an error; the user then confirms the override
 * (the form field's "Override" link, or `confirmOverride()`), which clears the
 * error and turns the field to the warning colour.
 */
export interface CpuiOverridable {
  /** The reason the value needs an override, while it is an error that can be overridden; else null. */
  readonly overrideNeeded: Signal<string | null>;
  /** The reason the value is unavailable, once the override is confirmed; else null. */
  readonly overrideMessage: Signal<string | null>;
  /** Confirms the override of the current value. */
  confirmOverride(): void;
  /** Takes the confirmation back: the value is an error again. */
  cancelOverride(): void;
}

/** Provided by an overridable control, for the form field around it. */
export const CPUI_OVERRIDABLE = new InjectionToken<CpuiOverridable>('CPUI_OVERRIDABLE');

/**
 * Internal. Provided by a form field: it shows the override (its link, its
 * warning), so the control does not add its own hidden description.
 */
export const __CPUI_OVERRIDE_PRESENTER = new InjectionToken<true>('CPUI_OVERRIDE_PRESENTER');

/**
 * Internal. The description an entry outside a form field adds (through
 * aria-describedby) while it overrides, so the override is not shown by colour alone.
 */
export function __overrideDescription(message: string): string {
  return $localize`:@@cpui.override.description:Overriding: ${message}:MESSAGE:`;
}
