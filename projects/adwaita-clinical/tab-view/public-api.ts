// SPDX-License-Identifier: LGPL-3.0-or-later
export {
  AdwTabBar,
  AdwTabBarEnd,
  AdwTabBarStart,
  AdwTabPage,
  AdwTabView,
  type TabExtraDrop,
  type TabPageReorder,
  type TabPageTransfer,
} from './tab-view';
export { AdwTabButton, AdwTabOverview } from './tab-overview';

// Internal: shared stylesheets, loaded once (decision 0071). Not public API.
export { __AdwTabOverviewStyles } from './tab-overview-styles';
export { __AdwTabViewStyles } from './tab-view-styles';
