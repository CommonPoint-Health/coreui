# 0012 – M3: CDK menu and dialog; popover-based rows move into M3

Date: 2026-11-14 · Status: accepted (maintainer)

## Context

- CLAUDE.md §2 previously framed a short list of CDK modules the library could
  build on (overlay, a11y, portal, listbox, table, scrolling, bidi, layout).
  Decision 0080 replaces that framing with platform first and no approved module
  list. M3's menus and dialogs need
  the APG Menu / Menubar keyboard model (submenus, typeahead, menu aim) and modal
  dialog behaviour (focus trap, focus restore, `aria-modal`, stacking). The CDK
  provides both as `@angular/cdk/menu` and `@angular/cdk/dialog`, in the package
  the library already depends on.
- Split button and Dropdown (M1) and Combo row (M2, decision 0010) open a
  popover and were left until the M3 popover exists.

## Decision

- `@angular/cdk/dialog` may be used for modal dialog behavior. No new dependency.
- The popover menu, menu button and menu bar do **not** sit on `CdkMenu`: CdkMenu does not
  support this package's sliding submenus or the popover moving the menu element. They use
  `FocusKeyManager` and their own menu tree traversal instead. See `docs/status.md`, M3
  popover-menu notes and decision 0080.
- Split button, Dropdown and Combo row move into M3 in
  `docs/spec/widget-inventory.md` and are built in M3's first group, right after
  the popover and the popover menu: Popover → Popover menu + Menu button →
  Split button → Dropdown → Combo row.
