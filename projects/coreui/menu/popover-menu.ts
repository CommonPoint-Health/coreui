// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkpopovermenu.c, gtk/gtkmodelbutton.c and gtk/gtkmenusectionbox.c
// (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  DestroyRef,
  ElementRef,
  Injector,
  ViewContainerRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChildren,
  forwardRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FocusKeyManager, FocusableOption } from '@angular/cdk/a11y';
import { Directionality } from '@angular/cdk/bidi';
import { CpuiIcon, type IconName } from 'commonpoint-health-coreui/icon';
import { __uniqueId as uniqueId, __twoWay } from 'commonpoint-health-coreui';
import { CpuiPopover, type PopoverAlign, type PopoverPosition } from 'commonpoint-health-coreui/popover';
import { ContentObserver } from '@angular/cdk/observers';
import { hasModifierKey } from '@angular/cdk/keycodes';

/** How a menu was opened: keyboard opening focuses an item, a click focuses the menu. */
export type MenuFocus = 'first' | 'last' | 'none';

type ItemKind = 'normal' | 'check' | 'radio';

/**
 * How a section shows its items (the GMenu section's `display-hint`,
 * gtkmenusectionbox.c): `inline-buttons` puts them in a row of flat icon
 * buttons after the section label; `circular-buttons` in a row of circular
 * icon buttons.
 */
export type MenuSectionDisplayHint = 'inline-buttons' | 'circular-buttons';

/** Anything that groups radio items: a section, or the menu itself. */
abstract class RadioScope {
  abstract readonly radios: () => readonly CpuiMenuItem[];
  /** Unchecks the other radios of the scope. */
  select(item: CpuiMenuItem): void {
    for (const radio of this.radios()) if (radio !== item && radio.ownScope() === this) radio.checkedState.set(false);
  }
}

/**
 * An item of a popover menu (GtkModelButton): `button[cpui-menu-item]`,
 * `button[cpui-menu-item-check]` (role menuitemcheckbox) or
 * `button[cpui-menu-item-radio]` (role menuitemradio). `a[cpui-menu-item]`
 * navigates.
 *
 * ```html
 * <button cpui-menu-item accel="Ctrl+N" (activated)="newWindow()">New Window</button>
 * <button cpui-menu-item-check [(checked)]="showGrid">Show Grid</button>
 * <button cpui-menu-item [submenu]="zoom">Zoom</button>
 * ```
 *
 * Activating an item closes the menu (GTK); a submenu item slides its submenu
 * in instead. Radios are exclusive within their section, or within the menu
 * outside sections.
 */
@Component({
  selector:
    'button[cpui-menu-item], a[cpui-menu-item], button[cpui-menu-item-check], button[cpui-menu-item-radio]',
  exportAs: 'cpuiMenuItem',
  imports: [CpuiIcon],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-menu-item',
    '[class.check]': 'kind === "check"',
    '[class.radio]': 'kind === "radio"',
    // gtkmenusectionbox.c: items of inline / circular sections are iconic
    // model buttons (`button.image-button.model`), flat or circular.
    '[class.model]': '!!hint()',
    '[class.flat]': 'hint() === "inline-buttons"',
    '[class.circular]': 'hint() === "circular-buttons"',
    '[class.image-button]': 'showIcon()',
    // gtkmodelbutton.c update_tooltip: an iconic button's label is its tooltip.
    '[attr.title]': 'showIcon() ? labelText() || null : null',
    '[attr.role]': 'role',
    '[attr.type]': 'isButton ? "button" : null',
    tabindex: '-1',
    '[attr.aria-checked]': 'kind === "normal" ? null : checkedState()',
    '[attr.aria-disabled]': 'disabled() ? "true" : null',
    // A static `disabled` attribute would make the native button unfocusable.
    '[attr.disabled]': 'null',
    '[attr.aria-haspopup]': 'submenu() ? "menu" : null',
    '[attr.aria-keyshortcuts]': 'keyshortcuts()',
    '(click)': 'onClick($event)',
    '(pointerenter)': 'onPointerEnter($event)',
    '(focus)': 'onFocus()',
  },
  template: `
    @if (showIcon()) {
      <!-- gtkmodelbutton.c: an iconic button shows only its icon; the label names it (visually hidden). -->
      <cpui-icon [name]="iconName()!" />
    } @else if (kind !== 'normal' && !hint()) {
      <span class="indicator" [class.check]="kind === 'check'" [class.radio]="kind === 'radio'" aria-hidden="true"></span>
    }
    <span class="label"><ng-content /></span>
    @if (accel() && !showIcon()) {
      <span class="accelerator" aria-hidden="true">{{ accel() }}</span>
    }
    @if (submenu() && !hint()) {
      <cpui-icon class="arrow" name="go-next-symbolic" />
    }
  `,
})
export class CpuiMenuItem {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly menu = inject(forwardRef(() => CpuiPopoverMenu));
  private readonly section = inject(forwardRef(() => CpuiMenuSection), { optional: true });

