# Cleanup Agent Instructions — CommonPoint Health CoreUI

Your job: make this library smaller, more consistent and easier to maintain
**without changing its behaviour, visuals, accessibility or public API**.

Read `CLAUDE.md` in full first. Its conventions and §2 decisions are the target
state. This file tells you how to find and fix the gaps.

Then read `docs/status.md` and `docs/spec/phase-1-cleanup.md`. If M5
(platform-first cleanup) is open, M5 owns platform-layer findings: don't
duplicate its items; reference them by ID.

---

## Ground rules

1. **Change nothing observable.** No features, no bug fixes, no changes to keyboard, ARIA, visuals
   or public API. Bugs you find go in the report.
2. **Report before changing.** Phase 1 produces a report only. Edit nothing until the maintainer
   approves specific items.
3. **One category per PR,** small enough to review in one sitting.
4. **Show evidence for every deletion.** See [Evidence before deleting](#evidence-before-deleting).
5. **No new abstractions while cleaning.** Consolidate into what exists.
6. **Don't revisit a §2 decision or a `docs/decisions/` record.** If code conflicts with one, report
   the conflict; don't pick a side.
7. **When unsure, leave it** and list it under "Needs maintainer judgment."
8. **Leave things no worse.** Every PR keeps all suites green (unit, visual, text-spacing, a11y)
   and every baseline metric equal or better.

### Never touch

- Anything under `CPUI_REFERENCE_DIR`.
- `*.generated.scss`, the icon font, the codepoint map, the `IconName` type, `fonts/`, the SVGs in `icons/`.
- Visual baselines. A cleanup PR that needs a baseline update has changed visuals: stop and report it.

### Never delete

- SPDX lines and derivation notices (§3).
- `// adw:` traceability comments (§6.4). If one points to the wrong lines, report it; don't fix it.
- Comments giving the reason for a platform-layer exception (§5.1).
- Decision references.
- Adwaita style classes kept as public hooks (`.suggested-action`, `.flat`, `.pill`, `.boxed-list`,
  `.navigation-sidebar`, …), even when no template in this repo sets them.

---

## Phase 0: Baseline

Record these in `docs/cleanup/baseline-<date>.md`. Re-measure after each PR.
Run searches over `projects/coreui/` and exclude `*.generated.scss`.

| Metric | How |
|---|---|
| Lines by language | `tokei projects/` |
| Lint problems | `npx ng lint`; `npx stylelint "projects/**/*.scss"` |
| Duplication % | `npx jscpd projects/coreui --ignore "**/*.generated.scss" --reporters console,json --output docs/cleanup/jscpd` |
| Unused files, exports and deps | `npx knip` (configure every secondary entry point's `public-api.ts` as an entry) |
| TS escape hatches | `rg -c 'as any\|: any\b\|as unknown as\|@ts-ignore\|@ts-expect-error\|eslint-disable'` |
| Legacy Angular APIs | `rg -n '@Input\(\|@Output\(\|@HostBinding\|@HostListener\|NgModule\|constructor\(private'` |
| Physical properties | `rg -n '(margin\|padding\|border)-(left\|right)\|^\s*(left\|right):\|text-align:\s*(left\|right)' -g '*.scss'` |
| Literal colours | `rg -n '#[0-9a-fA-F]{3,8}\b\|\brgba?\(\|\bhsla?\(\|\b(white\|black)\b' -g '*.scss' -g '!*.generated.scss'` |
| Font names in components | `rg -n 'font-family' -g '*.scss'`, then exclude `_typography.scss` |
| SCSS escape hatches | `rg -c '!important\|::ng-deep\|@import' -g '*.scss'` |
| Missing SPDX | `rg --files-without-match 'SPDX-License-Identifier' -g '*.ts' -g '*.scss' -g '*.mjs'` |
| Unlocalised strings | template text and `aria-label`/`title` values not built from `$localize` (manual review plus `rg`) |
| SSR hazards | `rg -n '\b(window\|document\|localStorage\|matchMedia)\b' -g '*.ts'`, then check where each use runs |
| Coverage | unit-test coverage report |
| Rust (if any) | `cargo clippy -- -W clippy::pedantic` warning count; `rg -c '\.unwrap\(\)\|\.expect\(\|#\[allow' --type rust` |

---

## Phase 1: Inventory

Work through the categories in order. Write findings to
`docs/cleanup/report-<date>.md` using the [report format](#report-format).
Accessibility and licensing findings go at the top.

### 1. Licensing and provenance (report only)

- Files missing the SPDX line.
- Ported files missing the libadwaita, GTK or Terra derivation notice.
- Ported SCSS blocks without an `// adw:` comment.
- Anything that looks copied from Terra's SCSS or themes, or from Cerner icon files (§12).

### 2. Dead code

- **TS:** unused files and exports that aren't in any `public-api.ts`; unused private members,
  inputs, outputs, signals and `computed()`; services nothing injects; commented-out code.
- **SCSS:** mixins, functions, placeholders and `--cpui-*` properties nothing uses; partials never
  `@use`d. Internal selectors that match nothing. (Public hooks are exempt; see Never delete.)
- **Stories and tests:** stories for components that no longer exist; helpers no spec uses.
- **Dependencies:** anything in `package.json` the library and tools don't import. Also anything
  beyond Angular, the CDK, date-fns and `@date-fns/tz` that has no decision record (§12).

**Fix:** delete it. Don't deprecate it.

### 3. Duplication

- `jscpd` clones within and across entry points.
- **Semantic duplicates `jscpd` misses:**
  - several focus-ring, overshoot or undershoot implementations instead of the mixins
  - several storage-provider implementations across `DensityService`, `FontService` and the
    colour-scheme service
  - `dir` and RTL logic re-implemented per component instead of CDK `Directionality`
  - date formatting re-implemented instead of `Intl.DateTimeFormat`
  - near-identical components that differ by one input
- **SCSS:** repeated declaration blocks that should be an existing mixin or utility; repeated
  density sizes that should be `--cpui-*` properties.

**Fix:** pick the canonical version (the most used, closest to CLAUDE.md, best tested), name it in
the report, migrate callers, delete the rest.

### 4. Convention drift

Each item below is a rule CLAUDE.md already sets, so these are mechanical fixes. Group them by rule,
not by file.

**Angular (§5.2)**
- Decorator inputs and outputs, `@HostBinding` or `@HostListener`, constructor injection.
- Missing `OnPush`, NgModules.
- Boolean or number inputs without `booleanAttribute` / `numberAttribute`.
- Form controls missing CVA, `disabled` from forms or `aria-invalid`.
- Components without a harness under `<entry>/testing`.
- Old file suffixes (`.component.ts`).

**Styling (§6)**
- Physical left/right properties.
- Literal colours, and font family names in components.
- Fixed pixel heights around text (§8a).
- `:hover` outside `@media (hover: hover)`.
- Transitions outside the `motion` mixin or `prefers-reduced-motion`.
- Rules not scoped under the host class, or CSS outside the `cpui.*` cascade layers.
- `box-shadow` borders with no `forced-colors` fallback.
- `dark` / `high-contrast` written as raw media queries instead of the mixins.

**i18n (§9)**
- User-visible strings without `$localize`, and IDs not in the `cpui.<component>.<key>` pattern.
- The same string under different IDs, or different strings under one ID.

**SSR (§7)**
- Browser globals in constructors, field initialisers or `computed()`.
- The global `document` used instead of the injected `DOCUMENT`.

**Fix:** mechanical, one rule per PR. Where the fix is non-trivial or might change behaviour
(CVA, SSR moves), report it instead.

### 5. Needless abstraction

- Base classes or abstract services with one subclass.
- Generics used with one type.
- Wrappers that only forward.
- `InjectionToken`s with one provider and no `provide…()` use.
- Inputs nothing sets, and config options never changed from the default.
- Custom code where HTML, CSS, Angular or the CDK would do. (Hand these to M5 if it's open; see the
  top of this file.)

**Fix:** inline it. Public API is exempt without approval.

### 6. Error handling

Look for:
- empty `catch`
- catch-log-and-continue
- `catchError(() => of(null))` or `of([])`
- `?? []` or `|| {}` on values that can't be absent
- optional chaining on non-optional types
- unawaited promises
- checks for states that `input.required()` or the types rule out

Mark each as:
- **fix:** remove, or let it fail loudly;
- **keep:** a real runtime boundary, such as storage being unavailable or SSR (CLAUDE.md §5.5);
- **maintainer:** anything you're unsure of.

### 7. Suppressions and type escapes

Inventory every `any`, `as unknown as`, non-null `!`, `@ts-ignore`, `@ts-expect-error`,
`eslint-disable`, `stylelint-disable`, `!important` and `::ng-deep`. In Rust, also every `#[allow]`
and every `unsafe` without a `// SAFETY:` comment.

**Fix:** remove each by fixing the cause. If a suppression is genuinely needed, keep it with a
reason. Report the before and after counts.

### 8. Comments and docs

- **Delete:** comments that restate the code, comments narrating changes, commented-out code, banner
  comments, emoji, and doc comments that only restate types. Respect the Never delete list.
- **Flag:**
  - comments that contradict the code
  - TODOs with no `docs/status.md` entry or issue
  - `// adw:` comments whose line ranges no longer match the upstream file
- **Docs:**
  - stray Markdown outside `docs/spec`, `docs/decisions` and `docs/status.md`
  - README sections that no longer match the build
  - `docs/status.md` ticks that the code doesn't support (for example, "harness" ticked but no
    harness exists)

### 9. Tests and stories

- Specs that query the DOM directly when a harness exists (§10 says test through the harness).
- Tautological assertions, and specs that only check that a component is created.
- Skipped tests without a reason.
- Stories missing a variant or state that the component's inputs allow. Because stories are the
  source for visual tests, every gap is a visual-coverage gap.
- Components missing a mode from the §10 matrix (light, dark, high contrast, dense, RTL,
  OpenDyslexic, `forced-colors`).

**Fix:** delete worthless specs; rewrite DOM-querying specs to use the harness. Report story and
mode gaps; adding stories changes baselines, so the maintainer schedules it.

### 10. Naming

- Anything not `Cpui<Name>` / `cpui-<name>`.
- Variables or attributes we added without the `--cpui-` / `data-cpui-` prefix.
- Renamed libadwaita CSS variables (they must match libadwaita exactly).
- One concept under several names across components (for example *row* / *item* / *entry*).

**Fix:** renames get their own mechanical PR. Public names are report-only.

### 11. Complexity and performance (report only)

- Components over ~300 lines (TS and template together); functions over ~60 lines; deep nesting.
- `effect()` used where `computed()` or `linkedSignal()` would do.
- Signals written inside `computed()`.
- `@for` without a stable `track`.
- Measuring the DOM on every change instead of with `ResizeObserver`.
- Large data components with no virtual scroll (Phase 4).
- Rust/Wasm: copies across the boundary, and modules whose decision record lacks a benchmark.

---

## Evidence before deleting

"`rg` found nothing" isn't enough. Also check:

- **Public API.** Anything exported from any `public-api.ts`, including `testing` entry points, is
  used by CommonPoint apps outside this repo. Never delete or rename it in a cleanup PR; report it.
  If the maintainer points you at the consuming repos, search them and include the results.
- **Selectors.** Search element selectors (`cpui-row`) and attribute selectors (`[cpui-button]`,
  which appear as a bare `cpui-button` attribute in templates). Search stories and harnesses too.
- **Classes and attributes set from TS.** Check `host: { class: … }`, `[class.x]`, string-built
  classes (`'cpui-button--' + kind`) and `classList`.
- **Selectors apps or the mixins rely on.** These include `data-cpui-*` attribute selectors,
  `--cpui-*` properties apps may set, and properties set by `AccentService`, `DensityService` or
  `FontService` at runtime.
- **Things used only by Storybook, Playwright or `tools/`.** These are used.
- **Icon names.** `aliases.json` entries and RTL variants can be reached only through generated
  data.
- **Rust:** `#[wasm_bindgen]` exports used from TS; `cfg` features.

List the searches you ran in the PR description.

---

## Phase 2: Approval

Stop after writing the report. The maintainer marks each item approve, reject or modify.
Answers that settle a convention go into `docs/decisions/`.

---

## Phase 3: Execute

For each PR:
1. One category, or one rule within category 4.
2. Run every check in CLAUDE.md "Commands" before and after, including the visual, text-spacing and
   a11y suites.
3. If unit coverage on code you'll touch is thin, first add characterization tests through the
   harness, in a separate commit.
4. Keep moves and renames in separate commits from logic changes.
5. Keep SPDX and provenance lines on any code you move.
6. The PR description covers what changed, why, the evidence for deletions, the metric deltas
   against the baseline, and the risks.

**Stop and report if:**
- a test fails and the cause isn't obvious (revert that item), or
- a visual baseline changes, or
- the change grows beyond the approved item.

---

## Phase 4: Lock it in

After each category, propose the rule that stops it coming back, and any CLAUDE.md line the
maintainer's decisions imply. Suggested rules:

| Problem | Rule |
|---|---|
| Unused code and deps | `knip` in CI; `noUnusedLocals`, `noUnusedParameters` |
| Duplication | `jscpd` threshold in CI (ignore `*.generated.scss`) |
| `any` and suppressions | `@typescript-eslint/no-explicit-any`; `ban-ts-comment` (`allow-with-description`); `@eslint-community/eslint-comments/require-description`; `no-non-null-assertion` |
| Legacy Angular APIs | `@angular-eslint/prefer-standalone`, `prefer-on-push-component-change-detection`, `prefer-signals`, `no-host-metadata-property` disabled (we use `host`), `no-input-rename` |
| Unhandled async | `@typescript-eslint/no-floating-promises` |
| SSR hazards | `no-restricted-globals` for `window`, `document`, `localStorage` and `matchMedia` (allow inside `afterNextRender`) |
| Physical properties | `stylelint-use-logical` (`csstools/use-logical: always`) |
| Literal colours and fonts | `color-no-hex`; `color-named: never`; `stylelint-declaration-strict-value` for `color`, `background-color`, `border-color`, `font-family` (exempt the generated files and `_typography.scss`) |
| SCSS escape hatches | `declaration-no-important`; `selector-pseudo-element-disallowed-list: ["ng-deep"]`; `at-rule-disallowed-list: ["import"]`; `max-nesting-depth: 3` |
| Missing SPDX | a CI script that fails on `rg --files-without-match 'SPDX-License-Identifier'` |
| Complexity | `complexity`, `max-lines-per-function`, `max-depth` |
| Weak tests | Stryker incremental on core services (`AccentService`, `DensityService`, CVA components) |
| Rust | `clippy::unwrap_used`, `expect_used`, `allow_attributes_without_reason`, `undocumented_unsafe_blocks` |

Check each rule against the current eslint and stylelint versions before proposing it. In
particular, `@angular-eslint/use-component-view-encapsulation` conflicts with §6.3
(`ViewEncapsulation.None`) and must stay off.

---

## Report format

```markdown
# Cleanup report — <date>

## Summary
- Findings: N (fix: a, keep: b, maintainer: c)
- Accessibility and licensing findings: N (listed first)
- Estimated net LOC change if all approved: −N
- Overlap with M5 items: <IDs>

## Accessibility and licensing
...

## <Category>
### <ID>. <Short title>
- **Where:** `projects/coreui/button/button.ts:40-72`
- **Rule:** CLAUDE.md §… / decision NNNN
- **What:** one or two sentences.
- **Evidence:** searches run and their results.
- **Proposed action:** delete / consolidate into `<canonical>` / inline / mechanical fix / maintainer decision.
- **Risk:** low / medium / high, and why. Note whether visuals, keyboard, ARIA or public API could be affected.
- **Decision:** [ ] approve  [ ] reject  [ ] modify: ___

## Needs maintainer judgment
...

## Bugs found (not fixed)
...

## Conflicts with decisions
...

## Proposed lint/CI rules and CLAUDE.md additions
...
```
