// SPDX-License-Identifier: LGPL-3.0-or-later
export { CpuiViewStack, CpuiViewStackPage, CpuiViewStackPageContent, type ViewStackPageLink } from './view-stack';
export {
  CpuiInlineViewSwitcher,
  CpuiStackSwitcher,
  CpuiViewSwitcher,
  CpuiViewSwitcherBar,
  CpuiViewSwitcherSidebar,
  type InlineViewSwitcherDisplayMode,
  type ViewSwitcherPolicy,
} from './switchers';

// Internal: for other commonpoint-health-coreui entry points (the header bar can host a view switcher). Not public API.
export { badgeDescription as __badgeDescription } from './switchers';

// Internal: shared stylesheets, loaded once (decision 0071). Not public API.
export { __CpuiViewStackStyles } from './view-stack-styles';
