// SPDX-License-Identifier: LGPL-3.0-or-later
export { AdwShortcutLabel, parseAccelerator, type ShortcutPart } from './shortcut-label';
export {
  AdwShortcutRegistry,
  AdwShortcutsDialogService,
  provideShortcutsDialog,
  type ShortcutBindingOptions,
  type ShortcutHandler,
  type ShortcutsItem,
  type ShortcutsSection,
} from './shortcuts-dialog';
export { matchAccelerator } from './shortcut-match';
