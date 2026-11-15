// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Global toolbar (CLAUDE.md §10): colour scheme, contrast, density, font,
// accent, direction, locale. Each control sets the same attribute or property
// on <html> that the library's services set in an app, so stories render
// exactly as they would there.
//
// Locale also loads that locale's translations from the library catalogue
// (projects/adwaita-clinical/i18n, decision 0009). The library reads some
// strings once, when its modules load, so translations must be in place before
// any story module is imported: they are loaded here, at the top of the
// preview, for the locale named in the iframe URL's `globals`. Changing the
// locale in the toolbar reloads the preview iframe with the new locale in that
// URL. Untranslated messages (state "initial") show the English source.
import '@angular/localize/init';
import { clearTranslations, loadTranslations } from '@angular/localize';
import type { Decorator, Preview } from '@storybook/angular-vite';

const ACCENTS = ['blue', 'teal', 'green', 'yellow', 'orange', 'red', 'pink', 'purple', 'slate'] as const;

// Terra's locales (CLAUDE.md §9).
const LOCALES = [
  'en', 'en-US', 'en-AU', 'en-CA', 'en-GB', 'ar', 'de', 'es', 'es-ES', 'es-US', 'fi-FI',
  'fr', 'fr-FR', 'nl', 'nl-BE', 'pt', 'pt-BR', 'sv', 'sv-SE',
] as const;

const SOURCE_LOCALE = 'en-US';

// Every catalogue, bundled as text (a few KB in all).
const CATALOGUES = import.meta.glob<string>('../projects/adwaita-clinical/i18n/messages.*.xlf', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Targets of an XLIFF 2.0 catalogue as `loadTranslations()` wants them (`{$NAME}` placeholders). */
function readCatalogue(xml: string): Record<string, string> {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const out: Record<string, string> = {};
  for (const unit of Array.from(doc.getElementsByTagName('unit'))) {
    const target = unit.getElementsByTagName('target')[0];
    const id = unit.getAttribute('id');
    if (!target || !id) continue; // not translated yet: $localize keeps the source
    out[id] = Array.from(target.childNodes)
      .map((n) => (n instanceof Element && n.localName === 'ph' ? `{$${n.getAttribute('equiv')}}` : n.textContent))
      .join('');
  }
  return out;
}

/** Storybook's `globals` URL parameter (`locale:de;direction:rtl`) as entries. */
function urlGlobals(url: URL): [string, string][] {
  const raw = url.searchParams.get('globals');
  if (!raw) return [];
  return raw
    .split(';')
    .filter((p) => p.includes(':'))
    .map((p) => [p.slice(0, p.indexOf(':')), p.slice(p.indexOf(':') + 1)]);
}

const loadedLocale = urlGlobals(new URL(location.href)).find(([k]) => k === 'locale')?.[1] ?? SOURCE_LOCALE;
const catalogue = CATALOGUES[`../projects/adwaita-clinical/i18n/messages.${loadedLocale}.xlf`];
clearTranslations();
if (catalogue) loadTranslations(readCatalogue(catalogue));

/** Reloads the preview with another locale in its URL, so library strings are read again. */
function reloadWithLocale(locale: string): void {
  const url = new URL(location.href);
  const globals = urlGlobals(url).filter(([k]) => k !== 'locale');
  globals.push(['locale', locale]);
  url.searchParams.set('globals', globals.map(([k, v]) => `${k}:${v}`).join(';'));
  location.replace(url);
}

function setAttr(el: HTMLElement, name: string, value: string | undefined): void {
  if (value === undefined || value === 'system') {
    el.removeAttribute(name);
  } else {
    el.setAttribute(name, value);
  }
}

const applyGlobals: Decorator = (storyFn, context) => {
  const g = context.globals as Record<string, string | undefined>;
  const root = document.documentElement;
  setAttr(root, 'data-ac-color-scheme', g['colorScheme']);
  setAttr(root, 'data-ac-contrast', g['contrast']);
  setAttr(root, 'data-ac-density', g['density']);
  setAttr(root, 'data-ac-font', g['font']);
  root.dir = g['direction'] ?? 'ltr';
  const locale = g['locale'] ?? SOURCE_LOCALE;
  if (locale !== loadedLocale) reloadWithLocale(locale);
  root.lang = locale;
  const accent = g['accent'] ?? 'blue';
  root.style.setProperty('--accent-bg-color', `var(--accent-${accent})`);
  root.style.setProperty('--accent-fg-color', `var(--accent-${accent}-fg)`);
  return storyFn();
};

const preview: Preview = {
  globalTypes: {
    colorScheme: {
      description: 'Colour scheme',
      toolbar: { title: 'Scheme', icon: 'mirror', items: ['system', 'light', 'dark'], dynamicTitle: true },
    },
    contrast: {
      description: 'Contrast',
      toolbar: { title: 'Contrast', icon: 'contrast', items: ['system', 'normal', 'more'], dynamicTitle: true },
    },
    density: {
      description: 'Density',
      toolbar: { title: 'Density', icon: 'component', items: ['regular', 'compact'], dynamicTitle: true },
    },
    font: {
      description: 'Document font',
      toolbar: {
        title: 'Font',
        icon: 'paragraph',
        items: [
          { value: 'adwaita', title: 'Adwaita Sans' },
          { value: 'opendyslexic', title: 'OpenDyslexic' },
        ],
        dynamicTitle: true,
      },
    },
    accent: {
      description: 'Accent colour',
      toolbar: { title: 'Accent', icon: 'paintbrush', items: [...ACCENTS], dynamicTitle: true },
    },
    direction: {
      description: 'Text direction',
      toolbar: { title: 'Direction', icon: 'transfer', items: ['ltr', 'rtl'], dynamicTitle: true },
    },
    locale: {
      description: 'Locale',
      toolbar: { title: 'Locale', icon: 'globe', items: [...LOCALES], dynamicTitle: true },
    },
  },
  initialGlobals: {
    colorScheme: 'system',
    contrast: 'system',
    density: 'regular',
    font: 'adwaita',
    accent: 'blue',
    direction: 'ltr',
    locale: SOURCE_LOCALE,
  },
  decorators: [applyGlobals],
  parameters: {
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
    a11y: { test: 'error' },
    backgrounds: { disable: true },
  },
};

export default preview;
