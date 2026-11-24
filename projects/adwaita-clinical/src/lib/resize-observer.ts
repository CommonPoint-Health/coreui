// SPDX-License-Identifier: LGPL-3.0-or-later
import { DestroyRef, type DestroyRef as AngularDestroyRef } from '@angular/core';

export interface __ObserveResizeOptions {
  /**
   * Leave out entries for elements that are not rendered (`display: none` on them or an ancestor,
   * such as a hidden view stack page): their size is 0, and a widget that sizes its children from
   * it would lay them out at 0 when shown again, until the next notification (one painted frame of
   * one letter per line). GTK does not allocate a widget that is not mapped either. The observer
   * still records the 0, so it fires again with the real size once the element is shown.
   */
  skipHidden?: boolean;
}

/** Whether an element is rendered (it has a box): false under `display: none` or out of the document. */
export function __isRendered(element: Element): boolean {
  return element.getClientRects().length > 0;
}

/** Native ResizeObserver behind one SSR/browser-safe library helper. */
export function __observeResize(
  elements: Element | readonly Element[],
  callback: ResizeObserverCallback,
  destroyRef: AngularDestroyRef,
  options: __ObserveResizeOptions = {},
): ResizeObserver | null {
  if (typeof ResizeObserver === 'undefined') return null;
  const observer = new ResizeObserver((entries, self) => {
    if (!options.skipHidden) return callback(entries, self);
    const rendered = entries.filter((entry) => !entry.target || __isRendered(entry.target));
    if (rendered.length) callback(rendered, self);
  });
  for (const element of Array.isArray(elements) ? elements : [elements]) observer.observe(element);
  destroyRef.onDestroy(() => observer.disconnect());
  return observer;
}
