# 0071 – Shared stylesheets loaded once

Date: 2026-11-27 · Status: accepted (maintainer)

## Context

Phase 2a C3 measures what each entry point costs an app (`npm run sizes`, `tools/entry-sizes.mjs`).
Angular compiles every file in a component's `styleUrls` into that component. 27 stylesheets were
listed by more than one component (66 components in all): `list.scss` (12 kB) by 16, `button.scss`
by 6 across five entry points, `view-stack.scss` by 6. At runtime Angular adds an identical
stylesheet to the page only once, but every copy is in the JavaScript an app downloads.

## Decision

- Each such stylesheet is attached to one style-only component, `__Cpui<Name>Styles`
  (`<entry>/<name>-styles.ts`: empty template, `ViewEncapsulation.None`), exported from its entry
  point as internal API.
- Components load them with `__loadStyles(…)` (root entry), which hands each to CDK's
  `_CdkPrivateStyleLoader`. The loader creates each style component once per application, which
  makes Angular add its stylesheet to the page; later loads do nothing.
- **Order.** Angular adds a component's own `styleUrls` before its constructor runs, so a
  component that loads a shared sheet loads *all* its sheets this way, in the order its
  `styleUrls` had. The cascade order is the same as before (the same first-come order Angular's
  deduplication gave). Components whose only stylesheet is their own keep `styleUrl`.
- A new component that shares a stylesheet follows the same pattern.

## Consequences

- Sum over all entry points (minified, production metadata removed): 15.3 MB → 10.1 MB;
  gzip 2.35 MB → 2.06 MB. `preferences-dialog` 1 448 → 793 kB (gzip 190 → 146 kB), `list`
  626 → 332 kB (86 → 63 kB).
- Shared stylesheets stay on the page until the application is destroyed (they no longer leave
  with the last component using them). They are all in cascade layers, so this changes nothing
  visible.
- `_CdkPrivateStyleLoader` is underscore-prefixed CDK API (`@angular/cdk/private`): Angular
  Material uses it the same way, but it can change between major versions. If it does, the helper
  is one function (`src/lib/load-styles.ts`) to adapt.
- Rejected: one global stylesheet with every component (an app would pay for widgets it never
  uses), and Sass partials compiled into each component (the duplication this removes).
