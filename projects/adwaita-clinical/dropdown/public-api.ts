// SPDX-License-Identifier: LGPL-3.0-or-later
export { AdwDropdown } from './dropdown';
export { type DropdownSearchMatchMode } from './dropdown-base';
export { AdwOption } from './option';

// Internal: for other adwaita-clinical entry points (combo row). Not public API.
export {
  DropdownController as ɵDropdownController,
  type DropdownHost as ɵDropdownHost,
  type DropdownPopupConfig as ɵDropdownPopupConfig,
} from './dropdown-base';
export { NONE_LABEL as ɵNONE_LABEL, SEARCH_PLACEHOLDER as ɵSEARCH_PLACEHOLDER } from './dropdown';
export { ADW_OPTION_PARENT as ɵADW_OPTION_PARENT } from './option';
