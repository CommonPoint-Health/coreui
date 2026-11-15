// SPDX-License-Identifier: LGPL-3.0-or-later
export { AdwNavigationPage, AdwNavigationPageContent, type NavigationPageLink } from './navigation-page';
export { AdwNavigationView } from './navigation-view';
export { AdwNavigationSplitView } from './navigation-split-view';
export { AdwOverlaySplitView } from './overlay-split-view';
export { AdwSplitContent, AdwSplitSidebar, type SidebarPosition } from './split-view-base';

// Internal: for other adwaita-clinical entry points (the header bar reads the page it is in and the
// split view pane around it). Not public API.
export {
  ADW_NAVIGATION_HOST as ɵADW_NAVIGATION_HOST,
  ADW_NAVIGATION_PAGE as ɵADW_NAVIGATION_PAGE,
  type AdwNavigationHost as ɵAdwNavigationHost,
  type NavigationPageState as ɵNavigationPageState,
} from './navigation-page';
export {
  ADW_SPLIT_VIEW as ɵADW_SPLIT_VIEW,
  ADW_SPLIT_VIEW_PANE as ɵADW_SPLIT_VIEW_PANE,
  type AdwSplitViewHost as ɵAdwSplitViewHost,
  type AdwSplitViewPane as ɵAdwSplitViewPane,
} from './split-view-base';
