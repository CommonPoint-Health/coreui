# 0018 – View switcher badges and dots at AA

Date: 2026-11-15 · Status: proposed (needs maintainer review)

## Context

libadwaita draws view switcher badges (AdwIndicatorBin, and the view switcher sidebar's indicator) at 40 % of
the text colour with white numbers. In the light scheme that is white on about #adadad (2.2:1), below AA for
text (1.4.3); the dot without a number is below 3:1 against the background (1.4.11).

## Decision

Neutral badges and dots are drawn at 70 % of the text colour, and their numbers in the window background colour
(`--window-bg-color`) instead of white: about 4.8:1 in light and 9:1 in dark. Needs-attention badges keep the
accent fill and accent foreground, which the accent AA policy already covers (decision 0002). The badge state is
also given to assistive technology as the control's description, with libadwaita's strings ("Has a badge: 3.",
"Attention requested.").

## Consequences

Badges look a little darker than in GNOME. The rule is in `view-stack/view-stack.scss` (`$indicator-fill`,
`$indicator-label`).
