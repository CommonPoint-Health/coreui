# 0020 – M5 domain C: style gaps, the scroll hook, and which formerly-skipped widgets are added

Date: 2026-11-17 · Status: proposed

## Context

Domain C of `spec/phase-1-gap-closure.md` closes libadwaita style rules the library lacked and asks,
for each widget the inventory had skipped, whether to add it or record a skip.

## Decision

**Added**
- `CpuiStackSwitcher` (`view-stack`): GtkStackSwitcher as linked `button[cpui-button]` tabs (APG Tabs,
  shared with the view switchers), icon or title, the `%needs_attention` dot. A selected tab counts as
  checked in the button styles (`[role=tab][aria-selected=true]` joins `$checked`).
- `[cpuiScrolledWindow]` (`layout`): sets libadwaita's `.undershoot-*` classes; the shades are the existing
  CSS-only `undershoot` mixin (local / scroll background attachment), so no scroll listeners. The rules
  are global utilities (a directive cannot carry styles); `--cpui-undershoot-bg` sets the fill. GTK's
  touch overshoot glow is left to the browser's native overscroll.
- Scale `.fine-tune`: Shift-press starts a pointer-captured drag at a quarter of the pointer's speed
  (GtkRange's zoom for scales), dispatching native `input` / `change`. GTK starts it only on the slider;
  a native range input cannot hit-test its thumb, so Shift-press anywhere on the scale starts it.
- Toggle cards (`CpuiCard [(active)]`, `aria-pressed`) and menu button cards (`.card` on
  `cpui-menu-button`) for `button.card:checked` and `menubutton.card`.
- The empty sidebar's status page is compact through DI (`__STATUS_PAGE_COMPACT`, provided by
  `CpuiSidebar`), because the title's `.title-1` / `.title-2` are utilities in a later cascade layer that
  component CSS cannot override.

**Skipped**
- `GtkStackSidebar`: `CpuiViewSwitcherSidebar` (M4) is libadwaita's sidebar for a view stack and covers
  it (titles, sections, needs-attention, selection); a second sidebar would duplicate it.
- `CpuiViewSwitcherTitle`: deprecated upstream since 1.4; a view switcher in the header bar title with
  a view switcher bar below covers it (libadwaita's migration guide).
- `button.font` / GtkFontDialogButton: the web cannot list installed fonts without the Local Font Access
  permission, and the bundled families are already chosen through `FontService` and
  `CpuiAppearanceSettings`.
- `CpuiTabButton` moves to Domain E with the tab overview, as the gap-closure plan pairs them.

## Consequences

Domain G was to add GTK reference pairs for the stack switcher and the new card and split-button states; it was dropped with the GTK reference (decision 0045).
