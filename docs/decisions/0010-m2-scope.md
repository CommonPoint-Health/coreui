# 0010 – M2 scope: combo row waits for the popover; flow box is built

Date: 2026-11-14 · Status: accepted (maintainer)

## Context

Two M2 inventory rows did not fit the milestone as written:

- **Combo row** (`CpuiComboRow`) opens a popover list, exactly like
  `CpuiDropdown`, which already waits for the M3 popover.
- **Flow box / grid view** is marked "only if Phase 2 needs it", and
  `docs/spec/terra-mapping.md` does not reference it.

## Decision

- Combo row is built after the M3 popover, together with Dropdown and Split
  button. M2 is complete without it.
- Flow box / grid view is built in M2. Its wrapping layout uses flexbox
  (`flex-wrap`), which matches GtkFlowBox's line-by-line wrapping; CSS grid
  only where column alignment requires it (grid view).
- GtkGridView's look is the homogeneous flow box (equal grid columns). Its
  virtual scrolling (rendering only the visible items of a large list model)
  is not ported in M2; it is tracked in `docs/status.md` under "Deferred from M2".
