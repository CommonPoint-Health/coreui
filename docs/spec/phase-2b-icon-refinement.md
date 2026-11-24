# Phase 2b – Icon refinement

Scoped by the maintainer on 2026-11-23 (decision 0085). Starts when Phase 1 (M6) is done and may
run beside Phase 2a. Status: **draft**, review first.

## Question

Does the icon set need changes to render better? Compare our icons and how we draw them
(`icons/`, `tools/build-icon-font.mjs`, `AdwIcon`, decisions 0004 and 0006) with how GNOME's
Icon Library draws the same kind of icons (`icon-library-master/`, gtk-rs).

## What to read in the Icon Library

- `src/widgets/icons/icon.rs` and the grid `.ui`: icons looked up through `gtk::IconTheme`
  at a fixed pixel size (32 px in the grid) and the widget's scale factor.
- `src/models/icon.rs`: `IconPaintable`, `snapshot_symbolic` with the foreground, success,
  warning and error colours, export to PNG at 48 px through a GL renderer and to SVG.
- `update-icons.py` and `data/`: how the icon list and categories are produced.

GTK draws each symbolic SVG for one size and one scale factor. We draw a font through the
browser's text rasteriser. The review is about whatever that difference costs.

## Review checklist

1. **Source SVGs.** 16 × 16 view box, shapes on whole and half pixels, filled paths rather than
   strokes, no transforms or clip paths the font build flattens badly. Same checks for the
   `icons/32x32/` set.
2. **Font metrics.** Units per em against the 16 px grid (pixel-aligned at 16, 24, 32 and 48 px),
   baseline and vertical centring in buttons and rows, side bearings.
3. **Rendering side by side.** A Storybook page that shows each icon as our glyph and as the
   source SVG (`<img>`) at 16, 24, 32 and 48 px, at 1×, 1.25×, 1.5× and 2× device pixel ratio,
   in light, dark and high contrast. Note blur, lost detail, misregistered colour layers and
   weight differences. Keep the page; it becomes the icon gallery's QA view in Phase 3.
4. **Recolouring.** Our layered glyphs against GTK's success / warning / error classes; forced
   colours.
5. **Browser settings.** Antialiasing and smoothing properties, subpixel positioning, `will-change`
   or transforms that cause blurry glyphs during motion.

## Possible outcomes

- Fixes to the font build (metrics, hinting, outline conversion).
- Fixes to the SVGs. These are made in the maintainer's generator (`build_clinical_icons.py`,
  outside this repository) and copied in; never hand-edit `icons/` here (decision 0006).
- If the font cannot match GTK's quality at small sizes, list the alternatives (for example an
  SVG sprite) with their trade-offs. Decision 0006 rejected inline SVG, so changing the delivery
  format needs the maintainer.

## Findings

Not reviewed yet.
