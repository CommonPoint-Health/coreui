# Roadmap

Set by the maintainer on 2026-11-23 (decision 0046). This replaces the two-phase plan. The old
Phase 2 ("Terra for Angular") is not cancelled: it is now **Phase 4 – Clinical UI**, and it waits
until Phases 2a, 2b and 3 are done.

| Phase | Name | Spec | Starts after |
|---|---|---|---|
| 1 | Adwaita for Angular (M0–M6) | `widget-inventory.md`, `phase-1-cleanup.md`, `phase-1-gap-closure.md` | – |
| 2a | Web framework parity, bug fixes and QoL | `phase-2a-parity-and-qol.md` | Phase 1 (M6) |
| 2b | Icon refinement | `phase-2b-icon-refinement.md` | Phase 1; can run beside 2a |
| 3 | Documentation | `phase-3-documentation.md` | 2a and 2b |
| 4 | Clinical UI (was Phase 2) | `phase-4-clinical-ui.md`, `terra-mapping.md` | 3 |
| 5 | Graphing and charts | `phase-5-charts.md` | 4 |

Why this order: the clinical components are built only from the general widgets, so those
widgets should be complete, fixed and documented first. Phase 3 then sets the documentation
standard that every Phase 4 and 5 component is held to from its first commit.

## How each phase runs

Phases 2a, 2b, 4 and 5 open with a **review** that answers the questions in their spec. The
findings are written into the spec under "Findings" and go to the maintainer. Building starts
only after the maintainer accepts them (as M6 did on 2026-11-15). Each phase then gets its own
section in `status.md`; new components get an inventory row and a plan comment before they are
built.

Everything in CLAUDE.md still applies to every phase: Platform-First Order (§5.1), the
definition of done (§11) and the "Don't" list (§12).

## Reference sources added for these phases

All under `CPUI_REFERENCE_DIR`, read-only (CLAUDE.md §1):

| Folder | Phase | Use it for |
|---|---|---|
| `docs/angular-material/`, `docs/bootstrap/`, `docs/yeti/` | 2a, 3 | what a web framework is expected to offer (2a review); how good component documentation is structured (3) |
| `icon-library-master/` | 2b | how GNOME's Icon Library (gtk-rs) looks up, sizes, recolours and exports symbolic icons |
| `Graphs-main/` | 5 | GNOME Circle's Graphs app: Adwaita figure styles (`data/styles/adwaita*.mplstyle`), plot interaction and export |
| `carbon-graphs-main/` | 5 | Cerner's charting library: chart types, API shape, a11y, locales |
