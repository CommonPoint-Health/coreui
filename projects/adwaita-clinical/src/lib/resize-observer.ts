// SPDX-License-Identifier: LGPL-3.0-or-later
import { DestroyRef, type DestroyRef as AngularDestroyRef } from '@angular/core';

/** Native ResizeObserver behind one SSR/browser-safe library helper. */
export function __observeResize(
  elements: Element | readonly Element[],
  callback: ResizeObserverCallback,
  destroyRef: AngularDestroyRef,
): ResizeObserver | null {
  if (typeof ResizeObserver === 'undefined') return null;
  const observer = new ResizeObserver(callback);
  for (const element of Array.isArray(elements) ? elements : [elements]) observer.observe(element);
  destroyRef.onDestroy(() => observer.disconnect());
  return observer;
}