  protected readonly isButton = this.el.tagName === 'BUTTON';
  readonly kind: ItemKind = this.el.hasAttribute('cpui-menu-item-check')
    ? 'check'
    : this.el.hasAttribute('cpui-menu-item-radio')
      ? 'radio'
      : 'normal';
  protected readonly role = { normal: 'menuitem', check: 'menuitemcheckbox', radio: 'menuitemradio' }[this.kind];

  /** Check and radio items: whether the item is on. */
  readonly checked = input(false, { transform: booleanAttribute });
  readonly checkedChange = output<boolean>();
  /** Current `checked`: follows the input; `set()` changes it from code and emits `checkedChange`. */
  readonly checkedState = __twoWay(this.checked, this.checkedChange);
  /** Disabled items stay focusable (APG Menu) but do nothing. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shortcut text shown at the end, dimmed (GtkModelButton:accel), e.g. `Ctrl+N`. */
  readonly accel = input<string | null>(null);
  /** `aria-keyshortcuts` for the shortcut, in ARIA's format (`Control+N`). */
  readonly keyshortcuts = input<string | null>(null);
  /** A menu that slides in when this item is activated (GtkPopoverMenu sliding submenu). */
  readonly submenu = input<CpuiPopoverMenu | null>(null);
  /**
   * The icon an item shows in an `inline-buttons` or `circular-buttons`
   * section (GMenu `verb-icon`). The label stays as the accessible name and
   * the tooltip. Ignored in other sections.
   */
  readonly iconName = input<IconName | null>(null);
  /** Emitted when the item is activated (not for submenu items). */
  readonly activated = output<void>();

  /** The section's display hint: set when the item is a button in a row. */
  protected readonly hint = computed(() => this.section?.displayHint() ?? null);
  /** gtkmodelbutton.c: an iconic button with an icon shows only the icon. */
  protected readonly showIcon = computed(() => !!this.hint() && !!this.iconName());
  /** The label's text, for the tooltip of icon-only items. */
  protected readonly labelText = signal('');

  constructor() {
    const destroyRef = inject(DestroyRef);
    const contentObserver = inject(ContentObserver);
    afterNextRender(() => {
      const label = this.el.querySelector('.label');
      if (!label) return;
      const read = () => this.labelText.set(label.textContent?.trim() ?? '');
      read();
      const sub = contentObserver.observe(label).subscribe(read);
      destroyRef.onDestroy(() => sub.unsubscribe());
    });
  }

  /** Internal: the section whose row this item is in, when it is a button in a row. */
  __row(): CpuiMenuSection | null {
    return this.hint() ? this.section : null;
  }

  /** Internal: the item's element (nested submenus point at it). */
  get __element(): HTMLElement {
    return this.el;
  }

  /** The scope radios are exclusive in. */
  ownScope(): RadioScope {
    return this.section ?? this.menu;
  }

  focus(): void {
    this.el.focus();
  }

  getLabel(): string {
    return this.el.querySelector('.label')?.textContent?.trim() ?? '';
  }

  /** Activates the item, as a click does. */
  activate(origin: 'keyboard' | 'mouse' = 'keyboard'): void {
    if (this.disabled()) return;
    const submenu = this.submenu();
    if (submenu) {
      this.menu.__openSubmenu(submenu, this, origin);
      return;
    }
    if (this.kind === 'check') this.checkedState.set(!this.checkedState());
    if (this.kind === 'radio') {
      this.checkedState.set(true);
      this.ownScope().select(this);
    }
    this.activated.emit();
    this.menu.__root().close();
  }

  protected onClick(event: Event): void {
    if (this.disabled()) {
      event.preventDefault();
      return;
    }
    // detail 0: Enter / Space on the native button.
    this.activate((event as MouseEvent).detail === 0 ? 'keyboard' : 'mouse');
  }

  protected onFocus(): void {
    this.menu.__itemFocused(this);
  }

