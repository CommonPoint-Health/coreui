# GTK reference screenshots

A Fedora (rawhide) container that builds GTK and libadwaita **from the
`reference/` trees** and runs GTK's widget factory and libadwaita's demo on
the Broadway backend. Playwright screenshots them into
`e2e/gtk-reference/screens/`. Podman only.

```bash
npm run gtk-reference:build     # image + build into the volume adw-gtk-reference-build (once)
npm run gtk-reference:capture   # screens for every app × mode
```

- Sources are mounted read-only. Build output lives in the named volume, so
  GTK and libadwaita are built once. Re-run `build` when `reference/` changes
  (meson rebuilds only what changed).
- Modes use libadwaita's debug variables: `light`, `dark`, `hc`, `hc-dark`,
  `accent-teal` (`ADW_DEBUG_COLOR_SCHEME`, `ADW_DEBUG_HIGH_CONTRAST`,
  `ADW_DEBUG_ACCENT_COLOR`).
- Fonts (Adwaita Sans / Mono) and the Adwaita icon theme come from
  `reference/`, the same ones the web library bundles. GTK animations and
  cursor blinking are off for stable captures.
- The widget factory is a plain GTK app. `adw-preload.c` (LD_PRELOAD) calls
  `adw_init()` at startup so it renders with libadwaita's stylesheet rather
  than GTK's Default theme.
- Needs roughly 6 GB free in the Podman machine (image with build
  dependencies, plus the GTK and libadwaita builds). Check with
  `podman machine ssh df -h /`. To enlarge it: `podman machine stop`, then
  `podman machine set --disk-size 40`, then `podman machine start`.
