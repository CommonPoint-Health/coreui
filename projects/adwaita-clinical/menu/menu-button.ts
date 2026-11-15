// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkmenubutton.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChildren,
  input,
} from '@angular/core';
import { AdwButtonContent, ɵAdwButtonBase } from 'adwaita-clinical/button';
import { AdwIcon, type IconName } from 'adwaita-clinical/icon';
import type { PopoverPosition } from 'adwaita-clinical/popover';
import { AdwPopover } from 'adwaita-clinical/popover';
import { AdwPopoverMenu, type MenuFocus } from './popover-menu';

/** GtkMenuButton:direction (GtkArrowType): where the popup opens, and the arrow drawn. */
export type MenuButtonDirection = 'down' | 'up' | 'start' | 'end' | 'none';

const POSITION: Record<MenuButtonDirection, PopoverPosition> = {
  down: 'below',
  none: 'below',
  up: 'above',
  start: 'start',
  end: 'end',
};

const ARROW: Record<MenuButtonDirection, IconName> = {
  // adw: menubutton arrow.none / .down / .up / .left / .right (_buttons.scss L456–473)
  none: 'open-menu-symbolic',
  down: 'pan-down-symbolic',
  up: 'pan-up-symbolic',
  start: 'pan-start-symbolic',
  end: 'pan-end-symbolic',
};

/**
 * A button that opens a popover menu or a popover (GtkMenuButton; APG Menu
 * Button).
 *
 * ```html
 * <button adw-menu-button iconName="open-menu-symbolic" aria-label="Main menu" [menu]="main"></button>
 * <button adw-menu-button label="Sort" [menu]="sort"></button>
 * <button adw-menu-button iconName="dialog-information-symbolic" aria-label="Info" [popover]="info"></button>
 * ```
 *
 * With a label it shows the direction arrow (`pan-down`); with only an icon,
 * not unless `alwaysShowArrow`; with neither, just the arrow. Looks pressed
 * while open. Click, Enter or Space toggle the menu; Down / Up open it on its
 * first / last item. `primary` opens it with F10 from anywhere in the page.
 * Takes the button inputs (`flat`, `circular`, `pill`, `variant`, `osd` …).
 */
@Component({
  selector: 'button[adw-menu-button]',
  exportAs: 'adwMenuButton',
  imports: [AdwIcon],
  styleUrls: ['../button/button.scss', './menu-button.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-menu-button popup',
    '[class.arrow-button]': 'showArrow() && !onlyArrow()',
    '[attr.aria-haspopup]': 'popover() ? "dialog" : "menu"',
    '[attr.aria-expanded]': 'isOpen()',
    '[attr.aria-controls]': 'isOpen() ? controls() : null',
    '[attr.data-ac-open]': 'isOpen() ? "" : null',
    '[attr.aria-keyshortcuts]': 'primary() ? "F10" : null',
    '(click)': 'onClick($event)',
    '(keydown)': 'onKeydown($event)',
    '(document:keydown.f10)': 'onPrimaryKey($event)',
  },
  template: `
    @if (iconName()) {
      <adw-icon [name]="iconName()!" />
    }
    @if (label()) {
      <span class="label">{{ label() }}</span>
    }
    <ng-content />
    @if (showArrow()) {
      <adw-icon class="arrow" [name]="arrowIcon()" />
    }
  `,
})
export class AdwMenuButton extends ɵAdwButtonBase {
  /** The menu to open (GtkMenuButton:menu-model). */
  readonly menu = input<AdwPopoverMenu | null>(null);
  /** A popover to open instead of a menu (GtkMenuButton:popover). */
  readonly popover = input<AdwPopover | null>(null);
  /** An icon instead of a label (GtkMenuButton:icon-name). Icon-only buttons need an `aria-label`. */
  readonly iconName = input<IconName | null>(null);
  /** The button text (GtkMenuButton:label). */
  readonly label = input<string | null>(null);
  /** Where the popup opens; also the arrow's direction (GtkMenuButton:direction, default down). */
  readonly direction = input<MenuButtonDirection>('down');
  /** Show the arrow next to an icon or projected content (GtkMenuButton:always-show-arrow). */
  readonly alwaysShowArrow = input(false, { transform: booleanAttribute });
  /** The app's main menu: F10 opens it (GtkMenuButton:primary). */
  readonly primary = input(false, { transform: booleanAttribute });

  private readonly childIcons = contentChildren(AdwIcon);
  private readonly childContents = contentChildren(AdwButtonContent);
  /** Nothing but the arrow: no icon, label or projected icon / content. */
  protected readonly onlyArrow = computed(
    () => !this.iconName() && !this.label() && !this.childIcons().length && !this.childContents().length,
  );
  /** gtkmenubutton.c update_arrow. */
  protected readonly showArrow = computed(
    () =>
      this.onlyArrow() ||
      ((!!this.label() || this.alwaysShowArrow()) && this.direction() !== 'none'),
  );
  protected readonly arrowIcon = computed(() => ARROW[this.direction()]);

  /** gtkmenubutton.c update_style_classes. */
  protected override readonly kind = computed<'text' | 'image' | 'image-text'>(() => {
    if (this.childContents().length) return 'image-text';
    const icon = !!this.iconName() || this.childIcons().length > 0 || this.onlyArrow();
    const text = !!this.label();
    if (icon && text) return 'image-text';
    return text ? 'text' : 'image';
  });

  /** Whether this button's popup is open. */
  readonly isOpen = computed(() => {
    const menu = this.menu();
    if (menu) return menu.isOpen() && menu.anchor() === this.el;
    const popover = this.popover();
    return !!popover && popover.open() && popover.anchorElement() === this.el;
  });

  protected readonly controls = computed(() => this.menu()?.id() ?? this.popover()?.id ?? null);

  /** Opens the popup. */
  open(focus: MenuFocus = 'first'): void {
    if (this.isDisabled()) return;
    const position = POSITION[this.direction()];
    const menu = this.menu();
    if (menu) {
      menu.show(this.el, focus, position);
      return;
    }
    const popover = this.popover();
    if (popover) {
      popover.ɵposition.set(position);
      popover.show(this.el, focus === 'none' ? 'none' : focus);
    }
  }

  /** Closes the popup. */
  close(): void {
    if (!this.isOpen()) return;
    this.menu()?.close();
    this.popover()?.hide();
  }

  protected onClick(event: Event): void {
    if (this.isOpen()) {
      this.close();
      return;
    }
    // A click focuses the menu (no item highlighted, as GTK); Enter / Space focus the first item (APG).
    this.open((event as MouseEvent).detail === 0 ? 'first' : this.popover() ? 'first' : 'none');
  }

  protected onKeydown(e: Event): void {
    const event = e as KeyboardEvent;
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    this.open(event.key === 'ArrowDown' ? 'first' : 'last');
  }

  protected onPrimaryKey(event: Event): void {
    if (!this.primary() || event.defaultPrevented || this.isOpen()) return;
    event.preventDefault();
    this.el.focus();
    this.open('first');
  }
}
