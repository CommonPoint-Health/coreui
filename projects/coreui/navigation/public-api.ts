// SPDX-License-Identifier: LGPL-3.0-or-later
export { CpuiNavigationPage, CpuiNavigationPageContent, type NavigationPageLink } from './navigation-page';
export { CpuiNavigationView } from './navigation-view';
export { CpuiNavigationSplitView } from './navigation-split-view';
export { CpuiOverlaySplitView } from './overlay-split-view';
export { CpuiSplitContent, CpuiSplitSidebar, type SidebarPosition } from './split-view-base';

// Internal: for other commonpoint-health-coreui entry points (the header bar reads the page it is in and the
// split view pane around it). Not public API.
export {
  CPUI_NAVIGATION_HOST as __CPUI_NAVIGATION_HOST,
  CPUI_NAVIGATION_PAGE as __CPUI_NAVIGATION_PAGE,
  type CpuiNavigationHost as __CpuiNavigationHost,
  type NavigationPageState as __NavigationPageState,
} from './navigation-page';
export {
  CPUI_SPLIT_VIEW as __CPUI_SPLIT_VIEW,
  CPUI_SPLIT_VIEW_PANE as __CPUI_SPLIT_VIEW_PANE,
  type CpuiSplitViewHost as __CpuiSplitViewHost,
  type CpuiSplitViewPane as __CpuiSplitViewPane,
} from './split-view-base';

// Internal: shared stylesheets, loaded once (decision 0071). Not public API.
export { __CpuiNavigationStyles } from './navigation-styles';
