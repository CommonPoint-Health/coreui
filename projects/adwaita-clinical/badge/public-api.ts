// SPDX-License-Identifier: LGPL-3.0-or-later
export { AdwBadge, type BadgeVariant } from './badge';
export { AdwIndicatorBin } from './indicator-bin';

// Internal: for other adwaita-clinical entry points (view switchers, tab overview). Not public API.
export { indicatorLabel as __indicatorLabel, indicatorDescription as __indicatorDescription } from './indicator-bin';
