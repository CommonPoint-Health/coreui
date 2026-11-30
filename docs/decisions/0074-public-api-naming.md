# 0074 Public API naming

Status: accepted (maintainer, cleanup report 2026-11-27, items P1–P14)

## Context

The Phase 2a C2 cleanup found inputs and outputs that name the same idea differently across
widgets. Names taken from GTK or libadwaita stay as they are (CLAUDE.md §2). The renames below
normalise our own additions, and in two places (`searchEnabled`, `menu`) the maintainer chose one
upstream name over the other. Nothing is published to a registry, so every rename is a plain
breaking change: no aliases or deprecated names are kept (§5.4).

## Decision

| # | Rule | Changes |
|---|---|---|
| P1 | Layout direction is `orientation: 'horizontal' \| 'vertical'` (GtkOrientable), never a `vertical` boolean | LevelBar, ProgressBar, Linked, Scale, SpinButton, ToggleGroup. Harnesses: `isVertical()` → `getOrientation()`, filter `orientation` |
| P2 | An input that only names the element for assistive technology is `ariaLabel`, bound as `aria-label` | Carousel, Paned, Toolbar, TabBar, Sidebar, BottomSheet, Spinner, ViewSwitcherBar, ViewSwitcherSidebar; Paginator `pagesLabel` |
| P3 | The kind of selection is `selectionMode`; `selection` is only ever the selected values | Calendar, ChipSet |
| P4 | An output named `xChange` exists only beside an input or model `x` (two-way binding). Other change events are `xChanged` | `searchChange` → `searchChanged` (Dropdown, MultiCombo), `overrideChange` → `overrideChanged` (date, date-range, date-time and time entries), `inhibitChange` → `inhibitChanged` (Toast) |
| P5 | Off-states are `disabled`, never `enabled` | SidebarItem |
| P6 | Icons are `iconName` | ButtonContent, IconLink |
| P7 | A widget's own heading text is `title`; secondary text is `description` | FileDropZone `heading` → `title`; FormField `hint` → `description` |
| P8 | One name per concept, chosen by the maintainer: `inputMode`, `headingLevel`, `searchEnabled`, `menu`, `revealed`; the majority name otherwise | EntryRow `inputmode`; ListHeader `level`; `enableSearch` (Dropdown, MultiCombo, ComboRow, TabOverview); `menuModel` (Sidebar, SidebarItem, TabView); ViewSwitcherBar `reveal`; BottomSheet `revealBottomBar` → `revealBottomBars` (as ToolbarView) |
| P9 | Defaults agree: `searchMatchMode` is `prefix` everywhere (GtkDropDown); text controls take `inputId`, generated as `uniqueId('cpui-<widget>')` without a trailing hyphen | MultiCombo default; `inputId` added to Time, DateRange and DateTime entries |
| P10 | Controls with a value the user edits support `readonly` | SpinButton, Dropdown, MultiCombo, TagEntry |
| P11 | Numeric inputs use `numberAttribute` (or the optional-number transform when null is allowed) | DateRangeEntry `months`, Scale `fillLevel`, TimeEntry `min` / `max` |
| P12 | Classes are PascalCase, HTML names kebab-case or camelCase. Attributes we add are `data-cpui-*` (§6.1). A class name matches its selector and host class | 13 bare `data-*` attributes; `cpui-entry` → `cpui-entry-wrapper`, `cpui-scale` → `cpui-scale-wrapper`, `[cpuiBanner]` → `[cpuiPageBanner]`. camelCase attribute selectors (`th[cpuiColumnHeader]`, `tr[cpuiRow]`) stay |
| P13 | Kept: `CpuiEntry.invalid` and `value` stay public writable signals | — |
| P14 | A boolean that can be bound two ways is an `input` with `booleanAttribute` plus an `xChange` output, so the bare attribute works (`<cpui-expander expanded>`); `model()` takes no transform (Angular 22.2). The live value is the public writable signal `xState` (internal helper `__twoWay`): it follows the input, and `set()` from code emits `xChange`, so `#d` … `d.openState.set(true)` replaces `d.open.set(true)` | the 23 boolean `model()`s |

## Consequences

- Apps update their templates once; the compiler reports every old name (strict templates).
- Visual baselines do not change; ids generated with the old trailing hyphen change.
- New inputs follow these rules; reviews check them against this table.
