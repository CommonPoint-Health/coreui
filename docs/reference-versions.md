# Reference source versions

The upstream trees in `reference/` are branch snapshots, not releases.
Record a commit hash next to each when you have one (the downloads have no
`.git`), and update this file whenever a tree is replaced.

| Tree | Branch | Snapshot | Commit |
|---|---|---|---|
| `reference/libadwaita-main/` | main | 2026-11-14 | TBD |
| `reference/gtk-main/` | main | 2026-11-14 | TBD |
| `reference/adwaita-icon-theme-master/` | master | 2026-11-14 | TBD |
| `reference/adwaita-fonts-main/` | main | 2026-11-14 | TBD |
| `reference/opendyslexic-0/` | – | 2026-11-14 | TBD (version unknown) |
| `reference/terra-core-main/` | main | 2026-11-14 | TBD |
| `reference/terra-framework-main/` | main | 2026-11-14 | TBD |
| `reference/terra-clinical-main/` | main | 2026-11-14 | TBD |
| `reference/carbon-graphs-main/` | main | 2026-11-14 | TBD (not used yet) |

The GTK reference container (`containers/gtk-reference/`) builds GTK and
libadwaita from these exact trees, so screenshots always match the stylesheet
being ported.
