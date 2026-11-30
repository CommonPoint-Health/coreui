# 0067 – About dialog and the library's credits

Date: 2026-11-27 · Status: proposed

## Context

Phase 2a D2: `dialog.about` was excluded in Phase 1. The icons (CC BY-SA 3.0, decision 0006) and
the GNOME translations (decision 0050) need credit, and apps need one place to show credits and
licences. The spec left the choice between a component and a Phase 3 recipe to the plan. Design:
the Phase 2a `about-dialog` mockup (decision 0053), whose licence names are placeholders for
NOTICE.

## Decision

- **A component**, `CpuiAboutDialog` (`cpui-about-dialog`) in the `dialog` entry point, as the
  mockup draws it: `CpuiDialog` (360 px, sheet class `about`) holding a toast overlay and a
  navigation view with four pages, each a toolbar view with a header bar and an
  `cpui-preferences-page`. A recipe would make every app rebuild the pages and copy the library's
  credits.
- **Kept from libadwaita:** application icon, name, developer, version (a button that copies it
  and shows "Copied to clipboard", through CDK `Clipboard`), website, extra links, support and
  issue links, developers / designers / artists / documenters / translator credits, credit
  sections, copyright, licence type (libadwaita's SPDX list, with its warranty sentence and
  link), custom licence text, legal sections, acknowledgement sections. "Name <email>" and
  "Name https://…" entries become link rows, as in `add_credits_section`.
- **Dropped:** release notes ("What's New"), the Details page and comments, troubleshooting and
  debug info, other apps (not web concerns, or nothing asked for them). The main page's title does
  not fade in on scroll.
- **Section names follow the mockup**: "Developers", "Translators" (and "Designers", "Artists",
  "Documenters" in the same form) rather than libadwaita's "Code by" / "Translated by"; app credit
  sections come before the translators. The app icon is 96 px (the mockup), not 128 px; an icon
  name draws the mockup's accent tile, `applicationIconSrc` an image.
- **The library's credits are data:** `CPUI_LIBRARY_CREDITS` (`dialog/library-credits.ts`): the
  library's name, licence and copyright, one `works` entry per NOTICE section (name and SPDX
  licence), the GNOME translation teams and the acknowledgements. The about dialog adds them to
  its pages by default (`libraryCredits`). `tools/notice.test.mjs` fails when NOTICE and the data
  disagree, so the mockup's placeholder licences never ship.
- **Keys:** Escape on a page goes back (CpuiNavigationView `pop-on-escape`) with focus on the row
  that opened it; Escape on the main page closes the dialog. Back buttons and the close button
  come from the navigation page and dialog header bar contexts.

## Consequences

- The `dialog.about` row leaves the inventory's Excluded list (done with decision 0053).
- A change to NOTICE needs the same change in `library-credits.ts`.
