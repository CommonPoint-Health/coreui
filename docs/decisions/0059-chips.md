# 0059 – Chips, chip set and tag entry

Date: 2026-11-26 · Status: proposed

## Context

Phase 2a Domain B asks for chips and a tag input (decision 0051); libadwaita has none.
Design: the Phase 2a `chip`, `chip-set` and `tag-entry` mockups (decision 0053), after the
search filter tags of Nautilus.

## Decision

- **One entry point, `chip`**, with `CpuiChip`, `CpuiChipSet` and `CpuiTagEntry`.
- **Look.** libadwaita's `.pill` shape on the button fill (current colour 10 %), 28 px high at
  regular density and never under 24 px; a selected toggle takes the accent fill
  (`button.suggested-action`) and also shows `object-select-symbolic`, so the state is not
  shown by colour alone; an invalid chip uses the error colour tinted 18 % like `cpui-badge`.
  The tag entry's frame is the entry box (`_entry-box.scss`) with chips before the text.
- **Platform first.** `button[cpui-chip]` keeps the native button for toggles; a removable chip
  is a `span` with a native remove `button` (24 px, WCAG 2.5.8), named "Remove <label>"
  through `aria-labelledby`, which is the chip's single focus target. A toggle chip cannot
  also be removable (no button inside a button).
- **Keyboard.** `cpui-chip-set` has one tab stop over the chips' focus targets (CDK
  `FocusKeyManager`, wrapping, Home / End, arrows mirrored in RTL). `selection="multiple"`
  is a `toolbar` of `aria-pressed` toggles; `single` a `radiogroup` of `role="radio"` chips
  where arrows select (APG Radio Group, as `cpui-toggle-group`); `none` a `group`. After a
  removal, focus moves to the chip that takes the removed one's place, or the previous one.
- **Tag entry.** Enter or a comma adds; pasted text splits at commas; Backspace in an empty
  field removes the last tag; duplicates (ignoring case) are refused with a message linked to
  the field by `aria-describedby`; additions and removals are announced (`LiveAnnouncer`).
  The chips' remove buttons are out of the tab order, so the entry stays one tab stop: the
  left arrow at the start of the field (right in RTL) moves into the chips. `normalize`
  (default: trim) lets apps lower-case or otherwise clean tags.
- Chips talk to their container through an internal `CPUI_CHIP_HOST` token, so the chip set and
  the tag entry (and later `CpuiMultiCombo`) share one chip.
