# CommonPoint Health CoreUI

Angular UI toolkit with GNOME Adwaita's look and behaviour, plus the clinical and
data-heavy components of Cerner's Terra UI, for all CommonPoint web apps.

Read this whole file before writing code. Then read `docs/spec/roadmap.md` for
the phase order, the spec for the current phase (`docs/spec/widget-inventory.md`
for Phase 1, `docs/spec/phase-*.md` after it) for the work itself, and
`docs/status.md` for where things stand.

---

## 1. What we are building

One library, built in these phases, in order (`docs/spec/roadmap.md`, decision 0046):

1. **Phase 1 – Adwaita for Angular.** Port the libadwaita stylesheet and the
   GTK/libadwaita widgets to Angular components for the web. The result must be
   usable on its own. M5 (platform-first cleanup) is planned in
   `docs/spec/phase-1-cleanup.md`, M6 (gap closure) in `docs/spec/phase-1-gap-closure.md`.
2. **Phase 2a – Web framework parity, bug fixes and QoL.** Skeleton loader; close
   the gaps a web framework is expected to fill; remove leftover bugs; make the
   UX as fluid as GNOME, Apple or Material. `docs/spec/phase-2a-parity-and-qol.md`.
3. **Phase 2b – Icon refinement.** Compare our icon rendering with GNOME's Icon
   Library and fix what costs quality. Can run beside 2a.
   `docs/spec/phase-2b-icon-refinement.md`.
4. **Phase 3 – Documentation.** Storybook as the user-facing documentation site.
   `docs/spec/phase-3-documentation.md`.
5. **Phase 4 – Clinical UI** (formerly Phase 2, "Terra for Angular"). Clinical,
   form and data components, **built only from CommonPoint Health CoreUI widgets, design
   values and mixins**. Adwaita widgets replace Terra components wherever they
   can; missing behaviour is folded into the Adwaita widget or added through a
   separate clinical widget, decided case by case; Terra is ported only where
   Adwaita has no answer. Terra never contributes styles or themes.
   `docs/spec/phase-4-clinical-ui.md`, `docs/spec/terra-mapping.md`.
6. **Phase 5 – Graphing and charts.** Port carbon-graphs, styled after GNOME's
   Graphs app. `docs/spec/phase-5-charts.md`.

A phase does not start until the one before it is done (2b may run beside 2a).
Phases 2a, 2b, 4 and 5 open with a review; building starts when the maintainer
accepts its findings.

### Reference sources (read-only)

Full source trees of the upstream projects are not part of the repository.
Keep them in a local folder (conventionally `reference/` at the repository
root, which `.gitignore` lists) and point `CPUI_REFERENCE_DIR` at it; the tools
find them only through that variable (`tools/reference-dir.mjs`). Paths below
are relative to that folder. Committed code and docs never hard-code its
location. **Never modify anything in it**.

| Folder | What | Use it for |
|---|---|---|
| `libadwaita-main/src/stylesheet/` | libadwaita stylesheet (SCSS + GTK CSS) | all visuals |
| `libadwaita-main/src/` (`cpui-*.c`, `*.ui`) | libadwaita widgets | behaviour, states, keyboard, ARIA roles |
| `libadwaita-main/src/icons/` | libadwaita's internal icons (`cpui-*.svg`) | which icon a widget draws (the font itself comes from `icons/`, §8) |
| `libadwaita-main/demo/` | Adwaita demo app | how widgets are meant to be used |
| `gtk-main/gtk/` (`gtk*.c`, `ui/*.ui`) | GTK 4 widgets | behaviour of GTK widgets |
| `gtk-main/gtk/icons/` | GTK's internal symbolic icons | which icon a widget draws (§8) |
| `gtk-main/demos/widget-factory/` | GTK widget factory | how GTK widgets are meant to be used |
| `adwaita-fonts-main/` | Adwaita Sans (variable) and Adwaita Mono | bundled web fonts (default) |
| `opendyslexic-0/` | OpenDyslexic Regular, Italic, Bold, Bold Italic (`.otf`) | bundled web fonts (accessibility alternative, §8a) |
| `terra-core-main/`, `terra-framework-main/`, `terra-clinical-main/` | Terra (React 16) | Phase 4 API shape, behaviour, a11y, translation strings. Read `packages/*/src`, `translations/`, READMEs and the docs examples in `src/terra-dev-site/`; ignore `tests/` (wdio screenshots and Jest snapshots) |
| `carbon-graphs-main/` | Cerner charting library | Phase 5 chart types, API, a11y, locales. Never its LESS styles |
| `Graphs-main/` | GNOME Graphs (GNOME Circle) | Phase 5 figure style (`data/styles/adwaita*.mplstyle`), interaction, export |
| `icon-library-master/` | GNOME Icon Library (gtk-rs) | Phase 2b: how GTK sizes, recolours and renders symbolic icons |
| `docs/angular-material/`, `docs/bootstrap/`, `docs/yeti/` | other frameworks' documentation (Markdown) | Phase 2a parity checklist; Phase 3 documentation structure. Never copy their text |

