// SPDX-License-Identifier: LGPL-3.0-or-later
import { linkedSignal, OutputEmitterRef, Signal, untracked, WritableSignal } from '@angular/core';

/**
 * State for an input that can also be bound two ways (`[(expanded)]`), decision 0074 (P14). It
 * follows the input whenever the input changes, and `set` or `update` from code emits `change`, as
 * `model()` does. Our own code because `model()` takes no transform, so a bare boolean attribute
 * (`<cpui-expander expanded>`) would arrive as `''`. Internal shared foundation.
 */
export function __twoWay<T>(source: Signal<T>, change: OutputEmitterRef<T>): WritableSignal<T> {
  const state = linkedSignal(source);
  const write = state.set;
  state.set = (value: T) => {
    if (Object.is(value, untracked(state))) return;
    write(value);
    change.emit(value);
  };
  state.update = (fn: (value: T) => T) => state.set(fn(untracked(state)));
  return state;
}
