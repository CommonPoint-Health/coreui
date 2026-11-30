// SPDX-License-Identifier: LGPL-3.0-or-later
// Internal: sets or removes an attribute on <html> through the injected DOCUMENT
// (SSR-safe: the server document gets the attribute too, so no flash on hydration).

/** The root element's font size in px (1rem, what `sp` and `rem` lengths scale with); 16 where it can't be read. Internal shared foundation. */
export function __rootFontSize(doc: Document): number {
  return parseFloat(doc.defaultView?.getComputedStyle(doc.documentElement).fontSize ?? '') || 16;
}

export function setRootAttribute(doc: Document, name: string, value: string | null): void {
  const root = doc.documentElement;
  if (value === null) root.removeAttribute(name);
  else root.setAttribute(name, value);
}
