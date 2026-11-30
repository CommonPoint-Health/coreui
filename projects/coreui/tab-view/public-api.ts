// SPDX-License-Identifier: LGPL-3.0-or-later
export {
  CpuiTabBar,
  CpuiTabBarEnd,
  CpuiTabBarStart,
  CpuiTabPage,
  CpuiTabView,
  type TabExtraDrop,
  type TabPageReorder,
  type TabPageTransfer,
} from './tab-view';
export { CpuiTabButton, CpuiTabOverview } from './tab-overview';

// Internal: shared stylesheets, loaded once (decision 0071). Not public API.
export { __CpuiTabOverviewStyles } from './tab-overview-styles';
export { __CpuiTabViewStyles } from './tab-view-styles';
