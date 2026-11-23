// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkpopovermenubar.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  ViewEncapsulation,
  computed,
  contentChildren,
  forwardRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { Directionality } from '@angular/cdk/bidi';
import { AdwPopoverMenu, type MenuFocus } from './popover-menu';

/**
 * An item of a menu bar (GtkPopoverMenuBarItem): opens its menu below it.
 * Role menuitem with a popup.
 */
@Directive({
  selector: 'button[adw-menu-bar-item]',
  exportAs: 'adwMenuBarItem',
  host: {
    class: 'adw-menu-bar-item',
    type: 'button',
    role: 'menuitem',
    'aria-haspopup': 'menu',
    '[attr.aria-expanded]': 'isOpen()',
    '[attr.tabindex]': 'bar.tabStop() === this ? 0 : -1',
    '[class.has-open-popup]': 'isOpen()',
    '(click)': 'bar.toggle(this)',
    '(keydown)': 'bar.onKeydown(this, $event)',
    '(pointerenter)': 'bar.hovered(this)',
    '(focus)': 'bar.focused(this)',
  },
})
export class AdwMenuBarItem {
  protected readonly bar = inject(forwardRef(() => AdwMenuBar));
  readonly element = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
  /** The menu this item opens. */
  readonly menu = input.required<AdwPopoverMenu>();
  readonly isOpen = computed(() => this.menu().isOpen() && this.menu().anchor() === this.element);
}

/**
 * A menu bar (GtkPopoverMenuBar; APG Menubar).
 *
 * ```html
 * <adw-menu-bar aria-label="Application">
 *   <button adw-menu-bar-item [menu]="file">File</button>
 *   <button adw-menu-bar-item [menu]="edit">Edit</button>
 * </adw-menu-bar>
 * <adw-popover-menu #file>…</adw-popover-menu>
 * ```
 *
 * One tab stop; Left / Right move between items (mirrored in RTL), Home /
 * End to the ends; Down, Enter or Space open the item's menu on its first
 * item, Up on its last. In an open menu Left / Right go to the neighbouring
 * menu, and moving the pointer to another item opens its menu. Submenus open
 * to the side (GTK_POPOVER_MENU_NESTED); Left or Escape closes one.
 */
@Component({
  selector: 'adw-menu-bar',
  exportAs: 'adwMenuBar',
  styleUrl: './menu-bar.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-menu-bar',
    role: 'menubar',
  },
  template: '<ng-content />',
})
export class AdwMenuBar {
  private readonly dir = inject(Directionality, { optional: true });
  private readonly items = contentChildren(AdwMenuBarItem);
  private readonly focusedItem = signal<AdwMenuBarItem | null>(null);
  /** The item in the tab order: the last focused one, or the first. */
  readonly tabStop = computed(() => {
    const items = this.items();
    const f = this.focusedItem();
    return f && items.includes(f) ? f : (items[0] ?? null);
  });

  private readonly bar = {
    move: (menu: AdwPopoverMenu, delta: 1 | -1) => {
      const from = this.items().find((i) => i.menu() === menu);
      if (!from) return;
      menu.close();
      const next = this.step(from, delta);
      next.element.focus();
      this.open(next, 'first');
    },
  };

  /** The item whose menu is open, if any. */
  private openItem(): AdwMenuBarItem | undefined {
    return this.items().find((i) => i.isOpen());
  }

  /** Internal. */
  toggle(item: AdwMenuBarItem): void {
    if (item.isOpen()) item.menu().close();
    else this.open(item, 'first');
  }

  /** Internal: switches menus on hover while one is open (item_enter_cb). */
  hovered(item: AdwMenuBarItem): void {
    const open = this.openItem();
    if (!open || open === item) return;
    open.menu().close();
    item.element.focus();
    this.open(item, 'none');
  }

  /** Internal. */
  focused(item: AdwMenuBarItem): void {
    this.focusedItem.set(item);
  }

  /** Internal. */
  onKeydown(item: AdwMenuBarItem, event: KeyboardEvent): void {
    const rtl = this.dir?.value === 'rtl';
    const items = this.items();
    let target: AdwMenuBarItem | undefined;
    switch (event.key) {
      case 'ArrowRight':
        target = this.step(item, rtl ? -1 : 1);
        break;
      case 'ArrowLeft':
        target = this.step(item, rtl ? 1 : -1);
        break;
      case 'Home':
        target = items[0];
        break;
      case 'End':
        target = items.at(-1);
        break;
      case 'ArrowDown':
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.open(item, 'first');
        return;
      case 'ArrowUp':
        event.preventDefault();
        this.open(item, 'last');
        return;
      default:
        return;
    }
    event.preventDefault();
    target?.element.focus();
  }

  private step(from: AdwMenuBarItem, delta: 1 | -1): AdwMenuBarItem {
    const items = this.items();
    const i = items.indexOf(from);
    return items[(i + delta + items.length) % items.length]!;
  }

  private open(item: AdwMenuBarItem, focus: MenuFocus): void {
    const menu = item.menu();
    menu.__bar = this.bar;
    // gtkpopovermenubar.c: below, no arrow, start-aligned, nested submenus.
    menu.show(item.element, focus, 'below', { nested: true, hasArrow: false, align: 'start' });
  }
}
