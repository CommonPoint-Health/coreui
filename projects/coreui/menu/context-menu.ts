// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkcolorswatch.c and libadwaita src/adw-tab-box.c ("menu.popup": secondary
// click, long press, Shift+F10, Menu) (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { Directive, ElementRef, inject, input, output } from '@angular/core';
import type { CpuiPopoverMenu } from './popover-menu';
import { hasModifierKey } from '@angular/cdk/keycodes';

/** Shift+F10 or the Menu key: GTK's "menu.popup" keys. */
export function isContextMenuKey(event: KeyboardEvent): boolean {
  if (hasModifierKey(event, 'altKey', 'ctrlKey', 'metaKey')) return false;
  return (event.key === 'F10' && event.shiftKey) || (event.key === 'ContextMenu' && !event.shiftKey);
}

/**
 * Opens an `cpui-popover-menu` as the host's context menu: on a right click
 * (and the long press touch browsers turn into one), Shift+F10 or the Menu key,
 * under the host, start-aligned and without an arrow, as GTK pops up context
 * menus (decision 0040).
 *
 * ```html
 * <button cpui-button [cpuiContextMenu]="menu" [cpuiContextMenuContext]="item" (menuOpened)="current = $event">…</button>
 * <cpui-popover-menu #menu>…</cpui-popover-menu>
 * ```
 *
 * The keyboard opens the menu with its first item focused; the pointer with
 * none. Without a menu the browser's own context menu is left alone. The host
 * gets no `aria-haspopup`: activating it does something else.
 */
@Directive({
  selector: '[cpuiContextMenu]',
  exportAs: 'cpuiContextMenu',
  host: {
    'data-cpui-context-menu': '',
    '(contextmenu)': 'onContextMenu($event)',
    '(keydown)': 'onKeydown($event)',
  },
})
export class CpuiContextMenu {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** The menu to open. */
  readonly menu = input<CpuiPopoverMenu | null | undefined>(null, { alias: 'cpuiContextMenu' });
  /** A value the menu acts on, passed to `menuOpened` (GTK's setup-menu). */
  readonly context = input<unknown>(undefined, { alias: 'cpuiContextMenuContext' });
  /** The menu is about to open, with the context. */
  readonly menuOpened = output<unknown>();
  /** The menu closed. */
  readonly menuClosed = output<void>();

  /** Opens the menu under the host. False without a menu. */
  open(origin: 'keyboard' | 'mouse' = 'keyboard'): boolean {
    const menu = this.menu();
    if (!menu) return false;
    if (menu.isOpen()) return true;
    this.menuOpened.emit(this.context());
    const subscription = menu.closed.subscribe(() => {
      subscription.unsubscribe();
      this.menuClosed.emit();
    });
    menu.show(this.host, origin === 'keyboard' ? 'first' : 'none', 'below', { hasArrow: false, align: 'start' });
    return true;
  }

  protected onContextMenu(event: MouseEvent): void {
    if (this.open('mouse')) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.target !== this.host || !isContextMenuKey(event)) return;
    if (this.open('keyboard')) {
      event.preventDefault();
      event.stopPropagation();
    }
  }
}
