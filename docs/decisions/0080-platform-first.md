# 0080 – Platform first

Date: 2026-11-22 · Status: accepted

## Decision

Every implementation uses the lowest layer that does the job, in this order:

1. HTML native elements and attributes.
2. CSS layout, state, responsiveness and motion.
3. Angular core, forms, router and animations.
4. Angular CDK, including modules not used elsewhere in the library.
5. Library-owned code only for behavior not supplied adequately by the layers below.

The CDK is not restricted to the modules named in earlier milestones. Hand-written behavior must
extend a lower platform layer and explain its stop point. The reason is brief in code, repeated in
the M5 audit table, and becomes a decision record when it applies across components.

M5 refactors foundations rather than behavior: public API, keyboard behavior, ARIA, visuals and
existing baselines do not change unless an M5 item explicitly permits it.

## M5 review of decisions 0028–0033

- **0028 Preferences dialog:** platform-first only; Angular templates and CDK Dialog/Navigation
  foundations remain the starting implementation, while DI row registries and DOM moving are the
  measured library-owned parts. Its proposed status is not changed here.
- **0029 Breakpoint bin:** CSS container queries cannot evaluate the libadwaita condition language
  or switch Angular templates; the one parser and two back ends in this decision remain justified.
- **0030 Shortcut dispatch:** the browser has no GTK-style action map or accelerator matcher, so a
  shared document keydown listener and matching helper are the lowest viable library layer.
- **0031 Editable label:** native button and text-field behavior can cover the visible/edit states;
  CVA and focus handoff remain necessary Angular/library behavior.
- **0032 Motion:** accepted under the platform-first rule. CSS easing and animation primitives carry
  normal motion; Web Animations is only used for script-driven or measured values.
- **0033 Swipe tracker:** touch gestures, velocity and nested-scroll arbitration have no sufficient
  HTML/CSS primitive, so the shared gesture engine is retained. Its release decides the snap
  target, while CSS performs the transition curve.

## Drag and drop

M6 Domain F uses `@angular/cdk/drag-drop` for drag and drop when a widget supports it. Every
drag interaction must retain an equivalent keyboard/action alternative for WCAG 2.5.7.

## Replaces

This decision replaces the approved-list framing of decision 0012. It does not invalidate the
specific M3 choices or the settled custom implementations named in `phase-1-cleanup.md`.
