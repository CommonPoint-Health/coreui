// SPDX-License-Identifier: LGPL-3.0-or-later
// Internal: sets or removes an attribute on <html> through the injected DOCUMENT
// (SSR-safe: the server document gets the attribute too, so no flash on hydration).

export function setRootAttribute(doc: Document, name: string, value: string | null): void {
  const root = doc.documentElement;
  if (value === null) root.removeAttribute(name);
  else root.setAttribute(name, value);
}
