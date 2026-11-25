# 0009 – Translation catalogue: XLIFF 2.0 per locale, kept by a tooling script

Date: 2026-11-14 · Status: accepted

## Context

CLAUDE.md §9: library strings use `$localize` with stable `@@adw.*` IDs,
in Terra's 19 locales, seeded from Terra's `translations/*.json` where a
string matches and marked for translation otherwise.

`ng extract-i18n` only runs on an application target, so the library cannot
extract its own messages. Extracting through the Storybook app would mean
adding an application build just for that, and would pull in story-only
strings. Angular's `localize-extract` works on built JavaScript, which needs
a full `ng build` first and loses the link to source files.

## Decision

**Format.** XLIFF 2.0, the format Angular reads natively, in
`projects/adwaita-clinical/i18n/`:

- `messages.xlf` – the source messages (en-US), no targets.
- `messages.<locale>.xlf` – one per Terra locale.

XLIFF 2.0 has a per-segment `state`, which is how "needs translation" is
marked:

| `state` | Meaning |
|---|---|
| `initial` | Needs translation. No `<target>`, so Angular (and Storybook) show the English source and Angular warns about the missing target. |
| `translated` | Seeded from Terra, or translated by a person. |
| `reviewed`, `final` | Set by translators. `final` also marks the source locales `en` and `en-US`, whose target is the source text. |

Nothing is machine-translated. English variants (`en-AU`, `en-CA`, `en-GB`)
are not copied from the source; they stay `initial` unless Terra has them.

**Extraction.** `tools/i18n.mjs` reads the TypeScript sources with the
TypeScript compiler API and collects every `$localize` tagged template
(specs, stories and harnesses excluded), parsing the
`:meaning|description@@id:` block and `${…}:NAME:` placeholders the way
`$localize` does. Every message must have an `@@adw.` ID. Angular `i18n`
template attributes are rejected: the script cannot read them, so library
templates take their strings from `$localize` in the component class.

- `npm run i18n` (`extract`): rewrites the catalogue. New messages are added
  as `initial` (or seeded from Terra), a message whose English text changed is
  reset to `initial`, removed messages are dropped, and every other
  translation is kept as it is.
- `npm run i18n:check` (`check`), also run by `npm run test:tools`: fails
  when an ID in the source is missing from any catalogue file, an entry is
  orphaned, the English source differs from the code, a locale file is
  missing, a state and its target disagree, placeholders differ, a Terra seed
  is not applied or was changed while still `translated`, or a file is not in
  the form `extract` writes. Each locale file is also parsed with Angular's own
  `Xliff2TranslationParser`, so an app's build will read it.

**Terra seeds.** `tools/i18n-terra-seeds.json` maps a library ID to a Terra
package and key. Seeds are explicit rather than matched by English text,
because the same English word can mean different things (Terra's "Clear" in
the search field is a verb on a button; elsewhere it could be an adjective).
`npm run i18n` lists Terra strings with the same English text for messages
that have no seed, as candidates. Terra strings with ICU placeholders
(`{name}`) are not seeded yet. When the upstream trees are absent
(`AC_REFERENCE_DIR` unset; they are not committed) seeding and the seed comparison are skipped; everything else is
still checked.

**GNOME seeds** (added 2026-11-24, decision 0050): after Terra, messages are
seeded from libadwaita's and GTK's gettext catalogues through
`tools/i18n-gnome-seeds.json`; English variants may now be filled from
GNOME's `en_GB` / `en_CA`.

To change a seeded translation on purpose, set its state to
`reviewed`; the check then leaves it alone.

**Shipping.** `ng-package.json` copies `i18n/*.xlf` into the built package.
An app that localises merges these units into its own catalogue (its
`ng extract-i18n` already finds the library's messages in the bundle, under
the same IDs) or lists them as additional translation files for its locales.

**Storybook.** `.storybook/preview.ts` bundles the catalogues as text and
calls `loadTranslations()` for the locale named in the iframe URL's
`globals` before any story module loads. The library reads some strings
once, at module load, so a locale change from the toolbar reloads the
preview iframe with the new locale in its URL.

## Consequences

- Adding a string: write it with `$localize` and an `@@adw.*` ID, run
  `npm run i18n`, commit the catalogue. If Terra has the same string, add it
  to the seed map first.
- Translators work on the `initial` units in each `messages.<locale>.xlf`.
