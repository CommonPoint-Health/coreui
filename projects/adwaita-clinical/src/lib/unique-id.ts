// SPDX-License-Identifier: LGPL-3.0-or-later
import { Injector, inject } from '@angular/core';
import { _IdGenerator } from '@angular/cdk/a11y';

/** Document-unique id with the given prefix. Internal shared foundation. */
export function __uniqueId(prefix: string, injector?: Injector): string {
  // Semi-private CDK API: one ID generator replaces module-level counters.
  return (injector?.get(_IdGenerator) ?? inject(_IdGenerator)).getId(prefix);
}
