// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Story id → GTK reference screenshot(s) in ./screens. Add a pair when a
// widget lands; the files come from containers/gtk-reference/capture.
export const PAIRS: Record<string, string[]> = {
  // Widget factory page 1: togglebutton column (normal, disabled, pressed, pressed + disabled).
  'controls-button--toggle': ['widget-factory-{mode}.png'],
  'controls-button--states': ['widget-factory-{mode}.png'],
  // Widget factory page 1: "link button" under the togglebuttons.
  'controls-link--standalone': ['widget-factory-{mode}.png'],
  // Widget factory page 1: the two switches under the link button.
  'controls-switch--states': ['widget-factory-{mode}.png'],
  // Widget factory page 1: checkbutton / radiobutton columns (normal, inconsistent, disabled).
  'controls-check--checkboxes': ['widget-factory-{mode}.png'],
  'controls-check--radios': ['widget-factory-{mode}.png'],
  // Widget factory page 1: entries (plain, disabled, icons, clear icon, password) in the first column.
  'controls-entry--entries': ['widget-factory-{mode}.png'],
  'controls-entry--icons-and-progress': ['widget-factory-{mode}.png'],
  'controls-entry--password': ['widget-factory-{mode}.png'],
  // Widget factory page 1: the "50 − +" spin buttons (normal, disabled).
  'controls-spin-button--states': ['widget-factory-{mode}.png'],
  // Widget factory page 1: horizontal scales (with marks) and vertical scales in the middle column.
  'controls-scale--horizontal': ['widget-factory-{mode}.png'],
  'controls-scale--marks-and-value': ['widget-factory-{mode}.png'],
  'controls-scale--vertical': ['widget-factory-{mode}.png'],
  // Widget factory page 1: progress bars (with text, inverted) and level bars (continuous, discrete), top of the middle column.
  'controls-progress-bar--horizontal': ['widget-factory-{mode}.png'],
  'controls-level-bar--continuous': ['widget-factory-{mode}.png'],
  'controls-level-bar--discrete': ['widget-factory-{mode}.png'],
  // libadwaita demo › Toggle Groups: labels, icons, flat, round.
  'controls-toggle-group--content': ['adwaita-demo-toggles-{mode}.png'],
  'controls-toggle-group--variants': ['adwaita-demo-toggles-{mode}.png'],
  // libadwaita demo: the main menu button's tooltip ("Main Menu").
  'controls-tooltip--shown': ['adwaita-demo-tooltip-{mode}.png'],
  // libadwaita demo › Spinner, Avatar.
  'controls-spinner--sizes': ['adwaita-demo-spinner-{mode}.png'],
  'controls-avatar--sizes': ['adwaita-demo-avatar-{mode}.png'],
  'controls-avatar--colours': ['adwaita-demo-avatar-{mode}.png'],
  // libadwaita demo › Boxed Lists: action rows (switch, icons, property), entry / spin / combo rows
  // (later M2 widgets), selectable list.
  'lists-boxed-list--boxed-list': ['adwaita-demo-lists-{mode}.png'],
  'lists-boxed-list--action-rows': ['adwaita-demo-lists-{mode}.png'],
  // The Boxed Lists page scrolled down: entry / password rows, then spin, switch and expander rows.
  'lists-boxed-list--value-rows': ['adwaita-demo-lists-rows-1-{mode}.png', 'adwaita-demo-lists-rows-2-{mode}.png'],
  'lists-boxed-list--expander-rows': ['adwaita-demo-lists-rows-2-{mode}.png'],
  // libadwaita demo › Welcome: a status page (icon, title, description).
  'containers-status-page--default': ['adwaita-demo-{mode}.png'],
  // libadwaita demo › Banner.
  'containers-banner--banners': ['adwaita-demo-banner-{mode}.png'],
  // Widget factory page 1: the column view at the top right (Cool / Icon / Name / Nick).
  'lists-column-view--read-only': ['widget-factory-{mode}.png'],
  'lists-column-view--selection': ['widget-factory-{mode}.png'],
  // Widget factory: the "Andrea" dropdown's popup (page 1), and the gear menu (top right).
  'controls-dropdown--open': ['widget-factory-dropdown-{mode}.png'],
  'controls-dropdown--states': ['widget-factory-{mode}.png'],
  'overlays-menu--gear-menu': ['widget-factory-gear-menu-{mode}.png'],
  'overlays-menu--submenu': ['widget-factory-gear-menu-{mode}.png'],
  'overlays-menu--checks-and-radios': ['widget-factory-gear-menu-{mode}.png', 'adwaita-demo-main-menu-{mode}.png'],
  // libadwaita demo › Buttons: split buttons (icon, label, icon + label; normal and flat), one menu open.
  'overlays-menu--split-buttons': ['adwaita-demo-buttons-{mode}.png', 'adwaita-demo-buttons-menu-{mode}.png'],
  // libadwaita demo: the main menu, opened from the sidebar header.
  'overlays-menu--buttons': ['adwaita-demo-main-menu-{mode}.png'],
  // libadwaita demo › Boxed Lists scrolled down: the combo rows.
  'lists-boxed-list--combo-rows': ['adwaita-demo-lists-rows-2-{mode}.png'],
  'lists-boxed-list--combo-row-open': ['adwaita-demo-lists-rows-2-{mode}.png'],
  // The popover: the arrow and box of the menus above (GTK has no plain popover in either demo's first pages).
  'overlays-popover--positions': ['widget-factory-gear-menu-{mode}.png'],
  // Widget factory page 1: the colour button's GtkColorDialog (palette, custom row, Cancel / Select).
  'controls-color-chooser--palette': ['widget-factory-color-dialog-{mode}.png'],
  'controls-color-chooser--buttons': ['widget-factory-{mode}.png'],
  // M4a. libadwaita demo: flat header bars in toolbar views (sidebar and content panes); widget factory:
  // the header bar with a flat menu button (the titlebar look differs: no window controls here).
  'layout-header-bar--default': ['adwaita-demo-{mode}.png', 'widget-factory-{mode}.png'],
  'layout-toolbar-view--flat': ['adwaita-demo-{mode}.png'],
  // libadwaita demo › Bottom Sheet (scene added, screens pending).
  'layout-bottom-sheet--bottom-bar': ['adwaita-demo-bottom-sheet-{mode}.png'],
  // M4 navigation. libadwaita demo first screen: its sidebar (AdwSidebar in a navigation split view's
  // sidebar pane, titled sections, selected row) beside the content pane.
  'navigation-sidebar--sidebar': ['adwaita-demo-{mode}.png'],
  'navigation-sidebar--panes': ['adwaita-demo-{mode}.png'],
  'navigation-navigation--split-view': ['adwaita-demo-{mode}.png', 'adwaita-demo-split-views-{mode}.png'],
  // The demo's pages for the other widgets: scenes added, screens not captured yet.
  'navigation-navigation--navigation-view': ['adwaita-demo-navigation-view-{mode}.png'],
  'navigation-navigation--overlay-split-view': ['adwaita-demo-split-views-{mode}.png'],
  'navigation-view-stack--switcher': ['adwaita-demo-view-switcher-{mode}.png'],
  'navigation-view-stack--inline': ['adwaita-demo-view-switcher-{mode}.png'],
  'navigation-tab-view--tabs': ['adwaita-demo-tab-view-{mode}.png'],
};
