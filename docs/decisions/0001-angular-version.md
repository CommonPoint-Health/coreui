# 0001 – Angular version and workspace tooling

Date: 2026-11-14 · Status: accepted

## Decision

Angular **22.2** (latest stable at project setup, `@angular/core` 22.2.6,
CLI 22.2.7), TypeScript 6.0, zoneless. Recorded versions at setup:

| Package | Version |
|---|---|
| `@angular/core`, `common`, `forms`, `localize`, `cdk` | 22.2.x |
| `@angular/cli`, `@angular/build`, `ng-packagr` | 22.2.x |
| TypeScript | 6.0.x |
| Storybook (`@storybook/angular-vite`) | 10.6.7 |
| Vitest | 5.1.0 |
| Playwright (`@playwright/test`), `@axe-core/playwright` | 1.65.1, 4.14 |
| Sass (dart-sass) | 1.108 |
| date-fns, `@date-fns/tz` | 4.4, 1.5 |

## Workspace choices

- One library project `commonpoint-health-coreui`, built by `@angular/build:ng-packagr`.
  The root entry is `src/public-api.ts`; secondary entry points are sibling
  folders (`button/`, `icon/` …) each with `ng-package.json` and
  `public-api.ts`. `tsconfig.json` maps `commonpoint-health-coreui` and
  `commonpoint-health-coreui/*` to the sources so Storybook and tests use source.
- Strict TypeScript, `strictTemplates`, `strictStandalone`, extended
  diagnostics as errors. Component schematic defaults: OnPush,
  `ViewEncapsulation.None`, SCSS.
- Unit tests: the CLI's `@angular/build:unit-test` builder with Vitest in
  jsdom (`npm test`). Story tests (render + a11y in Chromium) run separately
  through Storybook's Vitest addon (`npm run test:stories`).
- Storybook uses the Vite-based `@storybook/angular-vite` framework. Its
  config is at the repo root (`.storybook/`). The global stylesheet compiles
  the library styles with `$accent-contrast-strict: true`. The Chromatic and
  onboarding addons were removed (no external service, no demo content), and
  so was telemetry.
- Playwright runs against the static Storybook build (`dist/storybook`) served
  by a small Node script (`e2e/support/serve-static.mjs`), so no extra
  dependency is needed. Projects: `visual`, `a11y`, `text-spacing`
  (the `gtk-reference` project was removed by decision 0045).
- `@angular/cdk`, `@angular/forms`, `@angular/localize`, `date-fns` and
  `@date-fns/tz` are peer dependencies of the library package.

## Lockfile

`package-lock.json` is committed (2026-11-22, maintainer approved). CI needs it:
`npm ci` and `actions/setup-node`'s npm cache both fail without one.
