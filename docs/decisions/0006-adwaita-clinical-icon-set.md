# 0006 – Adwaita Clinical icon set replaces the upstream icon sources

Date: 2026-11-14 · Status: accepted (maintainer) · Supersedes the source and
rendering-rule parts of [0004](0004-icon-font.md)

## Decision

The icon font is built from one source: the maintainer's **Adwaita Clinical
icon set** in `icons/` (1,189 symbolic SVGs). It holds a normalised set of
Adwaita-style icons and the Cerner/Terra icons redrawn in that style (fax,
outside records, medications, vial, results, timers, beds…). It replaces the
Adwaita icon theme and GTK's and libadwaita's internal widget icons as inputs.
`adwaita-icon-theme-master/` is no longer needed.

- Delivery stays an icon font (`tools/build-icon-font.mjs`). AdwIcon's API, the
  layered glyphs, forced-colors handling and RTL switching are unchanged
  (0004). Inline SVG was considered and rejected.
- `icons/*.svg` holds the 16×16 icons. `icons/32x32/` holds icons drawn only for
  32 px (`bed-requested`, `discharge-due-soon`, `pharmacy-verification`).
  Names must be unique across both folders.
- The SVGs are generated outside this repository (by the maintainer's
  `build_clinical_icons.py`). Change them there and copy them in; don't
  hand-edit them here.
- The codepoint manifest was reset for this switch, since nothing consumes the
  codepoints yet. From now on they stay stable, as 0004 describes.

## Upstream names: aliases

Ported widgets keep the icon names their C/.ui sources use. `icons/aliases.json`
maps each of those names to an icon in the set. The build emits aliases into
`IconName` with their target's glyphs (no extra codepoints) and exports
`ICON_ALIASES`. The build fails if a target is missing or an alias shadows a
real icon.

How the table was seeded: every icon name referenced in
`libadwaita-main/src` and `gtk-main/gtk` that the set lacks,
limited to widgets in the inventory. Each mapping was checked by eye against
the upstream SVG where one exists. Examples: `adw-expander-arrow-symbolic` →
`pan-up-symbolic` (upstream draws an up chevron and rotates it in CSS);
`adw-entry-edit-symbolic` → `pencil-symbolic`; `view-conceal-symbolic` →
`eye-crossed-symbolic`.

RTL: the set has no RTL glyphs for `go-previous`/`go-next`/`pan-start`/`pan-end`
or undo/redo. Aliases give them GTK's mirrored pairs (`go-previous-rtl-symbolic`
→ `go-next-symbolic`, and so on).

Left out on purpose, because their widgets are excluded or not in the
inventory: window controls (`window-minimize`/`maximize`/`restore`), the file
chooser and places sidebar (`folder-*`, `user-home`, `user-desktop`), the emoji
chooser (`emoji-*`), the shortcuts window (`gesture-*`), the volume and lock
buttons, the font chooser, and the inspector and adaptive preview
(`adw-adaptive-preview`, `adw-rotate-*`, `adw-screenshot`, `adw-sidebar`). Add
an alias when a widget that needs one is ported.

## Rendering rules (changed from 0004)

The set is authored for browsers: foreground paint is `currentColor`, and the
GTK classes only label the colour role of a part. Every classed element in the
set agrees with its paint attributes. But 290 stroked elements carry no
`*-stroke` class, and some carry no class at all. Under GTK's class-only rule
(`gtksvgparser.c`) those draw nothing.

- **Paint comes from the SVG attributes (or `style`)**, as in a browser. A GTK
  role class (`success|warning|error|accent|foreground` with `-fill`/`-stroke`,
  or a bare role for fills) decides the role of a painted part. Without a
  class, `currentColor` is foreground, and the four GNOME colours the set uses
  (`#26a269`, `#e5a50a`, `#c01c28`, `#3584e4`) map to success, warning, error
  and accent. Any other literal colour is drawn as foreground and reported.
  Today that is only `sound-no-symbolic`'s `rgb(145,65,172)`.
- **Strokes keep their authored width, caps and joins.** GTK forces 2 px round
  strokes; the set's 1, 1.5, 2 and 3 px hierarchy is deliberate.
- `accent` / `accent-fill` / `accent-stroke` are recognised (`libadwaita-symbolic`,
  `signature-symbolic`).

## Geometry fixes found during the switch

These affected the old font too:

