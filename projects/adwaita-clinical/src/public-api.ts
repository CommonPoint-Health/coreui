// SPDX-License-Identifier: LGPL-3.0-or-later
//
// Root entry point `adwaita-clinical`: app-wide services (theme, accent,
// density, font, breakpoint), their injection tokens and provide…() helper.
// Components live in secondary entry points (`adwaita-clinical/button` …).

export { provideAdwaitaClinical, type AdwaitaClinicalConfig } from './lib/config';
export { ThemeService, type ColorScheme, type Contrast, type SystemColorScheme } from './lib/theme';
export {
  AccentService,
  ACCENT_CONFIG,
  GNOME_ACCENTS,
  SYSTEM_ACCENT,
  type AccentConfig,
  type GnomeAccent,
} from './lib/accent';
export { type AccentAaPolicy } from './lib/color';
export { type Rgba as __Rgba, parseHex as __parseHex, toHex as __toHex } from './lib/color';
export { DENSITY_LEVELS, DensityService, nearestDensity, type Density } from './lib/density';
export { FontService, type DocumentFont } from './lib/font';
export {
  ACCENT_STORAGE,
  DENSITY_STORAGE,
  FONT_STORAGE,
  THEME_STORAGE,
  LocalPreferenceStorage,
  type PreferenceStorage,
} from './lib/preference-storage';
export {
  ADW_BREAKPOINT_HOST,
  AdwBreakpoint,
  BreakpointService,
  __SizeBreakpointHost,
  type AdwBreakpointHost,
} from './lib/breakpoint';
export {
  ADW_BREAKPOINTS,
  BreakpointConditionError,
  breakpointLengthToPx,
  resolveBreakpointCondition,
  type BreakpointName,
  evaluateBreakpointCondition,
  parseBreakpointCondition,
  type BreakpointCondition,
  type BreakpointSize,
  type BreakpointUnit,
} from './lib/breakpoint-condition';
export { __uniqueId } from './lib/unique-id';
export { __optionalNumber } from './lib/optional-number';
export { __twoWay } from './lib/two-way';
export { __trackInvalid } from './lib/track-invalid';
export { __rootFontSize } from './lib/root-attribute';
export {
  __isApplePlatform,
  __isEditable,
  __isPrimaryModifier,
  __isTypeToSearchKey,
} from './lib/keyboard';
export { __tabbables } from './lib/tabbable';
export { __AdwValidatingValueAccessor, __AdwValueAccessor } from './lib/value-accessor';
export { __isRendered, __observeResize, type __ObserveResizeOptions } from './lib/resize-observer';
export { AdwDisabledLink as __AdwDisabledLink } from './lib/disabled-link';
export {
  AdwDropTarget,
  DROP_ACTIVATE_DELAY,
  type AdwDropEvent,
  type DropEffect,
} from './lib/drop-target';
export {
  STATUS_VARIANTS,
  __STATUS_ICONS,
  __readStatus,
  __statusClass,
  __statusLabel,
  type StatusVariant,
} from './lib/status';
export {
  ADW_OVERRIDABLE,
  __ADW_OVERRIDE_PRESENTER,
  __overrideDescription,
  type AdwOverridable,
} from './lib/override';
export { __loadStyles } from './lib/load-styles';
