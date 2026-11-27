// SPDX-License-Identifier: LGPL-3.0-or-later
export {
  AdwTimeEntry,
  validateTime,
  type AdwTimeErrors,
  type AdwTimeOverride,
  type TimeHourCycle,
  type TimeSegment,
} from './time-entry';
export {
  __TimeRangeSet,
  formatTime,
  formatTimeRange,
  timeRangeContains,
  uses12Hour,
  type AdwTimeRange,
} from './time-range';

// Internal: shared stylesheets, loaded once (decision 0071). Not public API.
export { __AdwTimeEntryStyles } from './time-entry-styles';