- Skia's stroker uses device-pixel tolerance. At 16 user units, a small circle
  came out as four rough quadratics (a rounded square) and could lose its inner
  edge. Strokes are now expanded at glyph resolution (`precision` =
  font units per user unit).
- Conics are halved until they span 45° or less before conversion to cubics, so
  a single 180° arc conic can no longer collapse.
- When a Skia path op or `makeAsWinding()` fails, the build retries on
  simplified paths. A union that still fails keeps both outlines (nonzero
  winding). Before this, such icons came out empty.

## Verification

Every icon was rendered in Chromium twice, once as its SVG and once as its
glyph layers, and compared at 64 px. The outliers were checked as overlays.
After the fixes no icon differs by shape. What remains is anti-aliasing at
stroke edges, plus one sub-pixel sliver at a self-intersection in
`rocket-symbolic` that can't be seen at 16 px.

`large-brush-symbolic` uses an Inkscape power-stroke `<mask>`. The mask is
ignored, and the glyph still matches the SVG.

## Provenance and licence

The Cerner/Terra-derived icons are redrawn from Terra's icon set
(terra-icon, Apache-2.0, credited in NOTICE). They are licensed with the rest
of the set (below). This reverses the earlier "Cerner/Terra icons are out of
scope" decision (CLAUDE.md §2, §8, §12), at the maintainer's direction.

**Open item:** the provenance and licence of the Adwaita-style part of the set.
It may be redrawn from adwaita-icon-theme (LGPL-3.0 / CC-BY-SA-3.0) or from
GNOME's Icon Development Kit / icon-library icons. NOTICE must name the right
source; the maintainer is to confirm.

**Evidence (2026-11-24), for the maintainer to confirm.** The Adwaita-style part
comes from GNOME's Icon Development Kit, as bundled in the `icon-library-master/`
snapshot (`data/resources/icon-dev-kit/`, fetched by its `update-icons.py` from
`gitlab.gnome.org/Teams/Design/icon-development-kit`):

- 1,104 of the set's 1,228 file names are in that folder (1,105 icons).
- The files differ byte for byte but keep the kit's structure: the same element
  IDs and attributes (`defs1` with `foreground foreground-fill`, `wheelchair`,
  `fill-opacity="0.698039"` in `accessibility-symbolic`), with the kit's
  `gpa:` (Grappa) attributes removed and paint set to `currentColor`.
- Icon Library shows the licence of these icons as "Creative Commons Zero v1.0
  Universal" (`src/widgets/export.rs`, the non-system branch). The app's own
  code is GPL-3.0-or-later; that does not cover the icons.
- The other 124 names (the 32-px-only icons included) are in neither the kit, nor
  GTK's or libadwaita's icon folders. They are the clinical icons, some redrawn from
  Terra's `terra-icon` (`pager`, `bed-*`, `discharge-*`, `medication*`,
  `result*`, `treemap` have Terra counterparts), plus generic ones drawn for the
  set (medical specialties, `call-*`, `presence-*`, `navigate-up`,
  `link-broken`, `timer-*`…).

**Licence (maintainer, 2026-11-24).** The Adwaita icons the set is derived from
are licensed under **CC-BY-SA-3.0**. Icon Library's in-app "CC0" label is not
relied on. Consequences, written into NOTICE:

- The set is an adaptation, so ShareAlike applies: the icon SVGs and the icon
  font are distributed under CC-BY-SA-3.0, not LGPL-3.0-or-later. This is the one
  exception to "LGPL-3.0-or-later for the whole project" (CLAUDE.md §2, §3).
- The 124 icons drawn for the set, the icons redrawn from Terra included, are
  released under the same licence (maintainer, 2026-11-24), so the set and the
  font have one licence. Terra keeps its credit and NOTICE text in NOTICE as the
  design source; no Terra icon file is in the set.
- Attribution: GNOME Project and the Adwaita icon contributors, with the licence
  URI and a note of the changes (CC-BY-SA-3.0 §4).
- Code stays LGPL-3.0-or-later: `tools/build-icon-font.mjs`, `AdwIcon`, and the
  generated name / codepoint tables (`icons.generated.ts`, `icons.manifest.json`),
  which hold names and numbers, not artwork.

The font's `name` table carries the same: copyright record with the GNOME
attribution, licence CC-BY-SA-3.0 and its URL (`tools/build-icon-font.mjs`,
rebuilt 2026-11-24).