  protected onPointerEnter(event: Event): void {
    // GTK selects the item under the pointer; in nested menus (menu bars) it
    // also opens its submenu, or closes the one open from another item.
    if ((event as PointerEvent).pointerType !== 'mouse') return;
    this.menu.__setActive(this);
    this.menu.__hovered(this);
  }
}

/**
 * A section of a popover menu (a GMenu section): separated from what comes
 * before it, with an optional title (`label.title`). Role group, named by
 * the title. Radio items are exclusive within a section.
 *
 * With a `displayHint` the items form a row of icon buttons (give each an
 * `iconName`; its label names it and is its tooltip):
 *
 * ```html
 * <cpui-menu-section label="Edit" displayHint="inline-buttons">
 *   <button cpui-menu-item iconName="edit-cut-symbolic">Cut</button>
 *   <button cpui-menu-item iconName="edit-copy-symbolic">Copy</button>
 * </cpui-menu-section>
 * ```
 *
 * `inline-buttons` shows the label at the row's start (not as a bold
 * title) and flat buttons at its end; `circular-buttons` spreads circular
 * buttons over the row. Up / Down move between rows (landing on a row's
 * first button), Left / Right along a row.
 */
@Component({
  selector: 'cpui-menu-section',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-menu-section',
    role: 'group',
    '[attr.aria-labelledby]': 'label() ? titleId : null',
  },
  template: `
    <div class="separator" role="separator"></div>
    @if (label() && displayHint() !== 'inline-buttons') {
      <span class="title" [id]="titleId">{{ label() }}</span>
    }
    <!-- gtkmenusectionbox.c: the item box, horizontal for inline / circular buttons. -->
    <div class="items" [class.inline-buttons]="displayHint() === 'inline-buttons'"
         [class.circular-buttons]="displayHint() === 'circular-buttons'">
      @if (label() && displayHint() === 'inline-buttons') {
        <span class="title" [id]="titleId">{{ label() }}</span>
      }
      <ng-content />
    </div>
  `,
})
export class CpuiMenuSection extends RadioScope {
  /** The section title (GMenu section label). */
  readonly label = input<string | null>(null);
  /** Show the items as a row of icon buttons (GMenu `display-hint`). */
  readonly displayHint = input<MenuSectionDisplayHint | null>(null);
  protected readonly titleId = uniqueId('cpui-menu-section');
  private readonly items = contentChildren(CpuiMenuItem, { descendants: true });
  readonly radios = () => this.items().filter((item) => item.kind === 'radio');
}

/** The back item at the top of a slid-in submenu (GTK_BUTTON_ROLE_TITLE). */
/**
 * The key manager's view of a menu item. CpuiMenuItem's `disabled` is a signal input, which
 * FocusableOption's boolean `disabled` does not accept; disabled items stay focusable anyway.
 */
class MenuItemKey implements FocusableOption {
  constructor(readonly item: CpuiMenuItem) {}
  focus(): void {
    this.item.focus();
  }
  getLabel(): string {
    return this.item.getLabel();
  }
}

class BackItem implements FocusableOption {
  disabled = false;
  constructor(private readonly el: () => HTMLElement | undefined) {}
  focus(): void {
    this.el()?.focus();
  }
  getLabel(): string {
    return this.el()?.textContent?.trim() ?? '';
  }
}

/**
 * A popover menu (GtkPopoverMenu; APG Menu), opened by a menu button or with
 * `show(anchor)`.
 *
 * ```html
 * <button cpui-menu-button iconName="open-menu-symbolic" aria-label="Main menu" [menu]="main"></button>
 * <cpui-popover-menu #main aria-label="Main menu">
 *   <button cpui-menu-item accel="Ctrl+N">New Window</button>
 *   <cpui-menu-section>
 *     <button cpui-menu-item [submenu]="zoom">Zoom</button>
 *   </cpui-menu-section>
 * </cpui-popover-menu>
 * <cpui-popover-menu #zoom label="Zoom">…</cpui-popover-menu>
 * ```
 *
 * Submenus slide in within the same popover, with a back item at the top
 * (GTK's default, GTK_POPOVER_MENU_SLIDING). Keys: Up / Down / Home / End
 * and typeahead move, Enter / Space activate, Right (Left in RTL) opens a
 * submenu and Left goes back, Escape and Tab close the menu.
 */
