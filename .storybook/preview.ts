// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Global toolbar (CLAUDE.md §10): colour scheme, contrast, density, font,
// accent, direction, locale. Colour scheme, contrast, accent, density and font
// go through the library's services (ThemeService, AccentService,
// DensityService, FontService), exactly as an app or AdwAppearanceSettings
// sets them; the services keep the choices in memory here, not in
// localStorage. Direction and locale are set on <html> directly.
//
// Locale also loads that locale's translations from the library catalogue
// (projects/adwaita-clinical/i18n, decision 0009). The library reads some
// strings once, when its modules load, so translations must be in place before
// any story module is imported: they are loaded here, at the top of the
// preview, for the locale named in the iframe URL's `globals`. Changing the
// locale in the toolbar reloads the preview iframe with the new locale in that
// URL. Untranslated messages (state "initial") show the English source.
import '@angular/localize/init';
// The global stylesheet (fonts, icon font, tokens) is imported here rather than through
// angular.json's `styles`, which only `ng run` passes on: launched as `storybook dev`
// (WebStorm's Storybook plugin does this), the preview would otherwise have none of it.
import './storybook.scss';
import { clearTranslations, loadTranslations } from '@angular/localize';
import { effect, inject, Injectable, provideEnvironmentInitializer, signal, untracked } from '@angular/core';
import type { Decorator, Preview } from '@storybook/angular-vite';
import { consoleCheckAfterEach, consoleCheckBeforeEach } from './console-check';
import { ADAPTIVE_PREVIEW_GLOBAL_TYPES, ADAPTIVE_PREVIEW_INITIAL_GLOBALS, adaptivePreview } from './adaptive-preview';
// The root entry point has no $localize strings, so importing it before the
// translations below are loaded is safe.
import {
  ACCENT_STORAGE,
  AccentService,
  DENSITY_STORAGE,
  DensityService,
  FONT_STORAGE,
  FontService,
  GNOME_ACCENTS,
  THEME_STORAGE,
  ThemeService,
  type ColorScheme,
  type Contrast,
  type Density,
  type DocumentFont,
  type PreferenceStorage,
} from 'adwaita-clinical';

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

interface ToolbarAppearance {
  colorScheme: ColorScheme;
  contrast: Contrast;
  accent: string;
  density: Density;
  font: DocumentFont;
}

/** The toolbar's current appearance; each story's app applies it through the services. */
const toolbar = signal<ToolbarAppearance>(
  { colorScheme: 'system', contrast: 'system', accent: 'blue', density: 'regular', font: 'adwaita' },
  { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) },
);

/** Keeps preferences for the life of the preview only, so the toolbar is not overridden by saved values. */
@Injectable()
class MemoryStorage implements PreferenceStorage {
  private readonly values = new Map<string, string>();
  get(key: string): string | null {
    return this.values.get(key) ?? null;
  }
  set(key: string, value: string): void {
    this.values.set(key, value);
  }
}

// Added to every story's application: applies the toolbar before the first
// render and again whenever it changes.
const TOOLBAR_PROVIDERS = [
  { provide: THEME_STORAGE, useClass: MemoryStorage },
  { provide: ACCENT_STORAGE, useClass: MemoryStorage },
  { provide: DENSITY_STORAGE, useClass: MemoryStorage },
  { provide: FONT_STORAGE, useClass: MemoryStorage },
  provideEnvironmentInitializer(() => {
    const theme = inject(ThemeService);
    const accent = inject(AccentService);
    const density = inject(DensityService);
    const font = inject(FontService);
    const apply = (t: ToolbarAppearance) => {
      void theme.setColorScheme(t.colorScheme);
      void theme.setContrast(t.contrast);
      void accent.setAccent(t.accent);
      void density.setDensity(t.density);
      void font.setFont(t.font);
    };
    apply(untracked(toolbar));
    effect(() => {
      const t = toolbar();
      untracked(() => apply(t));
    });
  }),
];

const applyGlobals: Decorator = (storyFn, context) => {
  const g = context.globals as Record<string, string | undefined>;
  toolbar.set({
    colorScheme: (g['colorScheme'] ?? 'system') as ColorScheme,
    contrast: (g['contrast'] ?? 'system') as Contrast,
    accent: g['accent'] ?? 'blue',
    density: (g['density'] ?? 'regular') as Density,
    font: (g['font'] ?? 'adwaita') as DocumentFont,
  });
  const root = document.documentElement;
  root.dir = g['direction'] ?? 'ltr';
  const locale = g['locale'] ?? SOURCE_LOCALE;
  if (locale !== loadedLocale) reloadWithLocale(locale);
  root.lang = locale;
  const story = storyFn();
  return {
    ...story,
    applicationConfig: {
      ...story.applicationConfig,
      providers: [...TOOLBAR_PROVIDERS, ...(story.applicationConfig?.providers ?? [])],
    },
  };
};

const preview: Preview = {
  globalTypes: {
    colorScheme: {
      description: 'Colour scheme',
      toolbar: {
        title: 'Scheme',
        icon: 'mirror',
        items: ['system', 'light', 'dark', 'prefer-light', 'prefer-dark'],
        dynamicTitle: true,
      },
    },
    contrast: {
      description: 'Contrast',
      toolbar: { title: 'Contrast', icon: 'contrast', items: ['system', 'normal', 'more'], dynamicTitle: true },
    },
    density: {
      description: 'Density',
      toolbar: { title: 'Density', icon: 'component', items: ['regular', 'compact', 'dense'], dynamicTitle: true },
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
      toolbar: { title: 'Accent', icon: 'paintbrush', items: [...GNOME_ACCENTS, 'system'], dynamicTitle: true },
    },
    direction: {
      description: 'Text direction',
      toolbar: { title: 'Direction', icon: 'transfer', items: ['ltr', 'rtl'], dynamicTitle: true },
    },
    locale: {
      description: 'Locale',
      toolbar: { title: 'Locale', icon: 'globe', items: [...LOCALES], dynamicTitle: true },
    },
    ...ADAPTIVE_PREVIEW_GLOBAL_TYPES,
  },
  initialGlobals: {
    colorScheme: 'system',
    contrast: 'system',
    density: 'regular',
    font: 'adwaita',
    accent: 'blue',
    direction: 'ltr',
    locale: SOURCE_LOCALE,
    ...ADAPTIVE_PREVIEW_INITIAL_GLOBALS,
  },
  // adaptivePreview runs first, so its frame wraps the story inside the application applyGlobals configures.
  decorators: [adaptivePreview, applyGlobals],
  beforeEach: consoleCheckBeforeEach,
  afterEach: consoleCheckAfterEach,
  parameters: {
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
    a11y: { test: 'error' },
    backgrounds: { disable: true },
  },
};

export default preview;
