// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Playwright runs against the static Storybook build (`npm run build-storybook`
// → dist/storybook), so screenshots don't depend on the dev server.
import { defineConfig, devices } from '@playwright/test';

const PORT = 6007;

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'e2e/test-results',
  // Baselines are per platform: font rasterisation differs between OSes.
  snapshotPathTemplate: '{testDir}/{testFileDir}/__screenshots__/{platform}/{arg}{ext}',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  reporter: [['list'], ['html', { outputFolder: 'e2e/playwright-report', open: 'never' }]],
  // threshold: per-pixel colour tolerance. Playwright's default (0.2) let a
  // stale dark-mode baseline pass after its button fills changed; 0.05 catches it.
  // maxDiffPixels 0: a page-relative allowance (0.001 = 480 px) let two wrongly
  // filled 14 px check boxes pass. Rendering is deterministic per platform, so
  // no pixel may differ. Both stable across repeated runs.
  expect: { toHaveScreenshot: { maxDiffPixels: 0, threshold: 0.05, animations: 'disabled' } },
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    ...devices['Desktop Chrome'],
    viewport: { width: 800, height: 600 },
    deviceScaleFactor: 1,
  },
  projects: [
    { name: 'visual', testMatch: 'visual/**/*.spec.ts' },
    { name: 'a11y', testMatch: 'a11y/**/*.spec.ts' },
    { name: 'text-spacing', testMatch: 'text-spacing/**/*.spec.ts' },
    { name: 'gtk-reference', testMatch: 'gtk-reference/**/*.spec.ts' },
  ],
  webServer: {
    command: `node e2e/support/serve-static.mjs dist/storybook ${PORT}`,
    port: PORT,
    reuseExistingServer: !process.env['CI'],
  },
});
