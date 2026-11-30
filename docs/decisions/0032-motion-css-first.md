# 0032 – Motion: CSS and the platform, no JavaScript animation classes

Date: 2026-11-22 · Status: proposed (M6 Domain E)

## Context

The gap-closure spec planned `CpuiTimedAnimation`, `CpuiSpringAnimation` and the easing set in
TypeScript, on the Web Animations API, with CSS as the default. The maintainer asked for HTML and CSS to
be used before any JavaScript. The library animates nothing from script today: every widget's motion
is a CSS transition or keyframe animation, and springs are already sampled into `linear()` easings
by `styles/_spring.scss`. What was missing was libadwaita's easing set: components each wrote their
own `cubic-bezier()` (three copies of an approximate ease-out-cubic, a different one in the switch).

## Decision

- **Easings in Sass.** `styles/_easing.scss` provides every CpuiEasing (35 names, `adw-easing.h` in
  kebab case) through `easing($name)`. Curves that are exactly a cubic Bézier are emitted as
  `cubic-bezier()`: ease-in/out quad, cubic and back. With x control points at ⅓ and ⅔ the
  polynomial's coefficients give the y control points, so these are exact, not the usual
  approximations. Linear and CSS's `ease` family map to their keywords. Every other curve is the C
  formula sampled into `linear()` (41 points, or 81 for elastic and bounce).
- **Public Sass API.** `commonpoint-health-coreui/styles` forwards `easing()`, `$easing-names` and `spring()`;
  the library's components use them instead of their own Béziers.
- **No `CpuiAnimation` classes.** Each feature has a platform equivalent:

  | libadwaita | Web platform |
  |---|---|
  | CpuiTimedAnimation duration, easing | `transition` / `animation` duration and timing function |
  | repeat-count, reverse, alternate | `animation-iteration-count`, `animation-direction` |
  | CpuiSpringAnimation | `spring()`: a `linear()` easing and its settle time |
  | play / pause / resume | adding the class or state; `animation-play-state` |
  | skip, follow-enable-animations | `prefers-reduced-motion` through the `motion` mixin |
  | `done` signal, value per frame | `transitionend` / `animationend`; `@property` custom properties |

  Animations started from script use `element.animate()` (Web Animations, part of the platform) with
  easings read from CSS custom properties.
- **Gesture-driven motion.** A swipe that ends with a velocity needs a spring whose curve depends on
  that velocity, which CSS cannot compute. That is decided with the swipe tracker (package 6). If it
  is needed, it will be a pure function that returns a `linear()` easing and a duration for
  `element.animate()`, not an animation object.

## Consequences

Apps style motion the same way the library does and can reuse libadwaita's curves. The inventory's
"Animations" row is met by Sass functions. Values set at runtime (an animation that follows a
measured distance) stay with Web Animations or CSS custom properties.
