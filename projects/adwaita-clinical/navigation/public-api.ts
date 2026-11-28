// SPDX-License-Identifier: LGPL-3.0-or-later
export { AdwNavigationPage, AdwNavigationPageContent, type NavigationPageLink } from './navigation-page';
export { AdwNavigationView } from './navigation-view';
export { AdwNavigationSplitView } from './navigation-split-view';
export { AdwOverlaySplitView } from './overlay-split-view';
export { AdwSplitContent, AdwSplitSidebar, type SidebarPosition } from './split-view-base';

// Internal: for other adwaita-clinical entry points (the header bar reads the page it is in and the
// split view pane around it). Not public API.
export {
  ADW_NAVIGATION_HOST as __ADW_NAVIGATION_HOST,
  ADW_NAVIGATION_PAGE as __ADW_NAVIGATION_PAGE,
  type AdwNavigationHost as __AdwNavigationHost,
  type NavigationPageState as __NavigationPageState,
} from './navigation-page';
export {
  ADW_SPLIT_VIEW as __ADW_SPLIT_VIEW,
  ADW_SPLIT_VIEW_PANE as __ADW_SPLIT_VIEW_PANE,
  type AdwSplitViewHost as __AdwSplitViewHost,
  type AdwSplitViewPane as __AdwSplitViewPane,
} from './split-view-base';

// Internal: shared stylesheets, loaded once (decision 0071). Not public API.
export { __AdwNavigationStyles } from './navigation-styles';
