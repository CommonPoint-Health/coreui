// SPDX-License-Identifier: LGPL-3.0-or-later
import { hasModifierKey } from '@angular/cdk/keycodes';

/** Whether the platform's primary modifier is ⌘ (Apple systems), as CpuiShortcutLabel decides it. Internal shared foundation. */
export function __isApplePlatform(navigator: { platform?: string } | undefined): boolean {
  return /Mac|iPhone|iPad/.test(navigator?.platform ?? '');
}

/** Whether only the primary modifier of Ctrl / ⌘ is held (GTK's <Primary>). Internal shared foundation. */
export function __isPrimaryModifier(event: KeyboardEvent, apple: boolean): boolean {
  return apple ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
}

/** A printable character typed without Ctrl, ⌘ or Alt: what starts a search (GtkSearchEntry key capture). Internal shared foundation. */
export function __isTypeToSearchKey(event: KeyboardEvent): boolean {
  return !hasModifierKey(event, 'ctrlKey', 'metaKey', 'altKey') && event.key.length === 1 && event.key !== ' ';
}

/** Whether a key or pointer event's target edits text itself. Internal shared foundation. */
export function __isEditable(el: EventTarget | null): boolean {
  return (
    el instanceof HTMLElement &&
    (el.isContentEditable || el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement)
  );
}
