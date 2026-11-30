# 0068 – Status variants for toasts and banners; urgency colours

Date: 2026-11-27 · Status: proposed

## Context

A high-priority toast looked like any other: libadwaita's toast is always the dark OSD pill,
and only its position in the queue changes. Banners have one colour (`--banner-color`). Clinical
apps need to tell a confirmation from a warning from a critical result at a glance, and need a
level between *warning* and *critical*: libadwaita has success, warning and error only.

## Decision

- **Urgency colours.** Two levels are added beside libadwaita's semantic colours, built the same
  way (fill, text on the fill, standalone text colour): `--cpui-urgent-bg-color` /
  `-fg-color` / `-color` (GNOME orange: orange-3 light, orange-4 dark; the fill darkened in OKLab
  until white text reaches 4.5:1, as `_contrast.scss` does for libadwaita's white-text fills)
  and `--cpui-critical-*` (pink #cd2aa1, the maintainer's choice, 4.7:1 with white; same AA
  treatment). Error stays libadwaita's red, for system errors: orange = urgent, red = error,
  pink = critical. `.urgent` and `.critical` utility
  classes work like libadwaita's `.error` (`_urgency.scss`).
- **Toast `variant`** (`ToastOptions.variant`: `default`, `success`, `warning`, `error`,
  `urgent`, `critical`). A non-default toast takes the status fill and its text colour (AA pairs)
  with a status icon before the title; its buttons and focus ring follow the text colour. The
  icon is labelled with the status name, and the announcement reads it first ("A toast appeared:
  Critical: …"); error, urgent and critical are announced assertively. `variant` is separate from
  `priority`, which still only orders the queue.
- **Banner `variant`** (same values). The banner keeps libadwaita's 30 % tint, now of the status
  fill, so its text keeps the window text colour and contrast; a status icon in the standalone
  status colour comes before the title and is part of the banner's name.
- **Badge `variant`** gains `urgent` and `critical`, tinted like `error` with the standalone
  urgency colour as text. Clinical results use `critical`; `error` is for failures.
- **One status type for every contextual variant.** `StatusVariant` (`success`, `warning`,
  `error`, `urgent`, `critical`) is exported from the root entry point; badges, toasts and
  banners add their own neutral value to it. The same `variant` input is on:
  - chips (`cpui-chip`, toggle chips: a selected one takes the status fill) and the tag entry;
  - entries and fields: `input[cpui-entry]` / `textarea` and their wrappers, spin button, dropdown
    (button and autocomplete), multi combo, date, date-range, date-time and time entries,
    editable label, entry row, combo row (its shown value) and spin row;
  - level bars and progress bars (the fill only).

  A field sets libadwaita's own style class (`.warning`, `.success` …, plus `.urgent` /
  `.critical`), so the status colours stand in for the accent as libadwaita's `entry.warning`
  does. A failed validation always shows `error`, whatever the variant: `aria-invalid` and the
  colour never disagree. On bars the class sits on the fill, not the host: the class's utility
  sets `color`, and the trough is mixed from `currentColor`, so a host class would tint the
  empty part too. Destructive buttons keep `destructive` (red); buttons take no status.
- Colour alone never carries the status (WCAG 1.4.1): the field's hint, the chip's or bar's
  label, or an icon says it.
- Every place that restates the standalone status colours on another surface (the toast, the
  `osd` mixin, the OSD toggle group) restates `--cpui-urgent-color` and `--cpui-critical-color` too.
- Icons: success `circle-check-symbolic`, warning `dialog-warning-symbolic`, error and critical
  `dialog-error-symbolic`, urgent `alarm-clock-symbolic`.
- Forced colours: toasts and banners keep their system colours; the icon carries the status.

## Consequences

- New strings `cpui.status.*` and `cpui.toast.status-title`.
- Apps that want urgent / critical colours elsewhere (rows, text) use the utility classes or
  the `--cpui-urgent-*` / `--cpui-critical-*` properties.