@Component({
  selector: 'cpui-popover-menu',
  exportAs: 'cpuiPopoverMenu',
  imports: [CpuiIcon],
  styleUrl: './menu.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-popover-menu',
    role: 'menu',
    tabindex: '-1',
    '[id]': 'id()',
    '[attr.aria-label]': 'ariaLabel() ?? (ariaLabelledby() ? null : label())',
    '[attr.aria-labelledby]': 'ariaLabelledby()',
    '(keydown)': 'onKeydown($event)',
  },
  template: `
    @if (showBack()) {
      <button #backButton class="cpui-menu-item title" role="menuitem" type="button" tabindex="-1" (click)="back()"
              (pointerenter)="onBackPointerEnter($event)">
        <cpui-icon class="arrow" name="go-previous-symbolic" />
        <span class="label">{{ label() }}</span>
      </button>
      <div class="separator" role="separator"></div>
    }
    <ng-content />
  `,
})
export class CpuiPopoverMenu extends RadioScope {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly vcr = inject(ViewContainerRef);
  private readonly injector = inject(Injector);
  private readonly dir = inject(Directionality);

  readonly id = input(uniqueId('cpui-popover-menu'));
  /** Title of a submenu, shown on its back item (GMenu submenu label). Also names the menu. */
  readonly label = input<string | null>(null);
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
  /** Emitted when the menu closes. */
  readonly closed = output<void>();

  private readonly items = contentChildren(CpuiMenuItem, { descendants: true });
  readonly radios = () => this.items().filter((item) => item.kind === 'radio');
  private readonly backButton = viewChild<ElementRef<HTMLElement>>('backButton');
  private readonly backItem = new BackItem(() => this.backButton()?.nativeElement);

  /** Set while this menu is shown as a submenu of another (slid in, or nested). */
  protected readonly parent = signal<CpuiPopoverMenu | null>(null);
  /** GTK_POPOVER_MENU_NESTED: submenus open in their own popovers to the side (menu bars). */
  private readonly nested = signal(false);
  protected readonly showBack = computed(() => !!this.parent() && !this.nested());
  /** The nested submenu open from this menu. */
  private openChild: CpuiPopoverMenu | null = null;
  /** Internal: the menu bar this menu was opened from (Left / Right move along it). */
  __bar: { move(menu: CpuiPopoverMenu, delta: 1 | -1): void } | null = null;
  private rootMenu: CpuiPopoverMenu = this;
  private returnItem: CpuiMenuItem | null = null;
  private popoverRef: ComponentRef<CpuiPopover> | null = null;
  private readonly popoverSig = signal<CpuiPopover | null>(null);

  // Disabled items stay focusable (APG Menu): the key manager skips nothing,
  // so the items' `disabled` input (a signal, not FocusableOption's boolean)
  // is never read by it.
  private readonly itemKeys = new WeakMap<CpuiMenuItem, MenuItemKey>();
  private readonly options = computed<(BackItem | MenuItemKey)[]>(() => [
    ...(this.showBack() ? [this.backItem] : []),
    ...this.items().map((item) => this.keyOf(item)),
  ]);
  private readonly keys = new FocusKeyManager(this.options, this.injector)
    .withWrap()
    .withTypeAhead()
    .withHomeAndEnd()
    .skipPredicate(() => false);

