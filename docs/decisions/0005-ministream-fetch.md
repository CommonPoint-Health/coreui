# 0005 – Fetch ministream for the GTK reference build

Date: 2026-11-14 · Status: superseded by [0084](0084-remove-gtk-reference.md) (the GTK reference build was removed)

libadwaita `main` depends on **ministream**, pinned in
`libadwaita-main/subprojects/ministream.wrap` (tag `0.99.1`,
`https://gitlab.gnome.org/GNOME/ministream.git`). It is not among the upstream trees and
Fedora rawhide does not package it.

CLAUDE.md §1 says to stop rather than fetch a missing source. The maintainer
chose to fetch it instead:

- `containers/gtk-reference/build.sh` reads the URL and revision from the
  wrap file, so it always fetches exactly what libadwaita pins and nothing
  else. It clones into the build volume, never into the upstream trees.
- It is built with libadwaita's own options (`introspection=disabled`,
  `as-compare=disabled`, `tests=false`, static) and installed into the build
  prefix. The vendored install profile is left out because ministream is
  installed rather than built as a subproject.
- It is only a build input for the reference screenshots. Nothing from it
  ends up in the web library.

If ministream is later added to the upstream trees, mount it read-only instead
and drop the clone.
