// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Entry point. The library reads some `$localize` strings once, when its
// modules load, so the locale's translations must be loaded before any
// library code is imported: this file loads them, then imports the app.
// Nothing else may be imported statically here.
import { clearTranslations, loadTranslations } from '@angular/localize';
import { readCatalogue } from './app/shared/catalogue';
import { resolveTestEnvironment } from './app/shared/test-environment';

async function main(): Promise<void> {
  const env = resolveTestEnvironment(location);
  document.documentElement.lang = env.locale;
  document.documentElement.dir = env.direction;

  clearTranslations();
  if (env.locale !== 'en-US') {
    try {
      const response = await fetch(`i18n/messages.${env.locale}.xlf`);
      if (response.ok) loadTranslations(readCatalogue(await response.text()));
    } catch {
      // No catalogue: $localize keeps the English source strings.
    }
  }

  const { bootstrap } = await import('./app/bootstrap');
  await bootstrap(env);
}

main().catch((err: unknown) => console.error(err));
