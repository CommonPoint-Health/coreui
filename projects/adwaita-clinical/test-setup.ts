// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Vitest setup for `ng test`: $localize must exist before any library code
// that uses it is imported.
import '@angular/localize/init';
