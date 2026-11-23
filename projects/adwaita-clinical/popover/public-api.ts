// SPDX-License-Identifier: LGPL-3.0-or-later
export {
  AdwPopover,
  AdwPopoverContent,
  AdwPopoverTrigger,
  type PopoverAlign,
  type PopoverFocus,
  type PopoverPosition,
} from './popover';

// Internal: for other adwaita-clinical entry points (menu, dropdown). Not public API.
export { popoverPositions as __popoverPositions, popoverSide as __popoverSide } from './popover';
