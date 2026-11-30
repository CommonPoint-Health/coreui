# 0050 – Seed translations from libadwaita's and GTK's catalogues

Date: 2026-11-24 · Status: accepted (maintainer)

## Context

CLAUDE.md §9 seeds the translation catalogue from Terra's `translations/*.json` where a
string matches (decision 0009). Terra has 324 English strings, and only 11 of our 166
messages mean the same thing as one of them. The rest are libadwaita's and GTK's own
words (colour names, key names, the tab overview, toast announcements), because the
widgets keep upstream text. libadwaita and GTK ship gettext catalogues (`po/*.po`) that
already translate those exact strings into every Terra language. GTK has Arabic;
libadwaita does not.

The catalogues are LGPL-2.1-or-later, like the code we port (each file says it is
"distributed under the same license as the … package"), so their text can be used under
LGPL-3.0-or-later.

## Decision

The maintainer accepted seeding from libadwaita and GTK on 2026-11-24.

**Seed map.** `tools/i18n-gnome-seeds.json` maps a library ID to one gettext entry:
`{ "project": "libadwaita-main" | "gtk-main", "msgctxt"?: "…", "msgid": "…" }`. Seeds
are explicit, as for Terra, because the same English word means different things
upstream. Two choices of note:
- GTK's "System" (the about dialog's system information page) does not seed our
  "System" (follow the system setting).
- The shortcut label's "Disabled" seeds from GTK's `Accelerator` context, not from
  Terra's date picker, whose "Disabled" is a control state.

Key names use GTK's `keyboard label` context. Colour names use `Color name`. Accent
names use libadwaita's inspector page. Otherwise libadwaita is preferred over GTK.
`npm run i18n` lists candidates for unmapped messages.

**Reading an entry.** `tools/i18n-po.mjs` parses the `.po` files. An entry is used only
if it is not fuzzy, not plural and not empty. Mnemonic underscores are removed when the
English has one. printf conversions (`%s`, `%d`, `%u`, positional `%2$s`) become our
placeholders in source order; if the counts do not match, the entry is skipped. `%%` and
the `% %` typo some catalogues carry both read as `%`, as glibc prints them.

**Locales.** Each locale uses the catalogue for the same language and region, else the
bare language: `fi-FI` → `fi`, `es-US` → `es`, `nl-BE` → `nl`. `pt` does not borrow
`pt_BR`. English variants use only their own region (`en_GB`, `en_CA`); GNOME's `en` is
not a translation.

**Order.** A reviewed or final target is kept. Otherwise the Terra seed wins, then the
GNOME seed. A `translated` target always follows its seed; to change one on purpose,
mark it `reviewed`. `npm run i18n:check` fails when a seed is missing or changed, and
when a GNOME seed's English differs from our message. Without `CPUI_REFERENCE_DIR`, the
seeds cannot be read and the catalogue is kept as it is, as before.

## Consequences

- 128 of 166 messages are translated in most locales. Arabic has 35 (from GTK only);
  `en-CA` has 15 and `en-AU` 11.
- The other 38 are our own strings (density, OpenDyslexic, resize handles, carousel
  roles…). They stay `initial`, marked for translation.
- NOTICE credits the GNOME translation teams under the libadwaita and GTK entries.
- Nothing is machine-translated; decision 0009 otherwise stands.
