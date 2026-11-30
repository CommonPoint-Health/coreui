# 0035 – Multi-layout view: children are moved, not re-created

Date: 2026-11-22 · Status: proposed (M6 Domain E)

## Context

CpuiMultiLayoutView (adw-multi-layout-view.c) holds layouts with named slots and children with ids;
switching layouts reparents each child into the slot with its id, so the widgets keep their state.
The M6 plan asked for `ViewContainerRef` moves, or a skip if that fights Angular's view model.
Re-rendering the children per layout (`@if` / `ngTemplateOutlet` in each slot) would destroy and
re-create them: typed text, scroll positions, expanded rows and focus would be lost.

## Decision

- **Built, with templates.** `<ng-template cpuiLayout="name">` holds a layout with
  `<cpui-layout-slot slotId="id">`; `<ng-template cpuiLayoutChild="id">` is a child. `[(layoutName)]`
  picks the layout (the first when unset or unknown), as `layout-name` does.
- **Children are embedded views created once** (`TemplateRef.createEmbeddedView`, declaration
  injector kept) and moved with `ViewContainerRef.detach()` / `insert()`. Before a layout is destroyed
  every child is detached from its slot; after the new layout's first check each child is inserted
  into the slot with its id. A child with no slot in the current layout stays alive outside the
  document, as GTK keeps its reference. Child views are destroyed with the view, or when their
  template leaves the content.
- **Slots register through DI.** A layout template is declared inside the view, so a slot injects
  `CpuiMultiLayoutView` and registers its own `ViewContainerRef`. Slots render as `display: contents`
  so the child, not the slot, is the box the surrounding container lays out.
- **Focus.** Moving DOM nodes drops focus; if the focused element was inside a child, it is focused
  again right after the move (`preventScroll`).
- **Not ported:** slot visibility bound to the child's (a slot without a child is simply empty), and
  `set_child` / `get_child` beyond a read-only `getChild(id)` view lookup: children come from the
  template.

## Consequences

A moved child keeps component state, but the browser still reloads moved `<iframe>`s and restarts
CSS animations, as with any DOM move. Layouts switch on a property, so breakpoint bins and
`cpuiBreakpoint` drive them through bindings (the story uses a bin's measured width).
