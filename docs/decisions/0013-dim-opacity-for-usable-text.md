# 0013 – Usable text that libadwaita dims below AA uses `--dim-opacity`

Date: 2026-11-15 · Status: accepted

## Context

Decision 0011 replaced libadwaita's 40 % column view header text with
`--dim-opacity`. The calendar has the same problem: libadwaita draws the days of
the neighbouring months at 30 % of the text colour (`_calendar.scss`
`.day-number.other-month`), about 1.9:1, yet those days can still be chosen
(gtkcalendar.c). axe fails them (WCAG 1.4.3).

## Decision

Where libadwaita dims text below `--dim-opacity` and that text is part of a
control the user can still use, the port uses `--dim-opacity` (AA on every
surface, decision 0002). Text of disabled controls keeps libadwaita's opacity:
WCAG exempts inactive components.

Applied so far: column view headers (0011), calendar days of other months.
