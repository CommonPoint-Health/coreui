// SPDX-License-Identifier: LGPL-3.0-or-later
export { AdwViewStack, AdwViewStackPage, AdwViewStackPageContent, type ViewStackPageLink } from './view-stack';
export {
  AdwInlineViewSwitcher,
  AdwStackSwitcher,
  AdwViewSwitcher,
  AdwViewSwitcherBar,
  AdwViewSwitcherSidebar,
  type InlineViewSwitcherDisplayMode,
  type ViewSwitcherPolicy,
} from './switchers';

// Internal: for other adwaita-clinical entry points (the header bar can host a view switcher). Not public API.
export { badgeDescription as __badgeDescription } from './switchers';

// Internal: shared stylesheets, loaded once (decision 0071). Not public API.
export { __AdwViewStackStyles } from './view-stack-styles';
