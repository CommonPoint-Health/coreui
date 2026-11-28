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
    // Phase 2a D1: the a11y and text-spacing suites also run in WebKit (iPads and Macs) and
    // Firefox. No screenshots: the visual suite stays Chromium only.
    // axe's DOM and ARIA rules give the same result in every engine; only what the engine draws
    // differs (contrast, 24px targets). So a11y runs there in the modes that change colours or
    // sizes (light, dark, hc-dark, dense); text spacing keeps both fonts (decision 0073).
    ...(['webkit', 'firefox'] as const).flatMap((engine) =>
      (['a11y', 'text-spacing'] as const).map((suite) => ({
        name: `${suite}-${engine}`,
        testMatch: `${suite}/**/*.spec.ts`,
        ...(suite === 'a11y' ? { grep: /\[(light|dark|hc-dark|dense)\]$/ } : {}),
        use: {
          ...devices[engine === 'webkit' ? 'Desktop Safari' : 'Desktop Firefox'],
          viewport: { width: 800, height: 600 },
          deviceScaleFactor: 1,
        },
      })),
    ),
    // Behaviour regressions, in Chromium, WebKit (Safari's engine) and Firefox: several bugs
    // showed only in WebKit. Local only, like the other suites (`npm run e2e:regressions`).
    { name: 'regressions', testMatch: 'regressions/**/*.spec.ts' },
    {
      name: 'regressions-webkit',
      testMatch: 'regressions/**/*.spec.ts',
      use: { ...devices['Desktop Safari'], viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 },
    },
    {
      name: 'regressions-firefox',
      testMatch: 'regressions/**/*.spec.ts',
      use: { ...devices['Desktop Firefox'], viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 },
    },
  ],
  webServer: {
    command: `node e2e/support/serve-static.mjs dist/storybook ${PORT}`,
    port: PORT,
    reuseExistingServer: !process.env['CI'],
  },
});
