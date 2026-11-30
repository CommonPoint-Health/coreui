// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Vitest setup for `ng test`: $localize must exist before any library code
// that uses it is imported.
import '@angular/localize/init';

// jsdom lacks two APIs that every supported browser has and the library uses directly.
if (!('fonts' in document)) {
  Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() } });
}
Element.prototype.getAnimations ??= () => [];
