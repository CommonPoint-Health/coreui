// SPDX-License-Identifier: LGPL-3.0-or-later
export { CpuiDropdown } from './dropdown';
export { CpuiMultiCombo } from './multi-combo';
export { type DropdownSearchMatchMode } from './dropdown-base';
export { CpuiOption, CpuiOptionSection } from './option';

// Internal: for other commonpoint-health-coreui entry points (combo row). Not public API.
export {
  DropdownController as __DropdownController,
  type SingleDropdownHost as __SingleDropdownHost,
  type DropdownPopupConfig as __DropdownPopupConfig,
} from './dropdown-base';
export { NONE_LABEL as __NONE_LABEL, SEARCH_PLACEHOLDER as __SEARCH_PLACEHOLDER } from './dropdown';
export { CPUI_OPTION_PARENT as __CPUI_OPTION_PARENT } from './option';

// Internal: shared stylesheets, loaded once (decision 0071). Not public API.
export { __CpuiDropdownStyles } from './dropdown-styles';
