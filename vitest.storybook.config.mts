// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Runs every story as a browser test (render + a11y) through Storybook's
// Vitest addon: `npm run test:stories`. Unit tests use `ng test` instead.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { storybookAngularVitest } from '@storybook/angular-vite/vitest';

const dirname = path.dirname(fileURLToPath(import.meta.url));

// Every package the library and stories import, pre-bundled up front. Vite
// otherwise finds an import its cache lacks mid-run (each new widget brings
// one), re-optimizes, reloads the browser and the run fails ("Vitest failed to
// find the runner"). The list is part of Vite's cache hash, so a new import
// re-bundles before the run instead of during it.
function bareImports(): string[] {
  const found = new Set<string>(['@angular/localize/init']);
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.spec.ts')) {
        for (const [, spec] of readFileSync(file, 'utf8').matchAll(/(?:from|import)\s+'((?:@[\w.-]+\/)?[\w.-]+(?:\/[\w.-]+)*)'/g)) {
          // Packages only: not relative paths, not the library's own entry points.
          if (spec && !spec.startsWith('.') && !spec.startsWith('adwaita-clinical') && !spec.startsWith('node:')) found.add(spec);
        }
      }
    }
  };
  walk(path.join(dirname, 'projects/adwaita-clinical'));
  walk(path.join(dirname, '.storybook'));
  // Type-only and test-only packages have nothing to bundle.
  return [...found].filter((s) => !/^(@storybook\/|storybook|vitest|@vitest\/|@types\/)/.test(s)).sort();
}

export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        plugins: [
          storybookAngularVitest({}),
          storybookTest({ configDir: path.join(dirname, '.storybook') }),
        ],
        optimizeDeps: { include: bareImports() },
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});
