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
};
