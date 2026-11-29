// SPDX-License-Identifier: LGPL-3.0-or-later
export { AdwDropdown } from './dropdown';
export { AdwMultiCombo } from './multi-combo';
export { type DropdownSearchMatchMode } from './dropdown-base';
export { AdwOption, AdwOptionSection } from './option';

// Internal: for other adwaita-clinical entry points (combo row). Not public API.
export {
  DropdownController as __DropdownController,
  type SingleDropdownHost as __SingleDropdownHost,
  type DropdownPopupConfig as __DropdownPopupConfig,
} from './dropdown-base';
export { NONE_LABEL as __NONE_LABEL, SEARCH_PLACEHOLDER as __SEARCH_PLACEHOLDER } from './dropdown';
export { ADW_OPTION_PARENT as __ADW_OPTION_PARENT } from './option';

// Internal: shared stylesheets, loaded once (decision 0071). Not public API.
export { __AdwDropdownStyles } from './dropdown-styles';
