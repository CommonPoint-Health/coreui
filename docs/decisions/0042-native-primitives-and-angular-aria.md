# 0042 – Native primitives, overlays and Angular ARIA

Date: 2026-11-22 · Status: accepted

## HTML find-in-page

`hidden="until-found"` is supported by current evergreen browsers and participates in native find-in-page.
It remains paired with `beforematch` to expand the parent disclosure. Where a container's reveal
animation or nested list wrapper would obscure the native hidden state, keep the existing reveal and
record that as a component-specific exception rather than disabling find-in-page globally.
Both `CpuiExpander` and `CpuiExpanderRow` use `hidden="until-found"` and expand from `beforematch`.

## Autofill

Entry-row empty state starts with CSS `:autofill`. The browser owns autofill state before Angular has
a signal or touched event, so `:autofill` is the first layer. `AutofillMonitor` remains unnecessary
unless a browser cannot expose `:autofill` and the app needs JavaScript state.

## Overlays

No M5 rewrite is made. Native `popover` and CSS anchor positioning cover simple in-flow popup
placement, but CDK Overlay still provides the library's outside-click, positioning, scroll,
backdrop and positioning-strategy behavior. Moving popover, tooltip or popover-menu would be a
separate item. Native `<dialog>.showModal()` covers modal semantics, while CDK Dialog still supplies
focus trapping/restoration, stacking and container integration used by this package. Any migration
must preserve existing ref and presentation APIs.

## Angular ARIA

`@angular/aria` is not added in M5. It is not currently in the workspace runtime dependencies.
CDK listbox/key-manager findings determine whether a future Angular ARIA adoption covers the
library; tab, toolbar, listbox and grid patterns must remain APG-compatible and retain RTL and
GTK presentation behavior. Revisit only with a real implementation win.
