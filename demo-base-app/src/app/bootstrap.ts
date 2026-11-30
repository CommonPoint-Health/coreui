// SPDX-License-Identifier: LGPL-3.0-or-later
import { LOCALE_ID, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';
import { provideCommonPointHealthCoreUI } from 'commonpoint-health-coreui';
import { provideShortcutsDialog } from 'commonpoint-health-coreui/shortcuts';
import { App } from './app';
import { routes } from './routes';
import { TEST_ENVIRONMENT } from './shared/tokens';
import type { TestEnvironment } from './shared/test-environment';

/** Starts the demo; called by main.ts once the locale's translations are loaded. */
export function bootstrap(env: TestEnvironment) {
  return bootstrapApplication(App, {
    providers: [
      // The library must work in zoneless apps (CLAUDE.md §5.2): the demo runs without zone.js.
      provideZonelessChangeDetection(),
      // Hash URLs: the build can be served from any static folder without rewrites.
      provideRouter(routes, withComponentInputBinding(), withHashLocation()),
      { provide: LOCALE_ID, useValue: env.locale },
      { provide: TEST_ENVIRONMENT, useValue: env },
      // Saved appearance choices (localStorage) are restored before the first render.
      provideCommonPointHealthCoreUI({ accent: { initial: 'blue' } }),
      // Ctrl+? opens the keyboard shortcuts dialog.
      provideShortcutsDialog(),
    ],
  });
}
