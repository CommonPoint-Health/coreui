# 0012 – M3: CDK menu and dialog; popover-based rows move into M3

Date: 2026-11-14 · Status: accepted (maintainer)

## Context

- CLAUDE.md §2 lists the CDK modules the library builds on (overlay, a11y,
  portal, listbox, table, scrolling, bidi, layout). M3's menus and dialogs need
  the APG Menu / Menubar keyboard model (submenus, typeahead, menu aim) and modal
  dialog behaviour (focus trap, focus restore, `aria-modal`, stacking). The CDK
  provides both as `@angular/cdk/menu` and `@angular/cdk/dialog`, in the package
  the library already depends on.
- Split button and Dropdown (M1) and Combo row (M2, decision 0010) open a
  popover and were left until the M3 popover exists.

## Decision

- `@angular/cdk/menu` and `@angular/cdk/dialog` may be used. No new dependency.
  Popover menu, menu button and menu bar sit on CdkMenu; `AdwDialogService` sits
  on CDK Dialog.
- Split button, Dropdown and Combo row move into M3 in
  `docs/spec/widget-inventory.md` and are built in M3's first group, right after
  the popover and the popover menu: Popover → Popover menu + Menu button →
  Split button → Dropdown → Combo row.
