# 0014 – Header bars learn about their container through `CPUI_HEADER_BAR_CONTEXT`; bar state through `:has()`

Date: 2026-11-15 · Status: accepted

## Context

libadwaita's CpuiHeaderBar walks up the widget tree at runtime: it takes its
title from the CpuiNavigationPage or CpuiDialog it sits in, shows the navigation
view's back button, shows only a close button in a dialog, hides title buttons
away from the window edges in split views, and hides its title in an
CpuiBottomSheet with a drag handle. CpuiToolbarView likewise sets
`.undershoot-top` / `-bottom` and `.collapse-spacing` from code, and
libadwaita's `%toolbar` placeholder makes buttons in every bar flat.

M4 is built in two halves (layout, navigation) that land separately, and the
M3 dialogs get their header bars afterwards, so the header bar cannot know its
future containers.

## Decision

1. `commonpoint-health-coreui/header-bar` exports an `CPUI_HEADER_BAR_CONTEXT` injection
   token. A container provides it (on itself or on a directive around the area
   it owns) with any of: `title`, `hideDefaultTitle`, `backButton`,
   `startTitleButtons`, `endTitleButtons` (signals; the buttons are
   `TemplateRef`s the container renders and labels). The nearest provider wins.
   `showBackButton`, `showStartTitleButtons` and `showEndTitleButtons` on the
   header bar switch them off, as in GTK. No window controls exist.
2. Toolbar view states that libadwaita sets as classes from code
   (undershoots, collapse spacing) are `:has()` selectors on the bars that are
   present and revealed. They are not public classes.
3. `%toolbar` is a Sass mixin (`header-bar/_toolbar.scss`) used by every bar.
   To apply CpuiButton's flat look from it, the flat rules moved from
   `button.scss` into `button/_button-states.scss` (`@mixin flat`); the
   compiled button CSS is unchanged. Split buttons in bars are not made flat
   automatically.

## Consequences

The navigation half and the M3 dialog follow-ups add header bar behaviour by
providing the token; they do not edit the header bar. The bottom sheet already
uses it (`hideDefaultTitle` while the drag handle shows).
