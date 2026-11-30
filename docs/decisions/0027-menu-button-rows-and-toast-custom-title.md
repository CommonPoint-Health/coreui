# 0027 – Popover menu button rows and the toast's custom title

Date: 2026-11-15 · Status: accepted (M6 Domain D)

## Context

Two M3 deferred items: GMenu sections with the `inline-buttons` /
`circular-buttons` display hints (gtkmenusectionbox.c, `_menus.scss`
L10–56), and CpuiToast:custom-title. Neither GMenu models nor GtkWidgets exist
here, and APG Menu is a single vertical list of items.

## Decision

- **Sections.** `cpui-menu-section` gets `displayHint` (`inline-buttons` |
  `circular-buttons`). Its items stay `cpui-menu-item` elements with their roles
  (menuitem, menuitemcheckbox, menuitemradio) and gain `iconName` (GMenu
  `verb-icon`). In such a section an item with an icon shows only the icon
  (gtkmodelbutton.c "iconic"): the label stays in the DOM, visually hidden, as
  the accessible name. Without an icon the label shows, as in GTK. No check /
  radio indicator, accelerator or submenu arrow in a row; checked items get the
  flat button's checked fill (`%button_basic_flat:checked`).
- **Inline label.** As gtkmenusectionbox.c, an `inline-buttons` section shows
  its label at the row's start (plain, not the bold section title), after the
  indicator spacer, and the label names the group (`aria-labelledby`).
- **Tooltips.** gtkmodelbutton.c uses an iconic button's label as its
  tooltip. Here it is the native `title` (the label's text, kept in step with
  a MutationObserver). `CpuiTooltip`'s text is an input that only a template can
  set, so a menu item cannot drive it from its own label. The `title` equals the
  accessible name, so screen readers do not repeat it.
- **Keys.** A row counts as one line of the menu: Up / Down (and Home / End)
  move between lines and land on a row's first button; Left / Right (mirrored
  in RTL) move along the row, and at its ends do what they do on any item
  (go back from a submenu, or move along a menu bar). Typeahead still covers
  every item. GTK moves focus geometrically here; this keeps APG's vertical
  order and makes the row reachable with one key.
- **Toast custom title.** `ToastOptions.customTitle` takes a `TemplateRef`
  (context `$implicit`: the toast) shown in place of the title label; setting
  it clears `title` (adw_toast_set_custom_title). No markup: Pango markup has
  no web equivalent and a template already covers bold text, icons and links.
  libadwaita announces a custom-titled toast as just "A toast appeared"; here
  the template's rendered text is read once it is drawn and announced with the
  same `cpui.toast.appeared-*` strings, so the announcement says what the toast says.

## Consequences

Icon-only menu buttons show their tooltip on hover only (the browser's), not on
keyboard focus as GTK does; the accessible name is unaffected. GTK's
`horizontal-buttons` hint (linked, homogeneous, used by nothing in libadwaita's
stylesheet) is not ported.
