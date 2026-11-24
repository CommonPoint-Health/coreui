# 0085 – Roadmap after Phase 1: Phases 2a, 2b, 3, 4 and 5

Date: 2026-11-23 · Status: accepted (maintainer)

## Context

The plan had two phases: Phase 1 (Adwaita for Angular) and Phase 2 (Terra for Angular). Charts
were "later". Phase 1 ends with M6. Before building clinical components on top of it, the
maintainer wants the general toolkit complete, polished and documented.

## Decision

Phase 2 is pushed back. The roadmap is now (details in `docs/spec/roadmap.md`):

1. **Phase 2a – Web framework parity, bug fixes and QoL** (`phase-2a-parity-and-qol.md`):
   skeleton loader, a parity review against other web frameworks, a bug and quality sweep.
2. **Phase 2b – Icon refinement** (`phase-2b-icon-refinement.md`): compare our icon rendering
   with GNOME's Icon Library.
3. **Phase 3 – Documentation** (`phase-3-documentation.md`): Storybook as the user-facing docs.
4. **Phase 4 – Clinical UI** (`phase-4-clinical-ui.md`), the former Phase 2: re-review
   `terra-mapping.md`; replace with Adwaita widgets first, fold missing behaviour into the
   Adwaita widget or adapt it into a separate clinical widget (decided case by case), port Terra
   only where Adwaita has no answer. Terra's themes stay dropped.
5. **Phase 5 – Graphing and charts** (`phase-5-charts.md`): port carbon-graphs with GNOME Graphs
   as the style and UX reference. Charts are no longer "later".

Phases 2a, 2b, 4 and 5 open with a review whose findings the maintainer accepts before building.

## Consequences

- CLAUDE.md §1, §2, §4, §11, the README and `status.md` describe the new phases.
- Reference sources added: `docs/` (Angular Material, Bootstrap, Yeti), `icon-library-master/`,
  `Graphs-main/`.
- `terra-mapping.md` is Phase 4's starting draft. It gains an Adapt disposition next to
  "fold in"; which one applies is decided per component.