Versions: these are `main`/`master` snapshots taken 2026-11-14. If a needed
file is missing, stop and say which one; never fetch a different version from
the network.

Not sources: GTK's own Default theme (`gtk-main/gtk/theme/`) – superseded by
libadwaita's stylesheet; do not use it.

---

## 2. Decisions already made

Do not revisit these without the maintainer.

| Topic | Decision |
|---|---|
| Name / repo | CommonPoint Health CoreUI, its own repository |
| License | LGPL-3.0-or-later for the whole project, except the icon set and icon font: CC BY-SA 3.0 (see §3, decision 0006) |
| Publishing | Do not publish to any registry. Consumed from the repo / local builds |
| Angular | Latest stable at project setup; record the version in `docs/decisions/0001-angular-version.md` |
| Workspace | Angular CLI workspace, **one** library package `commonpoint-health-coreui` with secondary entry points |
| Platform-First Order | HTML → CSS → Angular → Angular CDK (any module) → our own code. Use the lowest layer that fits; build on the layer below rather than replacing it. See decision 0041 |
| Forms | Angular forms; every input component implements `ControlValueAccessor` |
| i18n | `$localize`; Terra's locales |
| Dates | date-fns (+ `@date-fns/tz` where time zones matter) and the browser `Intl` API. No moment |
| Docs / tests | Storybook, Vitest, Playwright |
| Accessibility | WCAG 2.2 AA; `forced-colors` (Windows High Contrast) supported |
| Browsers | Current evergreen only. OKLab relative colours (`oklab(from …)`), `color-mix()`, `:dir()`, cascade layers are all allowed |
| Colour scheme | Follows the OS (`prefers-color-scheme`, `prefers-contrast`); apps can pin it |
| Accent | SCSS variables set the default; GNOME's 9 accents are presets; orgs can add/override presets; runtime override allowed; build-time WCAG check |
| Density | A scale from Adwaita's regular (0, default) to dense (100, from Terra), with compact at 50; user-selectable; saved to localStorage; apps can sync it to a server (decision 0069) |
| Fonts | Adwaita Sans and Adwaita Mono by default, bundled as WOFF2 (§8a). OpenDyslexic is bundled as a user-selectable alternative for readability. OS fonts only as fallback |
| Icons | The CommonPoint Health CoreUI icon set in `icons/` (Adwaita-style symbolic icons plus Cerner/Terra icons redrawn in that style) as an icon font; upstream GTK/libadwaita names as aliases; recolourable, including multi-colour parts (decision 0006) |
| Buttons | Terra emphasis → `suggested`, ghost / de-emphasis → `flat`, neutral → default; `destructive` added; utility and action dropped |
| API style | Adwaita's names and concepts, Angular-style API (signal inputs, outputs, CVA). Adwaita CSS class names are kept as a documented styling hook |
| Names | Adwaita's names kept: selectors `cpui-*`, classes `Cpui*`, CSS variables exactly as libadwaita names them (`--accent-bg-color`) |
| RTL | Required (Terra's locales include Arabic) |
| SSR | Not planned, but components must be SSR-safe (§7) so it stays possible |
| Charts | carbon-graphs, ported in Phase 5 (styled after GNOME Graphs) |

---

## 3. Licensing rules

- Project license: **LGPL-3.0-or-later**. Exception: the icon set in `icons/`
  and the generated icon font are **CC BY-SA 3.0**, derived from the GNOME
  Adwaita icons and Terra's icons (decision 0006); NOTICE carries their
  attribution. The root `LICENSE` (already in the
  workspace) must be the LGPL-3.0 text; it is the only license file (no
  separate `COPYING` with the GPL-3.0 text). Check `LICENSE` and tell the
  maintainer if it is anything else.
- Every source file starts with an SPDX line:
  `// SPDX-License-Identifier: LGPL-3.0-or-later`
- Files that port libadwaita/GTK code or styles also carry, below the SPDX line:
  `// Derived from libadwaita <file> (LGPL-2.1-or-later), used under LGPL-3.0-or-later.`
- Files derived from Terra keep Cerner's notice:
  `// Derived from Terra <package>/<file>. Copyright 2017 - 2024 Cerner Innovation, Inc. Apache-2.0.`
- `NOTICE` lists: Terra (Apache-2.0, with Terra's NOTICE text), libadwaita and
  GTK (LGPL-2.1-or-later), the CommonPoint Health CoreUI icon set (its provenance, and
  Terra as the design source of the redrawn Cerner icons, which share the
  set's CC-BY-SA-3.0 licence; decision 0006), and Adwaita
  Sans / Mono (`adwaita-fonts-main/LICENSE`) and OpenDyslexic (SIL Open
  Font License). The fonts are bundled into the application; no separate license
  file ships with them (see §8a for the embedded notices).
- Never call the project, a package or a component "Terra". Never present it as
  an official GNOME or Adwaita product; "Adwaita-styled" is fine.

---

## 4. Repository layout

The workspace root is the repository. The upstream source trees from §1 live
outside it, in the local folder `CPUI_REFERENCE_DIR` names (conventionally a
git-ignored `reference/` at the root).

```
CommonPoint Health CoreUI Web/                   # repository root
├── CLAUDE.md  LICENSE  NOTICE  README.md  .gitignore
├── reference/                          # local upstream sources (§1, CPUI_REFERENCE_DIR), read-only, git-ignored
│   ├── libadwaita-main/  gtk-main/
│   ├── adwaita-fonts-main/  opendyslexic-0/
│   └── terra-core-main/  terra-framework-main/  terra-clinical-main/  carbon-graphs-main/
├── angular.json  package.json  tsconfig.json
├── .storybook/
├── projects/coreui/          # the library (ng-packagr)
│   ├── package.json  ng-package.json
│   ├── src/public-api.ts               # root entry: services (theme, accent, density, font, breakpoint), tokens
│   ├── styles/                         # Sass entry `commonpoint-health-coreui/styles`
│   │   ├── _index.scss  _accent.scss  _typography.scss  _density.scss  _forced-colors.scss
│   │   ├── _mixins.scss                # scheme/contrast/density/rtl/motion mixins (§6)
│   │   ├── _utilities.scss             # typography classes, .visually-hidden, .card …
│   │   └── tokens/*.generated.scss     # from tools/extract-adw-tokens.mjs – never edit
│   ├── icon/                           # CpuiIcon + generated font, codepoints, IconName type
│   ├── fonts/                          # generated WOFF2 (local, gitignored) + generated Sass metadata (§8a)
│   ├── button/                         # one secondary entry point per inventory row group
│   │   ├── index.ts  public-api.ts  ng-package.json
│   │   ├── button.ts  button.scss  button.spec.ts  button.stories.ts
│   │   └── testing/button-harness.ts   # CDK component harness, exported as commonpoint-health-coreui/button/testing
│   ├── …
│   ├── clinical/<name>/                # Phase 4 clinical entry points
│   └── charts/<name>/                  # Phase 5 chart entry points
├── tools/
│   ├── extract-adw-tokens.mjs          # libadwaita SCSS → design values (already written)
│   ├── build-icon-font.mjs             # icons/ → icon font (M0, decision 0006)
│   └── build-fonts.mjs                 # Adwaita + OpenDyslexic fonts → WOFF2 (M0)
├── e2e/                                # Playwright: visual, a11y, text-spacing
└── docs/
    ├── spec/roadmap.md  spec/widget-inventory.md  spec/phase-*.md  spec/terra-mapping.md
    ├── decisions/NNNN-title.md         # one file per decision you make
    └── status.md                       # per-widget checklist (§11)

Secondary entry point names are listed in the inventory's "Entry point" column.

---

## 5. Conventions

### 5.1 Clean Code
#### Commands
Run the checks for every area you touched. Work is not done until they pass.

| Check | Command |
|---|---|
| Design values | `npm run tokens` (only after the upstream stylesheet changes) |
| Build | `npm run build` (library); `npm run build:demo` (demo app) |
| Lint (TS + templates) | `npm run lint` |
| Lint (SCSS) | `npm run lint:scss` |
| Unit tests | `npm test`; `npm run test:tools` (build scripts and Sass tests) |
| Story tests | `npm run test:stories` (render, play and console-error check for every story) |
| Translations | `npm run i18n:check` (`npm run i18n` to extract) |
| Unused code, duplication, size | `npm run knip`, `npm run dup`, `npm run loc`, `npm run sizes` |
| Storybook | `npm run storybook` |
| Playwright | `npx playwright test --project=<visual\|a11y\|text-spacing>`; `npm run e2e:regressions` (all three engines) |
| Rust/Wasm (§13, if present) | `cargo clippy --all-targets -- -D warnings` and `cargo test` |

### 5.2 Platform-First Hierarchy
Use the lowest layer that does the job. When a higher layer is needed, build on the layer below instead
of replacing it.

The following hierarchy should be used:
1. **HTML**: native elements and attributes (`button`, `input`, `dialog`, `popover`, `inert`,
   `hidden="until-found"`).
2. **CSS**: layout, state, responsiveness and motion (container queries, `:has()`, `:autofill`,
   `light-dark()`, `linear()`, `interpolate-size`).
3. **Angular**: core, forms, router and animation enter/leave support.
4. **Angular CDK**: any module, by default. There is no approved module list.
5. **Our own code**: only for what the lower layers leave. It extends the layer below and states
   the reason briefly where it is written. A reason shared by several components belongs in a
   decision record.

Refactors preserve keyboard behavior, ARIA, visuals and public API unless a milestone item explicitly
changes behavior. Keep the current implementation when a lower layer fails a real APG, GTK or API
requirement, and record the rejected layer and reason in code, the M5 audit table and a decision when
the exception is a reusable pattern.

### 5.3 Angular

- Standalone components only. No NgModules.
- Signals: `input()`, `input.required()`, `output()`, `model()`, `computed()`,
  `linkedSignal()`; no `@Input()`/`@Output()` decorators.
- `ChangeDetectionStrategy.OnPush` everywhere; the library must work in zoneless apps.
- Built-in control flow (`@if`, `@for`, `@switch`); `inject()` instead of constructor injection.
- Host bindings in the `host` metadata object, not `@HostBinding`/`@HostListener`.
- File names follow the current Angular style guide (`button.ts`, not `button.component.ts`).
- Class names `Cpui<Name>`; selectors `cpui-<name>` (element) or `[cpui-<name>]`
  (attribute on a native element). Use attribute selectors whenever a native
  element exists (`button`, `a`, `input`, `textarea`, `table`) so native
  semantics and form behaviour are kept.
- Boolean inputs use `booleanAttribute`; numeric inputs use `numberAttribute`.
- Every form control implements `ControlValueAccessor`, supports `disabled`
  from forms, and reflects validity with `aria-invalid`.
- Every component ships a CDK component harness under `<entry>/testing`.
- No `any`. Strict TypeScript and strict templates.
- Public API is only what `public-api.ts` exports. Everything else is internal.
- Services that apps configure use `InjectionToken`s with `provide…()` helper
  functions (e.g. `provideCommonPointHealthCoreUI({ density: { storage } })`).

### 5.4 Changes and scope

- Make the smallest change that does the task. Don't refactor, rename or
  reformat code outside it; mention what you noticed in your summary instead.
- Before writing a helper, mixin, utility class or `--cpui-*` property, search
  for an existing one (`rg`), starting with `_mixins.scss`, `_utilities.scss`,
  the tokens and the other entry points. Extend what exists; don't add a
  parallel version.
- Don't add an abstraction (base class, generic, wrapper, `InjectionToken`,
  input) for a single use.
- No compatibility shims, deprecated aliases or "legacy" wrappers for internal
  code; change the callers. Public API changes follow §5.1.
- Delete code you replace. No commented-out code.
- Create Markdown only for decision records, `docs/status.md` entries and files
  a spec asks for. No summary, notes or changelog files.
- Report accurately: which checks you ran and their results, and anything
  stubbed, skipped or not verified.

### 5.5 Comments

Required, never removed: the SPDX line and derivation notices (§3), `// adw:`
traceability comments (§6.4), the reason for using our own code over a lower
layer (§5.1), and decision references (`decision 0041`).

Everything else:
- Comment *why*, not *what*. If code needs a comment to say what it does,
  rename or restructure it first.
- Never describe the change itself ("updated to…", "now uses…", "fixed…").
  That belongs in the commit message.
- Doc comments on public API describe the contract (inputs, outputs, keyboard
  and ARIA behaviour); they don't restate the types.
- No emoji, banner comments or leftover `console.*` calls.

### 5.6 Errors

- Don't swallow errors: no empty `catch`, no catch-log-and-continue, no
  fallback value that hides a failure.
- Misuse by the consuming app (a missing provider, an invalid input combination)
  fails loudly with a message that names the component and the fix.
- Expected runtime failures are handled where they happen, and the handling is
  intentional: `localStorage` unavailable or full, a browser API missing during
  SSR (§7). That is where defensive code belongs.
- Don't check for states that types, `input.required()` or the template
  already rule out.

---

## 6. Styling: turning libadwaita's GTK CSS into web CSS

The libadwaita stylesheet is GTK CSS, not web CSS. It cannot be compiled as is.
Port it **by hand, one widget at a time**, following these rules.

### 6.1 Design values

- Colours, palette, radii and motion come from `styles/tokens/*.generated.scss`,
  produced by `npm run tokens` (`tools/extract-adw-tokens.mjs`, reading
  `libadwaita-main/src/stylesheet` under `CPUI_REFERENCE_DIR`). Re-run it when the
  upstream stylesheet changes; never edit the output.
- Component styles use only CSS custom properties and the Sass variables from the
  generated files. **No literal colours in component styles.**
- Values libadwaita fills in at runtime (`--accent-bg-color`, `--accent-fg-color`,
  `--document-font-*`, `--monospace-font-*`) are provided by `_accent.scss` and
  `_typography.scss`.
- Variables we add that libadwaita does not have use the `--cpui-` prefix
  (`--cpui-control-min-height`). Attributes we add use `data-cpui-`
  (`data-cpui-color-scheme`, `data-cpui-contrast`, `data-cpui-density`, `data-cpui-font`).
- Sizes that should change with density (`min-height`, row heights, control
  padding, gaps) use the `--cpui-*` density properties from `_density.scss`.
  Border widths, radii and icon sizes stay in px as libadwaita has them.

### 6.2 Translation table

| GTK CSS | Web CSS |
|---|---|
| node names (`button`, `row`, `headerbar`, `list.boxed-list`) | the component's host plus Adwaita class names: `.cpui-button`, `.boxed-list`. Keep libadwaita's style classes (`.suggested-action`, `.flat`, `.pill`, `.boxed-list`, `.navigation-sidebar`…) as public classes, set by inputs |
| `@extend %placeholder` | Sass `@mixin` (or `%placeholder` within one file) |
| `:checked` | `[aria-checked='true']`, `[aria-pressed='true']` or `:checked` on native inputs |
| `:selected` | `[aria-selected='true']` |
| `:disabled` | `:disabled`, `[aria-disabled='true']` |
| `:focus:focus-visible` | `:focus-visible` via the `focus-ring` mixin |
| `:hover`, `:active` | same; wrap hover in `@media (hover: hover)` |
| `:backdrop` | delete the rule |
| `:drop(active)` | `[data-drop-active]`, only on widgets that accept drops |
| `:dir(ltr)` / `:dir(rtl)` | prefer logical properties; keep `:dir()` only where direction itself matters |
| `margin-left/right`, `padding-left/right`, `left/right` | logical properties (`margin-inline-start` …). Physical left/right is not allowed |
| `min-height` / `min-width` on widgets | `min-block-size` / `min-inline-size` from density properties |
| `-gtk-icon-source`, `-gtk-icontheme(…)` | an `<cpui-icon>` in the template, or a CSS mask using the generated icon assets |
| `-gtk-recolor(url(assets/x.svg))` | `mask-image` with the SVG inlined; colour from `background-color: currentColor` |
| `-gtk-icon-size`, `-gtk-icon-weight` | `--cpui-icon-size` and the icon font's size; ignore weight |
| `-gtk-icon-shadow`, `-gtk-icon-transform` | `filter: drop-shadow()`, `transform` |
| `-gtk-icon-palette` | `--cpui-icon-<part>-color` properties (§8) |
| `@media (prefers-color-scheme: dark)` inside a widget | `@include dark { … }` from `_mixins.scss` (respects the app's pinned scheme) |
| `@media (prefers-contrast: more)` | `@include high-contrast { … }` |
| GTK `transition` | same, inside `@media (prefers-reduced-motion: no-preference)` or via the `motion` mixin |
| `box-shadow` used as border | keep; also add a real `outline`/`border` under `forced-colors` |

### 6.3 Scoping and layers

- Component styles live in the component's `.scss`, compiled with
  `ViewEncapsulation.None`, and every rule is scoped under the component's host
  class (`.cpui-button { … }`) so the Adwaita classes stay a usable hook.
- All library CSS is in cascade layers, declared once in `cpui.core`:
  `@layer cpui.tokens, cpui.base, cpui.components, cpui.utilities;`
  App styles are unlayered and therefore always win.
- `_mixins.scss` provides: `dark`, `high-contrast`, `forced-colors`,
  `dense`, `motion`, `focus-ring`, `undershoot`/`overshoot` (CSS-only). The
  `high-contrast` mixin must emit both the media query (guarded by
  `:not([data-cpui-color-scheme='light'])` / `:not([data-cpui-contrast='normal'])`)
  and the pinned attribute selector, matching how `_colors.generated.scss` does it.
  The `dark` mixin may be replaced by `light-dark()` where pinned scheme state is
  resolved by `color-scheme` on `:root`.

### 6.4 Traceability

Above each ported block, cite its origin:
`// adw: widgets/_buttons.scss  button.suggested-action (L120–148)`.
When you deliberately differ from libadwaita, say why in one line and, if it is
a pattern, record it in `docs/decisions/`.

### 6.5 Accent and contrast

- Apps configure: `@use 'commonpoint-health-coreui/styles' as cpui with ($accent: 'teal', $accent-presets: (…));`
  then `@include cpui.core;`.
- `$accent-aa-policy: 'darken-fill'` (default) lowers a fill's OKLab lightness
  until white text reaches 4.5:1. The stock GNOME accents need this: with white
  text they reach only 3.0–4.4:1 (purple is the exception). Keep this
  behaviour; `AccentService` must apply the same rule to colours set at runtime.
- The build warns for any preset below AA; CI builds with
  `$accent-contrast-strict: true` for the library's own Storybook.

---

## 7. SSR-safety rules

Even though apps don't use SSR yet:

- No `window`, `document`, `localStorage`, `matchMedia` or element measurement
  in constructors, field initialisers or `computed()`.
- DOM work goes in `afterNextRender` / `afterRenderEffect`, or behind
  `isPlatformBrowser` checks. Inject `DOCUMENT` instead of using the global.

---

## 8. Icons

- Input: the CommonPoint Health CoreUI icon set in `icons/` (decision 0006), the only
  icon source. 16×16 icons sit at the top level and 32-px-only icons in
  `icons/32x32/`. Icon names are the file names without `.svg`. The SVGs are
  generated outside this repo; don't hand-edit them.
- Widgets keep the icon names their upstream C/.ui sources use
  (`window-close-symbolic`, `cpui-expander-arrow-symbolic`). When the set lacks
  one, add it to `icons/aliases.json`, mapped to the matching icon after
  comparing it with the upstream SVG in `libadwaita-main/src/icons/` or
  `gtk-main/gtk/icons/`. If nothing matches, ask the maintainer for a
  new icon; don't map it to a wrong one.
- `tools/build-icon-font.mjs` builds a WOFF2 font, a codepoint map and a
  TypeScript `IconName` union type. Use Private Use Area codepoints, not ligatures.
- **Multi-colour icons.** The SVGs mark coloured parts with GTK's role classes
  (`success`, `warning`, `error`, `accent`, as `*-fill` / `*-stroke`). Paint is
  read the way a browser reads it, and authored stroke widths are kept
  (decision 0006). Split each such icon into layered glyphs: the base glyph
  plus one glyph per coloured class. `CpuiIcon` stacks the layers and colours them
  with `currentColor` (base) and `--cpui-icon-success-color`,
  `--cpui-icon-warning-color`, `--cpui-icon-error-color`, `--cpui-icon-accent-color`
  (defaults: `var(--success-color)` etc.). Everything stays recolourable from CSS.
- `<cpui-icon name="…">` is decorative (`aria-hidden="true"`) unless given a
  `label`, which makes it `role="img"` with `aria-label`.
- RTL: the set names variants `<base>-rtl-symbolic`; GTK appends `-rtl`
  (`gtkicontheme.c`). The build accepts both and records the mapping in the
  generated data, so `CpuiIcon` picks the RTL glyph automatically when the
  document direction is RTL. Mirrored pairs the set lacks are aliases
  (`go-previous-rtl-symbolic` → `go-next-symbolic`).
- `forced-colors`: icons follow `color`; set it explicitly in forced-colors rules.
- Cerner/Terra icons come only from the redrawn set in `icons/`; never copy Terra's own icon files.

## 8a. Fonts

Two font families ship with the library. Nothing is loaded from a CDN.

| Family | Source | Role |
|---|---|---|
| Adwaita Sans | `adwaita-fonts-main/sans/AdwaitaSans-{Regular,Italic}.ttf` (variable) | default UI and document font |
| Adwaita Mono | `adwaita-fonts-main/mono/AdwaitaMono-{Regular,Italic,Bold,BoldItalic}.ttf` | monospace in every mode |
| OpenDyslexic | `opendyslexic-0/OpenDyslexic-{Regular,Italic,Bold,BoldItalic}.otf` | user-selectable alternative to Adwaita Sans, for readers who find it easier |

**Build**
- `tools/build-fonts.mjs` converts all of them to WOFF2 in
  `projects/coreui/fonts/` and writes `fonts/_fonts.generated.scss`
  (the `$font-faces` list: family, file, weight, style). The generated WOFF2
  files are gitignored; generate them locally before building a package. The
  fonts are bundled into the application; no license file is copied alongside
  them.
- The conversion must keep each font's `name` table intact, in particular the
  copyright (ID 0), license description (ID 13) and license URL (ID 14) records,
  which carry the license notice inside the font. The script checks that these
  records are present in every output file and fails if a conversion drops them.
  If a source font lacks them, the script reports it and continues;
  record it in `docs/decisions/`.
- Adwaita Sans is a variable font: read the weight axis range from its `fvar`
  table and use it as the `font-weight` range; do not guess it. The Mono and
  OpenDyslexic files are static: one `@font-face` each, weight 400 or 700.
- Keep the family names ("Adwaita Sans", "Adwaita Mono", "OpenDyslexic").
  Converting the format is fine; do not subset, rename or modify glyphs without
  a decision record. Check each license before changing anything.
- `styles/_typography.scss` emits the `@font-face` rules (`font-display: swap`)
  from `$font-path`, which apps can override if they serve the files elsewhere.
- The library's `ng-package.json` ships `fonts/` as assets; the README explains
  how an app copies them (an `assets` entry in `angular.json`).

**Choosing the font (OpenDyslexic)**
- A `FontService` works like `DensityService`: the user picks `adwaita`
  (default) or `opendyslexic`; the service sets `data-cpui-font` on `<html>`,
  saves the choice to localStorage, and accepts the same kind of storage
  provider so apps can sync it to the user's server-side profile. Expose it in
  the same settings UI as density and colour scheme.
- `[data-cpui-font='opendyslexic']` swaps `--document-font-family` to
  OpenDyslexic, keeping Adwaita Sans and the OS fonts as fallbacks.
  `--monospace-font-family` stays Adwaita Mono (OpenDyslexic has no monospace
  face here); code, IDs and tabular numbers keep their alignment.
- Components get all text from `--document-font-family` /
  `--monospace-font-family`; never name a font family in component styles.
- OpenDyslexic is wider and taller than Adwaita Sans. Every component must
  stay usable with it: no clipped labels, no fixed-width text containers, and
  truncation (with the full text available to assistive tech and on hover)
  only where Adwaita itself truncates. Height must come from content plus the
  density properties, never fixed pixel heights around text.
- This mode does not change letter, word or line spacing on its own; the one
  exception is OpenDyslexic's line metrics (`ascent-override` / `descent-override`
  on its `@font-face`, decision 0047), which bring its `normal` line height
  close to Adwaita Sans's. All components must still survive the WCAG 1.4.12 text-spacing overrides in both
  fonts (tested in §10).

---

## 9. Internationalisation, dates, accessibility

**i18n**
- All user-visible library strings use `$localize` with stable IDs:
  ```ts
  $localize`:@@cpui.dialog.close:Close`
  ```
- Locales (from Terra): `ar, de, en, en-AU, en-CA, en-GB, en-US, es, es-ES,
  es-US, fi-FI, fr, fr-FR, nl, nl-BE, pt, pt-BR, sv, sv-SE`. Seed translations
  from Terra's `translations/*.json` where a string matches, then from
  libadwaita's and GTK's `po/` catalogues (decision 0050); mark the rest for
  translation.
- RTL: logical properties only; CDK `Directionality` for behaviour (arrow keys,
  overlay positions, slide directions).

**Dates**
- date-fns for arithmetic, `Intl.DateTimeFormat` for display and for
  locale data (month/day names, week start, 12/24 h). Time zones via
  `@date-fns/tz`; never assume the browser's zone is the patient's or facility's.

**Accessibility**
- WCAG 2.2 AA. Follow the WAI-ARIA APG pattern named in the inventory.
- Target size ≥ 24×24 CSS px in both densities (2.5.8).
- Visible focus via the `focus-ring` mixin; never remove outlines.
- `prefers-reduced-motion` disables non-essential animation.
- `forced-colors: active` must leave every state (checked, selected, focus,
  disabled, current page) distinguishable. Use system colours (`Highlight`,
  `CanvasText`, `GrayText`, `ButtonText`, `LinkText`).
- Announcements (toasts, async results) go through CDK `LiveAnnouncer` or
  `aria-live` regions.

---

## 10. Testing

**Unit (Vitest):** behaviour, keyboard, ARIA attributes, CVA integration,
harness methods. Test through the harness.

**Storybook:** one `*.stories.ts` per component covering every variant and state.
Global toolbar controls: colour scheme, contrast, density, font (Adwaita /
OpenDyslexic), accent, direction, locale. Stories are the source of truth for visual tests.

**Playwright:**
- `e2e/visual`: screenshot every story in light, dark, high contrast, dense,
  RTL, OpenDyslexic and `forced-colors`; diff against committed baselines.
- `e2e/text-spacing`: every story with the WCAG 1.4.12 overrides (line height
  1.5, paragraph spacing 2em, letter spacing 0.12em, word spacing 0.16em), in
  both fonts; fail on clipped or overlapping text.
- `e2e/a11y`: `@axe-core/playwright` on every story in the same modes; zero
  violations.

**Rules:**
- When a test fails, fix the code, not the test. Don't weaken assertions,
  delete tests or special-case inputs. If you think a test is wrong, say so and ask.
- Update a visual baseline only when the visual change is intended, and say
  which change in the commit message. Never update one to make a failure go away.
- No skipped tests (`it.skip`, `test.fixme`) without a reason and a
  `docs/status.md` entry.

**Visual fidelity** comes from the hand port of libadwaita's stylesheet (§6,
with traceability comments), the libadwaita demo and GTK widget factory
sources (`.ui`, `.c`) for how widgets are used, and the visual baselines above.
There are no GTK reference screenshots (removed by decision 0045).

---

## 11. How to work

- Work milestone by milestone (M0 → M6), then phase by phase (2a and 2b → 3 → 4 → 5),
  one widget per commit or
  small group of commits. Do not start a widget whose dependencies are unfinished.
- For each widget, before writing code: read its style source, its C sources
  and the APG pattern; write a short plan as a comment in `docs/status.md`.
- **Definition of done** for a widget (tick in `docs/status.md`):
  - [ ] styles ported with traceability comments; no literal colours
  - [ ] light, dark, high contrast, forced-colors, dense, RTL, OpenDyslexic all correct
  - [ ] keyboard and ARIA per the APG pattern; axe clean
  - [ ] CVA (if an input), harness, unit tests
  - [ ] stories for every variant and state; visual baselines committed
  - [ ] checked against libadwaita's stylesheet and the demo / widget factory sources
  - [ ] strings localised; public API exported and documented in the story
  - [ ] built on the lowest layer that fits; exceptions explained
  - [ ] build, lint and all test suites pass; no new warnings, suppressions
        (`eslint-disable`, `@ts-expect-error`, `stylelint-disable`), unused code or TODOs
- When something in this file is unclear or wrong, stop and ask the maintainer
  instead of guessing. Record answers in `docs/decisions/`.

---

## 12. Don't

- Don't port anything on the "Excluded" list in the inventory.
- Don't copy Terra's SCSS, themes or Cerner icon files (redrawn icons in `icons/` only).
- Don't hand-edit `*.generated.scss`, the icon font or the codepoint map.
- Don't add runtime dependencies beyond Angular, the CDK, date-fns and
  `@date-fns/tz` without a decision record.
- Don't use physical left/right properties, literal colours, `::ng-deep`,
  NgModules, `@Input()`/`@Output()`, or `any`.
- Don't publish packages or push tags.
- Don't fetch reference sources from the network or modify the upstream trees.
- Don't hard-code the upstream folder's location in committed code or docs; use `CPUI_REFERENCE_DIR`.

---

## 13. WebAssembly & Performance

TypeScript and JavaScript are the preferred languages for application logic and UI. However, WebAssembly (Wasm) is permitted when it delivers significant performance benefits for high-complexity computational tasks.

WebAssembly modules are restricted to two approved paths:

- **C (Porting Only):** Permitted strictly when porting existing C GTK/Cpui code. These modules must **not** introduce GLib or GObject dependencies, as TypeScript and Angular handle application architecture and state management, making GLib/GObject overhead redundant.
- **Rust (All Other Modules):** All other custom or non-ported Wasm modules must be built in Rust.

Rules for Rust modules:
- Each module has a decision record with the benchmark that justified it.
- Nothing may panic across the Wasm boundary: no `unwrap()`, `expect()` or
  indexing that can panic in exported paths. Return `Result` and map it to a
  JS error.
- Clippy with `-D warnings`. Suppress lints with
  `#[expect(clippy::name, reason = "…")]`, never a bare `#[allow]`.
- Every `unsafe` block has a `// SAFETY:` comment.
- Don't `.clone()` to satisfy the borrow checker before trying to fix ownership.

## 14. Open items (maintainer)

- [x] Upstream source trees, icon theme and fonts added locally (2026-11-14).
- [x] OpenDyslexic added locally (`opendyslexic-0/`, 2026-11-14).
- [x] Upstream trees stay out of the repository; snapshot commit hashes are not
      tracked (2026-11-15).
- [x] Terra's themes (`orion-fusion`, `clinical-lowlight`) are dropped, not
      reviewed (2026-11-15).
- [x] Decide which Cerner/Terra icons to redraw: done in the CommonPoint Health CoreUI
      icon set (`icons/`, decision 0006, 2026-11-14).
- [x] Confirm the licence and provenance of the Adwaita-style part of the icon
      set, for NOTICE: Adwaita and Terra icons, restyled, CC BY-SA 3.0
      (decision 0006, 2026-11-24).
