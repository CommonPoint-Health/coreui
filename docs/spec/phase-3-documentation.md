# Phase 3 – Documentation

Scoped by the maintainer on 2026-11-23 (decision 0046). Starts when Phases 2a and 2b are done.
Status: **draft**.

## Goal

Storybook is used today mostly for automated tests (visual baselines, a11y, interaction). In
Phase 3 it becomes the toolkit's user-facing documentation site: good enough for an app
developer who has never seen the code, and the main example of how the toolkit is meant to be
used.

Models: the sample documentation in `reference/docs/` (Angular Material, Bootstrap, Yeti). Use
them for structure, depth and tone; never copy their text.

## Use all of Storybook

- **Docs pages** for every component: autodocs plus a hand-written MDX page where the component
  needs more than its stories can say.
- **API tables** generated from the source: signal inputs, outputs, models, content slots, CSS
  hooks (the Adwaita class names) and harness methods, each with a description. Pick the source
  (Compodoc or our own extraction from the TypeScript) in a decision.
- **Controls** that cover every input, with sensible defaults and ranges.
- **Live source** on every example (`Canvas` with code shown), copyable.
- **Toolbar globals** for colour scheme, contrast, accent, density, font (OpenDyslexic), RTL and
  locale, so a reader can see any component in any mode.
- **Adaptive preview** for breakpoints (`.storybook/adaptive-preview.ts`).
- **Interaction stories** (`play`) shown in the Interactions panel as runnable examples, not
  only as tests.
- **Accessibility panel** on every page.
- **Tags** to keep test-only stories (baseline grids, edge cases) out of the docs sidebar and
  search, and to mark status (stable, experimental, deprecated).
- **Sidebar order and search** that follow how a reader looks for things, not the folder layout.

## Page template (each component)

1. What it is, in one or two sentences, with the main example.
2. When to use it and when to use something else (in the spirit of the GNOME HIG).
3. Anatomy.
4. Examples: every variant and state, each with code.
5. API: inputs, outputs, slots, CSS hooks, harness.
6. Accessibility: keyboard table, roles and states, what the app must still do (labels, live
   regions).
7. Theming, density, RTL and i18n notes.
8. Related components and recipes.

## Guides

Getting started (install, entry points, fonts, icon font); theming and accent; density;
typography; icons (searchable gallery with names, aliases and copy buttons);
layout and adaptive design; forms and validation; i18n and RTL; accessibility; the
Platform-First Order and what it means for apps; recipes for every "Composed" and "Platform"
item from the 2a review.

Recipes moved from Phase 2a domain B (maintainer, 2026-11-27), each a guide page with a working
story, built only from existing components:
- every "Composed" row in `phase-2a-parity-and-qol.md`: stepper / wizard, standalone tree (add a
  "hide headers" option to the column view only if the recipe needs it), close button, input
  group / affix, password strength, inline alert, empty and error states, navbar collapse and
  Priority+ overflow, stretched link / clickable card, avatar stack / status dot, labelled
  divider, app shell;
- skeleton compositions (Domain A, decision 0058): skeleton rows in a boxed list, a skeleton card;
- the file drop zone's upload list (decision 0062), now a story, promoted to a recipe page.

## Done when

- Every component page follows the template; no component without a docs page.
- The §11 definition of done gains a box: "docs page complete (Phase 3 template)". From Phase 4
  on, every new component ships with its docs page.
- The built Storybook works offline as a static site. Whether and where it is hosted is the
  maintainer's call (CLAUDE.md §12: nothing is published to a registry).
