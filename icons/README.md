# Adwaita Clinical icons

The library's only icon source (decision `docs/decisions/0006-adwaita-clinical-icon-set.md`). `npm run icons` builds it into the icon font with `tools/build-icon-font.mjs`.

- 1,189 symbolic SVGs: the normalised Adwaita-style icons plus the clinical set. The clinical set is the remaining Cerner icons converted, plus new fax, outside-records, medications and vial icons (85 files; `MultipleResultsCorner` is CSS, see below). 16×16 icons sit here; 32-px-only icons are in `32x32/`.
- `aliases.json` maps the upstream GTK / libadwaita icon names that ported widgets use to icons in this set.
- The SVGs are generated outside this repository by `build_clinical_icons.py` (per-icon spec: `icon-review/PROPOSAL.md`), and so are the normalised Adwaita-style icons (`adw-normalized-icons/`). Edit the script and rerun it, then copy the output here, rather than editing these files.

- Each icon is 16×16 with round caps on the pixel grid. Stroke hierarchy: **2 px** for the primary silhouette, **1.5 px** for badges and for secondary details that need breathing room (glyphs inside containers, calendar headers, dividers, globe lines), and **1 px** for very small internal details (hourglass glass, connector links). Details stop at the inner edge of the outline instead of running under it. The goal is to stay recognisable at 16 px, not to pack in detail.
- Foreground paint is `currentColor`. Status badges carry a plain GNOME colour in the attribute, so every renderer (browsers, Quick Look, librsvg, cairosvg) draws them. They also carry a GTK-style class (`success-stroke`, `warning-stroke`, `error-stroke`, `*-fill`) so the framework can recolour them. `../adw-normalized-icons/` uses the same classes. `var()` is deliberately kept out of attributes, because many renderers drop a paint that uses it.

  ```css
  .success-stroke { stroke: var(--icon-success, #26a269); }  .success-fill { fill: var(--icon-success, #26a269); }
  .warning-stroke { stroke: var(--icon-warning, #e5a50a); }  .warning-fill { fill: var(--icon-warning, #e5a50a); }
  .error-stroke   { stroke: var(--icon-error,   #c01c28); }  .error-fill   { fill: var(--icon-error,   #c01c28); }
  .accent-stroke  { stroke: var(--icon-accent,  #3584e4); }  .accent-fill  { fill: var(--icon-accent,  #3584e4); }
  ```
- Use the icons inline (for example, as an Angular component that injects the SVG) to get `currentColor` and the role variables. In CSS `mask-image`, the whole icon renders in a single colour. That still works, because no state depends on colour alone.
- `MultipleResultsCorner` is not an icon. Draw it with CSS, for example: `.cell--multiple::after { content: ""; position: absolute; top: 0; right: 0; border: 6px solid transparent; border-top-color: currentColor; border-right-color: currentColor; }`

## 32 px icons

`discharge-due-soon`, `bed-requested` and `pharmacy-verification` exist only at 32 px, in `32x32/`. Their stopwatch "due" badge needs the room. They use a 3 px outline centred on half pixels and a 2 px badge centred on whole pixels, so straight edges land on the pixel grid. Use them in 32 px slots; there is no 16 px version.
