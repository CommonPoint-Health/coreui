// SPDX-License-Identifier: LGPL-3.0-or-later
export { CpuiShortcutLabel, parseAccelerator, type ShortcutPart } from './shortcut-label';
export {
  CpuiShortcutRegistry,
  CpuiShortcutsDialogService,
  provideShortcutsDialog,
  type ShortcutBindingOptions,
  type ShortcutHandler,
  type ShortcutsItem,
  type ShortcutsSection,
} from './shortcuts-dialog';
export { matchAccelerator } from './shortcut-match';

// Internal: shared stylesheets, loaded once (decision 0071). Not public API.
export { __CpuiShortcutsStyles } from './shortcuts-styles';
