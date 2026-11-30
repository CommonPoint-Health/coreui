# 0043 – Dropdown listbox trial and selection models

Date: 2026-11-22 · Status: accepted

## Dropdown

`CdkListbox` / `CdkOption` were evaluated for `CpuiDropdown` and `CpuiComboRow`. The trial retains
the existing `ActiveDescendantKeyManager` because the popup trigger is an external combobox:
search focus, option filtering, rich option labels, popup placement and list/trigger ARIA relationships
must move together. CdkListbox can own the list and selection, but would make the existing search
entry, active-descendant trigger and GTK Page Up/Down behavior more split than they need to be.

Dropdown therefore keeps its active-descendant manager, its listbox role and `aria-activedescendant`;
the manager remains responsible for disabled and filtered options, typeahead, Home/End and Page Up/Down.
No public API or visual behavior changes.

## Selection

`SelectionModel` from `@angular/cdk/collections` is used as the selection foundation for list-base
and column-view. External Angular model/value signals remain the public source of values. Selection
operations update the CDK model first and then the public signal/model, preserving single, browse,
multiple and range behavior.

Flow box inherits list-base's selection model and keeps its 2-D `adjacent()` override. Calendar and
column-view keep 2-D or reading-order traversal, as CDK list key managers are 1-D.