  /** Whether the menu's popover is open. */
  readonly isOpen = computed(() => this.popoverSig()?.openState() ?? false);
  /** The element the open menu points at. */
  readonly anchor = computed(() => (this.isOpen() ? (this.popoverSig()?.anchorElement() ?? null) : null));

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => {
      this.keys.destroy();
      this.popoverRef?.destroy();
    });
  }

  /**
   * Opens the menu at `anchor`. Menu bars pass `nested` (submenus cascade),
   * no arrow and start alignment, as gtkpopovermenubar.c.
   */
  show(
    anchor: HTMLElement,
    focus: MenuFocus = 'first',
    position: PopoverPosition = 'below',
    options: { nested?: boolean; hasArrow?: boolean; align?: PopoverAlign } = {},
  ): void {
    if (this.rootMenu !== this) this.reset();
    this.nested.set(!!options.nested);
    const ref = this.ensurePopover();
    const popover = ref.instance;
    popover.__position.set(position);
    popover.__align.set(options.align ?? 'center');
    ref.setInput('hasArrow', options.hasArrow ?? true);
    popover.__setElement(this.el);
    this.slide(this, null);
    popover.show(anchor, 'none');
    this.focusAfterRender(this, focus);
  }

  /** Closes the menu (and its nested submenus); focus goes back to the anchor. */
  close(): void {
    this.closeChild();
    this.popoverRef?.instance.hide();
  }

  /** Internal: the menu that owns the popover. */
  __root(): CpuiPopoverMenu {
    return this.rootMenu;
  }

  /** Internal: an item asks to open its submenu (slide it in, or open it nested). */
  __openSubmenu(submenu: CpuiPopoverMenu, from: CpuiMenuItem, origin: 'keyboard' | 'mouse'): void {
    if (this.nested()) {
      this.openNested(submenu, from, origin);
      return;
    }
    const root = this.rootMenu;
    submenu.rootMenu = root;
    submenu.parent.set(this);
    submenu.returnItem = from;
    root.popoverRef?.instance.__setElement(submenu.el);
    this.slide(submenu, 'forward');
    this.focusAfterRender(submenu, origin === 'keyboard' ? 'first' : 'none');
  }

  /** Goes back to the menu this submenu was opened from (slides back, or closes the nested popover). */
  back(): void {
    const parent = this.parent();
    if (!parent) return;
    if (this.nested()) {
      const item = this.returnItem;
      parent.closeChild();
      if (item) parent.__setActive(item);
      return;
    }
    this.rootMenu.popoverRef?.instance.__setElement(parent.el);
    this.slide(parent, 'back');
    const item = this.returnItem;
    afterNextRender(() => (item ? parent.__setActive(item) : parent.el.focus()), { injector: this.injector });
  }

  /** Internal: focuses an item (pointer over it). */
  __setActive(item: CpuiMenuItem): void {
    this.keys.setActiveItem(this.keyOf(item));
  }

  private keyOf(item: CpuiMenuItem): MenuItemKey {
    let key = this.itemKeys.get(item);
    if (!key) this.itemKeys.set(item, (key = new MenuItemKey(item)));
    return key;
  }

  /** Internal: keeps the key manager on the focused item. */
  __itemFocused(item: CpuiMenuItem): void {
    const option = this.keyOf(item);
    if (this.keys.activeItem !== option) this.keys.updateActiveItem(option);
  }

  /** Internal: the pointer is over an item of this menu (nested menus open / close submenus on hover). */
  __hovered(item: CpuiMenuItem): void {
    if (!this.nested()) return;
    const submenu = item.submenu();
    if (submenu && submenu === this.openChild) return;
    this.closeChild();
    if (submenu && !item.disabled()) this.openNested(submenu, item, 'mouse');
  }

  private openNested(submenu: CpuiPopoverMenu, from: CpuiMenuItem, origin: 'keyboard' | 'mouse'): void {
    if (this.openChild === submenu) {
      if (origin === 'keyboard') submenu.focusAfterRender(submenu, 'first');
      return;
    }
    this.closeChild();
    submenu.rootMenu = this.rootMenu;
    submenu.parent.set(this);
    submenu.returnItem = from;
    submenu.nested.set(true);
    const ref = submenu.ensurePopover();
    const popover = ref.instance;
    popover.__position.set('end');
    popover.__align.set('start');
    ref.setInput('hasArrow', false);
    popover.__setElement(submenu.el);
    popover.show(from.__element, 'none');
    this.openChild = submenu;
    // The nested box counts as this menu's (and its ancestors') for outside clicks and focus.
    const box = popover.element;
    if (box) for (const m of this.selfAndAncestors()) m.popoverRef?.instance.__owners.update((o) => [...o, box]);
    submenu.focusAfterRender(submenu, origin === 'keyboard' ? 'first' : 'none');
  }

  private closeChild(): void {
    const child = this.openChild;
    if (!child) return;
    child.closeChild();
    const box = child.popoverRef?.instance.element;
    if (box) for (const m of this.selfAndAncestors()) m.popoverRef?.instance.__owners.update((o) => o.filter((x) => x !== box));
    child.popoverRef?.instance.hide(false);
    this.openChild = null;
  }

  private *selfAndAncestors(): Generator<CpuiPopoverMenu> {
    yield this;
    for (let m = this.parent(); m; m = m.parent()) yield m;
  }

  /** Back to being a top-level menu (it was last shown as another menu's submenu). */
  private reset(): void {
    this.rootMenu = this;
    this.parent.set(null);
    this.returnItem = null;
  }

  protected onBackPointerEnter(event: Event): void {
    if ((event as PointerEvent).pointerType === 'mouse') this.keys.setActiveItem(this.backItem);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const rtl = this.dir.value === 'rtl';
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const backward = rtl ? 'ArrowRight' : 'ArrowLeft';
    const activeKey = this.keys.activeItem;
    const active = activeKey instanceof MenuItemKey ? activeKey.item : null;
    // Buttons in a row (inline / circular sections): Left / Right move along
    // the row, as GTK's focus moves sideways there; at either end the keys do
    // what they do on any item.
    if ((event.key === forward || event.key === backward) && active?.__row()) {
      const row = this.items().filter((item) => item.__row() === active.__row());
      const next = row[row.indexOf(active) + (event.key === forward ? 1 : -1)];
      if (next) {
        event.preventDefault();
        this.keys.setActiveItem(this.keyOf(next));
        return;
      }
    }
    if (this.moveByLine(event)) return;
    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        // Nested submenus close one level (APG Menubar); otherwise the whole menu closes.
        if (this.nested() && this.parent()) this.back();
        else this.rootMenu.close();
        return;
      case 'Tab':
        // APG: Tab closes the menu; focus moves on from the menu button.
        this.rootMenu.close();
        return;
      case forward:
        if (active?.submenu()) {
          event.preventDefault();
          active.activate('keyboard');
        } else if (this.rootMenu.__bar) {
          // APG Menubar: Right in a menu moves to the next menu bar item's menu.
          event.preventDefault();
          this.rootMenu.__bar.move(this.rootMenu, rtl ? -1 : 1);
        }
        return;
      case backward:
        if (this.parent()) {
          event.preventDefault();
          this.back();
        } else if (this.__bar) {
          event.preventDefault();
          this.__bar.move(this, rtl ? 1 : -1);
        }
        return;
      case 'ArrowUp':
        if (this.keys.activeItemIndex === null || this.keys.activeItemIndex < 0) {
          event.preventDefault();
          this.keys.setLastItemActive();
          return;
        }
        break;
    }
    this.keys.onKeydown(event);
  }

  /**
   * Up / Down / Home / End when the pane has rows of buttons: a row counts as
   * one line (APG Menu's vertical order), entered on its first button.
   * Without rows the key manager does the same thing.
   */
  private moveByLine(event: KeyboardEvent): boolean {
    if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return false;
    if (hasModifierKey(event)) return false;
    const options = this.options();
    if (!options.some((o) => o instanceof MenuItemKey && o.item.__row())) return false;
    // The first option of each line.
    const starts: number[] = [];
    options.forEach((o, i) => {
      const row = o instanceof MenuItemKey ? o.item.__row() : null;
      const prev = options[i - 1];
      if (!row || !(prev instanceof MenuItemKey) || prev.item.__row() !== row) starts.push(i);
    });
    const index = this.keys.activeItemIndex ?? -1;
    let line = -1;
    for (let l = 0; l < starts.length; l++) if (index >= starts[l]!) line = l;
    const last = starts.length - 1;
    let target: number;
    switch (event.key) {
      case 'Home':
        target = 0;
        break;
      case 'End':
        target = last;
        break;
      case 'ArrowDown':
        target = line < 0 || line === last ? 0 : line + 1;
        break;
      default:
        target = line <= 0 ? last : line - 1;
    }
    event.preventDefault();
    this.keys.setActiveItem(starts[target]!);
    return true;
  }

  private ensurePopover(): ComponentRef<CpuiPopover> {
    if (!this.popoverRef) {
      this.popoverRef = this.vcr.createComponent(CpuiPopover);
      this.popoverRef.setInput('role', null);
      const popover = this.popoverRef.instance;
      popover.menu.set(true);
      popover.closed.subscribe(() => this.closed.emit());
      this.popoverSig.set(popover);
    }
    return this.popoverRef;
  }

  /** GtkStack SLIDE_LEFT_RIGHT: the incoming pane slides in (motion only, menu.scss). */
  private slide(menu: CpuiPopoverMenu, direction: 'forward' | 'back' | null): void {
    menu.el.classList.remove('slide-forward', 'slide-back');
    if (direction) {
      void menu.el.offsetWidth; // restart the animation
      menu.el.classList.add(`slide-${direction}`);
    }
  }

  private focusAfterRender(menu: CpuiPopoverMenu, focus: MenuFocus): void {
    afterNextRender(
      () => {
        menu.keys.updateActiveItem(-1);
        if (focus === 'first') menu.keys.setFirstItemActive();
        else if (focus === 'last') menu.keys.setLastItemActive();
        else menu.el.focus();
      },
      { injector: this.injector },
    );
  }
}
