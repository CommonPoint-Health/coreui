# 0011 – Column view header text at the AA dim opacity

Date: 2026-11-14 · Status: accepted

## Context

libadwaita draws column view header labels (`columnview > header > button > box`)
in `.caption-heading` at 40 % of the text colour (60 % in high contrast), 70 %
(90 %) on hover and full colour while pressed. At 40 % the small bold text
reaches about 2.4:1 on the view background, below WCAG 1.4.3's 4.5:1.

## Decision

Header labels use `--dim-opacity`, which decision 0002 computes per scheme as the
lowest opacity that reaches 4.5:1 on every surface (light 69 %, dark 55 %, high
contrast 90 %). Hover sits halfway between that and full colour (GTK's 70 % step);
pressed is full colour, as in libadwaita. The headers stay quieter than the
cells, as libadwaita intends, without failing AA.
