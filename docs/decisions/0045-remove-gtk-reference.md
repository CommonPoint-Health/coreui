# 0045 – Remove the GTK reference screenshots

Date: 2026-11-23 · Status: accepted (maintainer)

## Context

Since M0, `containers/gtk-reference/` built GTK and libadwaita from the upstream trees in a Fedora
rawhide image, ran the widget factory and the libadwaita demo on the Broadway backend, and
captured them with Playwright. `e2e/gtk-reference/` placed our stories next to those screens, to
be reviewed by eye.

A gap review before closing Phase 1 (2026-11-23) found:
- **Little return.** A full review of the 53 pairs found one real difference: the dropdown label
  weight. Over M1–M4 the comparisons mostly confirmed work that was already right. Each fix they
  drove (the dropdown weight, menus focusing their first item) was also visible in libadwaita's
  stylesheet and C sources, which every widget is ported from anyway.
- **Not a test.** Fonts and rasterisers differ, so nothing was pixel-diffed and nothing could fail.
  Regressions are caught by our own visual baselines in eight modes.
- **High and growing cost.** It needed a 3.7 GB image, a GTK / libadwaita build volume, a network
  fetch outside the reference trees (decision 0005), and scenes that click fixed canvas
  coordinates. Broadway's client script now throws during the demo's Boxed Lists scroll and stops
  drawing, so every later scene captures a frozen frame. Fixing that would mean a container per
  scene. Twenty-five story groups still had no pair, several of them with no GTK counterpart at all.
- **Blocking.** M6 Domain G and four M4 boxes were open only for these captures, and Phase 2 (Terra
  components, which have no GTK counterpart) would gain nothing from it.

## Decision

Remove it completely: the container, the capture script, the committed screens, the pairs, the
`gtk-reference` Playwright project and the `gtk-reference:*` npm scripts. Decision 0005 is
superseded.

Visual fidelity now rests on:
- the hand port of libadwaita's stylesheet, with `// adw:` traceability comments (CLAUDE.md §6.4);
- the libadwaita demo and GTK widget factory sources (`.ui`, `.c`) for how widgets are meant to be
  used and laid out;
- our visual baselines in all eight modes, reviewed by eye when they change.

The definition of done replaces "compared against the GTK reference screenshot" with "checked
against libadwaita's stylesheet and the demo / widget factory sources". M6 Domain G is dropped, and
widgets that were open only for a GTK capture are done.

## Consequences

- The local Podman image `localhost/cpui-gtk-reference` and the volume `cpui-gtk-reference-build` are
  no longer used; they can be deleted by hand.
- History keeps the old screens (`git log -- e2e/gtk-reference`) if a comparison is ever wanted
  again.
- `playwright` stays a dev dependency: `@vitest/browser-playwright` needs it for the story tests.
