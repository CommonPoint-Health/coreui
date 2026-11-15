# GTK reference screenshots

A Fedora (rawhide) container that builds GTK and libadwaita **from the
local upstream source trees** and runs GTK's widget factory and libadwaita's demo on
the Broadway backend. Playwright screenshots them into
`e2e/gtk-reference/screens/`. Podman only.

The upstream trees are not in the repository. Point `AC_REFERENCE_DIR` at the
folder that holds `gtk-main/`, `libadwaita-main/` and `adwaita-fonts-main/`:

```bash
export AC_REFERENCE_DIR=/path/to/upstream-sources
npm run gtk-reference:build     # image + build into the volume adw-gtk-reference-build (once)
npm run gtk-reference:capture   # screens for every app × mode
npm run gtk-reference:capture -- adwaita-demo   # one app only
```

- Sources are mounted read-only. Build output lives in the named volume, so
  GTK and libadwaita are built once. Re-run `build` when the upstream trees change
  (meson rebuilds only what changed).
- Modes use libadwaita's debug variables: `light`, `dark`, `hc`, `hc-dark`,
  `accent-teal` (`ADW_DEBUG_COLOR_SCHEME`, `ADW_DEBUG_HIGH_CONTRAST`,
  `ADW_DEBUG_ACCENT_COLOR`).
- Fonts (Adwaita Sans / Mono) come from the upstream `adwaita-fonts-main/`. The icons are the
  library's own set in `icons/` (decision 0006), installed by `run.sh` as an
  icon theme named Adwaita, with the `aliases.json` names as links, so GTK
  draws the same icons the web library bundles. GTK animations and cursor
  blinking are off for stable captures.
- Per-widget scenes (`SCENES` in `capture.mjs`): after an app's first screen,
  a hover on a fixed point (for a tooltip), or an optional wheel scroll and a
  click on a fixed point that opens a page (the libadwaita demo's sidebar), saved
  as `<app>-<scene>-<mode>.png`. Broadway draws on a canvas, so the clicks are
  coordinates; re-check them when the upstream trees change.
- The widget factory is a plain GTK app. `adw-preload.c` (LD_PRELOAD) calls
  `adw_init()` at startup so it renders with libadwaita's stylesheet rather
  than GTK's Default theme.
- Needs roughly 6 GB free in the Podman machine (image with build
  dependencies, plus the GTK and libadwaita builds). Check with
  `podman machine ssh df -h /`. To enlarge it: `podman machine stop`, then
  `podman machine set --disk-size 40`, then `podman machine start`.
