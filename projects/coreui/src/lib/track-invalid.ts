// SPDX-License-Identifier: LGPL-3.0-or-later
import { type DestroyRef, type Injector, type WritableSignal } from '@angular/core';
import { NgControl } from '@angular/forms';

/**
 * Keeps `invalid` in step with the form control bound to the component (invalid, and touched or
 * changed), for `aria-invalid`. Call once the component is created (ngOnInit or later). Internal
 * shared foundation.
 */
export function __trackInvalid(injector: Injector, destroyRef: DestroyRef, invalid: WritableSignal<boolean>): void {
  // Looked up, not injected: NgControl depends on the component's own value accessor.
  const control = injector.get(NgControl, null, { self: true, optional: true })?.control;
  if (!control) return;
  const update = () => invalid.set(control.invalid && (control.touched || control.dirty));
  update();
  const sub = control.events.subscribe(update);
  destroyRef.onDestroy(() => sub.unsubscribe());
}
