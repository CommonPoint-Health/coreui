// SPDX-License-Identifier: LGPL-3.0-or-later
import { numberAttribute } from '@angular/core';

/** Input transform for an optional number: `null`, `undefined` and `''` (a bare attribute) mean unset. Internal shared foundation. */
export function __optionalNumber(value: unknown): number | null {
  return value === null || value === undefined || value === '' ? null : numberAttribute(value);
}
