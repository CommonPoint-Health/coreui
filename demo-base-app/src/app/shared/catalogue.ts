// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Reads an XLIFF 2.0 catalogue from projects/adwaita-clinical/i18n into the
// shape loadTranslations() wants (`{$NAME}` placeholders). The same reading
// as the library's Storybook preview (.storybook/preview.ts).

/** Targets of an XLIFF 2.0 catalogue, by message id. Untranslated units are left out. */
export function readCatalogue(xml: string): Record<string, string> {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const out: Record<string, string> = {};
  for (const unit of Array.from(doc.getElementsByTagName('unit'))) {
    const target = unit.getElementsByTagName('target')[0];
    const id = unit.getAttribute('id');
    if (!target || !id) continue;
    out[id] = Array.from(target.childNodes)
      .map((n) => (n instanceof Element && n.localName === 'ph' ? `{$${n.getAttribute('equiv')}}` : n.textContent))
      .join('');
  }
  return out;
}
