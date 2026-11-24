// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Locale and text direction of the demo. Both are chosen before the app starts
// (library strings are read when its modules load), so changing either reloads
// the page. Precedence: URL query (`?locale=ar&dir=rtl`, handy for scripted
// tests), then the choice saved on the Test Controls page, then the defaults.
// Imported by main.ts before any library code: keep it free of library imports.

/** Terra's locales (CLAUDE.md §9). */
export const LOCALES = [
  'en-US', 'en', 'en-AU', 'en-CA', 'en-GB', 'ar', 'de', 'es', 'es-ES', 'es-US', 'fi-FI',
  'fr', 'fr-FR', 'nl', 'nl-BE', 'pt', 'pt-BR', 'sv', 'sv-SE',
] as const;

export type DemoLocale = (typeof LOCALES)[number];
export type DemoDirection = 'ltr' | 'rtl';

export interface TestEnvironment {
  locale: DemoLocale;
  direction: DemoDirection;
}

const LOCALE_KEY = 'ac-demo-locale';
const DIRECTION_KEY = 'ac-demo-direction';

/** Locales written right to left. */
const RTL_LOCALES: readonly string[] = ['ar'];

function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage blocked: the choice is carried in the URL instead.
  }
}

function isLocale(value: string | null): value is DemoLocale {
  return !!value && (LOCALES as readonly string[]).includes(value);
}

function isDirection(value: string | null): value is DemoDirection {
  return value === 'ltr' || value === 'rtl';
}

/** The natural direction of a locale. */
export function directionOf(locale: string): DemoDirection {
  return RTL_LOCALES.includes(locale.split('-')[0]!) ? 'rtl' : 'ltr';
}

/** The locale and direction to start with. */
export function resolveTestEnvironment(loc: Location): TestEnvironment {
  const query = new URLSearchParams(loc.search);
  const qLocale = query.get('locale');
  const sLocale = readStored(LOCALE_KEY);
  const locale: DemoLocale = isLocale(qLocale) ? qLocale : isLocale(sLocale) ? sLocale : 'en-US';
  const qDir = query.get('dir');
  const sDir = readStored(DIRECTION_KEY);
  const direction = isDirection(qDir) ? qDir : isDirection(sDir) ? sDir : directionOf(locale);
  return { locale, direction };
}

/**
 * Saves a new locale and direction and reloads. Any URL override is dropped so
 * the saved choice applies; if storage is blocked the choice goes in the URL.
 */
export function applyTestEnvironment(env: TestEnvironment, loc: Location): void {
  writeStored(LOCALE_KEY, env.locale);
  writeStored(DIRECTION_KEY, env.direction);
  const url = new URL(loc.href);
  url.searchParams.delete('locale');
  url.searchParams.delete('dir');
  if (readStored(LOCALE_KEY) !== env.locale) {
    url.searchParams.set('locale', env.locale);
    url.searchParams.set('dir', env.direction);
  }
  loc.replace(url.toString());
}

/** Forgets the saved locale and direction and reloads with the defaults. */
export function resetTestEnvironment(loc: Location): void {
  writeStored(LOCALE_KEY, null);
  writeStored(DIRECTION_KEY, null);
  const url = new URL(loc.href);
  url.searchParams.delete('locale');
  url.searchParams.delete('dir');
  loc.replace(url.toString());
}
