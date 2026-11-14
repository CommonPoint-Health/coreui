// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Global toolbar (CLAUDE.md §10): colour scheme, contrast, density, font,
// accent, direction, locale. Each control sets the same attribute or property
// on <html> that the library's services set in an app, so stories render
// exactly as they would there.
import '@angular/localize/init';
import type { Decorator, Preview } from '@storybook/angular-vite';

const ACCENTS = ['blue', 'teal', 'green', 'yellow', 'orange', 'red', 'pink', 'purple', 'slate'] as const;

// Terra's locales (CLAUDE.md §9).
const LOCALES = [
  'en', 'en-US', 'en-AU', 'en-CA', 'en-GB', 'ar', 'de', 'es', 'es-ES', 'es-US', 'fi-FI',
  'fr', 'fr-FR', 'nl', 'nl-BE', 'pt', 'pt-BR', 'sv', 'sv-SE',
] as const;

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
  root.lang = g['locale'] ?? 'en-US';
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
    locale: 'en-US',
  },
  decorators: [applyGlobals],
  parameters: {
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
    a11y: { test: 'error' },
    backgrounds: { disable: true },
  },
};

export default preview;
