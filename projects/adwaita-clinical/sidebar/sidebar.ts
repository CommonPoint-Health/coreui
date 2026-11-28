// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-sidebar.c, adw-sidebar-item.c and adw-sidebar-section.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  Injector,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChildren,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
} from '@angular/core';
import { FocusKeyManager } from '@angular/cdk/a11y';
import { AdwIcon, type IconName } from 'adwaita-clinical/icon';
import { AdwContextMenu, isContextMenuKey, type AdwPopoverMenu } from 'adwaita-clinical/menu';
import { AdwActionRow, AdwRowSuffix } from 'adwaita-clinical/list';
import { AdwPreferencesGroup } from 'adwaita-clinical/preferences';
import { __STATUS_PAGE_COMPACT } from 'adwaita-clinical/status-page';
import { type AdwDropEvent, AdwDropTarget, DROP_ACTIVATE_DELAY, type DropEffect, __uniqueId as uniqueId, __loadStyles } from 'adwaita-clinical';
import { __AdwSidebarStyles } from './sidebar-styles';
import { hasModifierKey } from '@angular/cdk/keycodes';

/** Content dropped on a sidebar item (AdwSidebar::drop). */
export interface SidebarDropEvent extends AdwDropEvent {
  /** The item's index among all items. */
  index: number;
}

/** How an `adw-sidebar` looks and behaves (AdwSidebarMode). */
export type SidebarMode = 'sidebar' | 'page';

/** Widgets before an item's icon (AdwSidebarItem:prefix): `<ng-template adwSidebarItemPrefix>`. */
@Directive({ selector: 'ng-template[adwSidebarItemPrefix]' })
export class AdwSidebarItemPrefix {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/** Widgets after an item's title (AdwSidebarItem:suffix), e.g. a count: `<ng-template adwSidebarItemSuffix>`. */
@Directive({ selector: 'ng-template[adwSidebarItemSuffix]' })
export class AdwSidebarItemSuffix {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

/**
 * One item of an `adw-sidebar` (AdwSidebarItem). Items are data: the sidebar
 * builds a row from each, as GTK does, so an item renders nothing itself.
 * Prefix / suffix content goes in `ng-template`s; keep it non-interactive (the
 * row is one option).
 */
@Directive({ selector: 'adw-sidebar-item', exportAs: 'adwSidebarItem' })
export class AdwSidebarItem {
  /** @internal */
  readonly id = uniqueId('adw-sidebar-item');

  /** The item's title. Plain text. */
  readonly title = input<string>('');
  /** Text below the title. */
  readonly subtitle = input<string>('');
  /** A symbolic icon before the title. */
  readonly iconName = input<IconName | null>(null);
  /** Tooltip (shown as the native `title`). */
  readonly tooltip = input<string>('');
  /** The item cannot be selected or activated (the inverse of AdwSidebarItem:enabled). */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Whether the item is shown (AdwSidebarItem:visible). */
  readonly visible = input(true, { transform: booleanAttribute });
  /** Lines after which the title is cut off; 0 = no limit (AdwSidebarItem:title-lines). */
  readonly titleLines = input(0, { transform: numberAttribute });
  /** Lines after which the subtitle is cut off; 0 = no limit. */
  readonly subtitleLines = input(0, { transform: numberAttribute });
  /**
   * A drag resting on the item for 500 ms selects and activates it
   * (AdwSidebarItem:drag-motion-activate). Turn it off for items that take drops themselves.
   */
  readonly dragMotionActivate = input(true, { transform: booleanAttribute });

  private readonly prefixes = contentChildren(AdwSidebarItemPrefix);
  private readonly suffixes = contentChildren(AdwSidebarItemSuffix);
  /** @internal */
  readonly prefix = computed(() => this.prefixes()[0]?.template ?? null);
  /** @internal */
  readonly suffix = computed(() => this.suffixes()[0]?.template ?? null);
}

/** A titled group of items in an `adw-sidebar` (AdwSidebarSection). */
@Directive({ selector: 'adw-sidebar-section', exportAs: 'adwSidebarSection' })
export class AdwSidebarSection {
  /** @internal */
  readonly headerId = uniqueId('adw-sidebar-section');

  /** The section's heading. Untitled sections are set apart by a separator. */
  readonly title = input<string>('');
  /** Context menu for this section's items, instead of the sidebar's (AdwSidebarSection:menu-model). */
  readonly menuModel = input<AdwPopoverMenu | null>(null);

  /** @internal */
  readonly items = contentChildren(AdwSidebarItem);
}

/** Content above the items (AdwSidebar:prefix), e.g. a search entry. */
@Directive({ selector: '[adwSidebarPrefix]', host: { class: 'adw-sidebar-prefix' } })
export class AdwSidebarPrefix {}

/** Content below the items (AdwSidebar:suffix). */
@Directive({ selector: '[adwSidebarSuffix]', host: { class: 'adw-sidebar-suffix' } })
export class AdwSidebarSuffix {}

/** Shown when no item is visible (AdwSidebar:placeholder), e.g. a compact status page. */
@Directive({ selector: '[adwSidebarPlaceholder]', host: { class: 'adw-sidebar-placeholder' } })
export class AdwSidebarPlaceholder {}

interface SectionView {
  section: AdwSidebarSection;
  items: AdwSidebarItem[];
  /** First visible section: no separator, no top margin (`.first`). */
  first: boolean;
}

class SidebarKeyOption {
  constructor(
    readonly item: AdwSidebarItem,
    private readonly host: HTMLElement,
  ) {}
  readonly disabled = false;
  getLabel(): string {
    return this.item.title();
  }
  focus(): void {
    this.host.querySelector<HTMLElement>(`#${this.item.id}`)?.focus();
  }
}

/**
 * An adaptive sidebar (AdwSidebar): sections of items, shown as a navigation
 * sidebar (`mode="sidebar"`) or as a page of boxed lists (`mode="page"`, e.g.
 * while a navigation split view is collapsed).
 *
 * ```html
 * <adw-sidebar aria-label="Chart" [(selected)]="section" (activated)="showContent()">
 *   <adw-sidebar-section>
 *     <adw-sidebar-item title="Summary" iconName="view-list-symbolic" />
 *     <adw-sidebar-item title="Results" iconName="document-open-recent-symbolic">
 *       <ng-template adwSidebarItemSuffix>3</ng-template>
 *     </adw-sidebar-item>
 *   </adw-sidebar-section>
 *   <adw-sidebar-section title="Orders">…</adw-sidebar-section>
 * </adw-sidebar>
 * ```
 *
 * `selected` is the index of the selected item among all items (-1 = none).
 * In sidebar mode the items form a listbox: one tab stop, the arrow keys / Home /
 * End move and select (GtkListBox single selection), Enter / Space / click
 * activate (`activated`, also selecting). In page mode the items are activatable
 * rows; activating one selects it and emits `activated`.
 *
 * Context menu: give `menuModel` (or a section's `menuModel`) an
 * `adw-popover-menu`; a right click, long press, Shift+F10 or the Menu key opens
 * it under the item. `setupMenu` emits the item first (`menuItem` holds it) and
 * null once the menu closed, so the menu's items can act on it.
 */
@Component({
  selector: 'adw-sidebar',
  exportAs: 'adwSidebar',
  imports: [AdwIcon, AdwActionRow, AdwRowSuffix, AdwPreferencesGroup, NgTemplateOutlet, AdwDropTarget, AdwContextMenu],
  template: `
    <div class="scrolled-window">
      <div class="prefix"><ng-content select="[adwSidebarPrefix]" /></div>
      @if (mode() === 'sidebar') {
        <div class="navigation-sidebar" role="listbox" [attr.aria-label]="ariaLabel() || null"
             [hidden]="empty()">
          @for (view of sectionViews(); track view.section) {
            <div class="section" role="group" [attr.aria-labelledby]="view.section.title() ? view.section.headerId : null">
              @if (view.section.title()) {
                <div class="header" [class.first]="view.first">
                  <div class="box"><span class="heading" [id]="view.section.headerId" [attr.title]="view.section.title()">{{ view.section.title() }}</span></div>
                </div>
              } @else if (!view.first) {
                <div class="header separator" role="presentation"><div class="adw-separator"></div></div>
              }
              @for (item of view.items; track item) {
                <div class="row" role="option" [id]="item.id"
                     [class.activatable]="!item.disabled()" [class.disabled]="item.disabled()"
                     [attr.aria-selected]="isSelected(item) ? 'true' : 'false'"
                     [attr.aria-disabled]="item.disabled() ? 'true' : null"
                     [attr.tabindex]="tabStop() === item ? 0 : -1"
                     [attr.title]="item.tooltip() || null"
                     [adwDropTarget]="dropTypes()" [dropEffect]="dropEffect()" [dropDisabled]="item.disabled()"
                     [activateDelay]="item.dragMotionActivate() ? activateDelay : 0"
                     (hoverActivate)="onDragMotion(item)" (dropped)="onDrop(item, $event)"
                     [adwContextMenu]="menuFor(view.section)" [adwContextMenuContext]="item"
                     [class.has-open-popup]="menuItem() === item"
                     (menuOpened)="onMenuOpened(item)" (menuClosed)="onMenuClosed()"
                     (keydown)="onKeydown($event)"
                     (click)="activate(item)">
                  <div class="box">
                    @if (item.prefix(); as prefix) { <span class="prefixes"><ng-container [ngTemplateOutlet]="prefix" /></span> }
                    @if (item.iconName(); as icon) { <adw-icon class="icon" [name]="icon" /> }
                    <span class="title-box">
                      @if (item.title()) {
                        <span class="title" [class.clamped]="item.titleLines() > 0"
                              [style.-webkit-line-clamp]="item.titleLines() || null">{{ item.title() }}</span>
                      }
                      @if (item.subtitle()) {
                        <span class="subtitle" [class.clamped]="item.subtitleLines() > 0"
                              [style.-webkit-line-clamp]="item.subtitleLines() || null">{{ item.subtitle() }}</span>
                      }
                    </span>
                    @if (item.suffix(); as suffix) { <span class="suffixes"><ng-container [ngTemplateOutlet]="suffix" /></span> }
                  </div>
                </div>
              }
            </div>
          }
        </div>
      } @else {
        <div class="sections">
          @for (view of sectionViews(); track view.section) {
            <adw-preferences-group [title]="view.section.title()">
              @for (item of view.items; track item) {
                <adw-action-row activatable [title]="item.title()" [subtitle]="item.subtitle()"
                                [iconName]="item.iconName()" [disabled]="item.disabled()"
                                [titleLines]="item.titleLines()" [subtitleLines]="item.subtitleLines()"
                                [attr.title]="item.tooltip() || null"
                                [adwDropTarget]="dropTypes()" [dropEffect]="dropEffect()" [dropDisabled]="item.disabled()"
                                [activateDelay]="item.dragMotionActivate() ? activateDelay : 0"
                                (hoverActivate)="onDragMotion(item)" (dropped)="onDrop(item, $event)"
                                [adwContextMenu]="menuFor(view.section)" [adwContextMenuContext]="item" #menu="adwContextMenu"
                                [class.has-open-popup]="menuItem() === item"
                                (menuOpened)="onMenuOpened(item)" (menuClosed)="onMenuClosed()"
                                (keydown)="onRowMenuKey($event, menu)"
                                (activated)="activate(item)">
                  @if (item.suffix(); as suffix) {
                    <span adwRowSuffix class="suffixes"><ng-container [ngTemplateOutlet]="suffix" /></span>
                  }
                  <adw-icon adwRowSuffix class="arrow" name="go-next-symbolic" />
                </adw-action-row>
              }
            </adw-preferences-group>
          }
        </div>
      }
      <div class="suffix"><ng-content select="[adwSidebarSuffix]" /></div>
    </div>
    <div class="placeholder" [hidden]="!empty()"><ng-content select="[adwSidebarPlaceholder]" /></div>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  // adw: _sidebars.scss  sidebar:not(.page).empty statuspage { @extend .compact } (L248–250)
  providers: [
    {
      provide: __STATUS_PAGE_COMPACT,
      useFactory: () => {
        const sidebar = inject(AdwSidebar);
        return computed(() => sidebar.mode() !== 'page' && sidebar.empty());
      },
    },
  ],
  host: {
    class: 'adw-sidebar',
    '[class.page]': 'mode() === "page"',
    '[class.empty]': 'empty()',
  },
})
export class AdwSidebar {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwSidebarStyles);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  /** Sidebar or page of boxed lists (AdwSidebar:mode). */
  readonly mode = input<SidebarMode>('sidebar');
  /** Index of the selected item among all items; -1 for none (AdwSidebar:selected). */
  readonly selected = model<number>(-1);
  /** Shows only the items this returns true for (AdwSidebar:filter). */
  readonly filter = input<((item: AdwSidebarItem) => boolean) | null>(null);
  /** Accessible name of the item list (sidebar mode). */
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  /** An item was activated (click, Enter, Space); its index (AdwSidebar::activated). */
  readonly activated = output<number>();
  /**
   * `DataTransfer` types items accept as drops (adw_sidebar_setup_drop_target):
   * MIME types, or `Files`. Empty: no drops (decision 0040).
   */
  readonly dropTypes = input<readonly string[]>([]);
  /** The effect a drop has (the setup's GdkDragAction). */
  readonly dropEffect = input<DropEffect>('copy');
  /** Content was dropped on an item (AdwSidebar::drop); the app reads it from `dataTransfer`. */
  readonly dropped = output<SidebarDropEvent>();
  /** The items' context menu, unless their section has one (AdwSidebar:menu-model). */
  readonly menuModel = input<AdwPopoverMenu | null>(null);
  /** The item a context menu opens for, then null once it closed (AdwSidebar::setup-menu). */
  readonly setupMenu = output<AdwSidebarItem | null>();

  private readonly menuItemSig = signal<AdwSidebarItem | null>(null);
  /** The item whose context menu is open, else null. */
  readonly menuItem = this.menuItemSig.asReadonly();

  protected readonly activateDelay = DROP_ACTIVATE_DELAY;

  private readonly sections = contentChildren(AdwSidebarSection);
  /** Every item, in order; `selected` indexes into this (AdwSidebar:items). */
  readonly items = computed(() => this.sections().flatMap((s) => s.items()));
  /** The selected item, or null (AdwSidebar:selected-item). */
  readonly selectedItem = computed(() => this.items()[this.selected()] ?? null);

  private readonly shown = computed(() => {
    const filter = this.filter();
    return new Set(this.items().filter((item) => item.visible() && (!filter || filter(item))));
  });

  /** Sections with at least one shown item; headers are only drawn for those. */
  protected readonly sectionViews = computed<SectionView[]>(() => {
    const shown = this.shown();
    const views: SectionView[] = [];
    for (const section of this.sections()) {
      const items = section.items().filter((i) => shown.has(i));
      if (items.length > 0) views.push({ section, items, first: views.length === 0 });
    }
    return views;
  });

  /** No item is shown: the placeholder takes over (`.empty`). */
  readonly empty = computed(() => this.shown().size === 0);

  private readonly navigable = computed(() => this.sectionViews().flatMap((v) => v.items).filter((i) => !i.disabled()));
  private readonly keyOptions = computed(() =>
    this.navigable().map((item) => new SidebarKeyOption(item, this.host)),
  );
  private readonly keyManager = new FocusKeyManager(this.keyOptions, this.injector)
    .withVerticalOrientation(true)
    .withWrap()
    .withHomeAndEnd()
    .withTypeAhead()
    .skipPredicate((option) => option.disabled);

  /** The option in the tab order: the selected one, else the first enabled. */
  protected readonly tabStop = computed<AdwSidebarItem | undefined>(() => {
    const items = this.navigable();
    const selected = this.selectedItem();
    return selected && items.includes(selected) ? selected : items[0];
  });

  /** adw-sidebar.c get_menu_model: the section's menu, else the sidebar's. */
  protected menuFor(section: AdwSidebarSection): AdwPopoverMenu | null {
    return section.menuModel() ?? this.menuModel();
  }

  protected onMenuOpened(item: AdwSidebarItem): void {
    this.menuItemSig.set(item);
    this.setupMenu.emit(item);
  }

  /** adw-sidebar.c popup_menu_cb in page mode: the focused row (its activator inside the row has focus). */
  protected onRowMenuKey(event: KeyboardEvent, menu: AdwContextMenu): void {
    if (event.defaultPrevented || !isContextMenuKey(event)) return;
    if (menu.open('keyboard')) event.preventDefault();
  }

  // adw-sidebar.c reset_setup_menu_cb: setup-menu with NULL once the menu is hidden.
  protected onMenuClosed(): void {
    this.menuItemSig.set(null);
    this.setupMenu.emit(null);
  }

  protected isSelected(item: AdwSidebarItem): boolean {
    return this.selectedItem() === item;
  }

  /** Selects and activates `item` (a click, Enter or Space on its row). */
  activate(item: AdwSidebarItem): void {
    if (item.disabled()) return;
    const index = this.items().indexOf(item);
    if (index < 0) return;
    this.selected.set(index);
    this.activated.emit(index);
  }

  /** adw-sidebar.c activate_timeout_cb: any drag resting on another item selects and activates it. */
  protected onDragMotion(item: AdwSidebarItem): void {
    if (!item.dragMotionActivate() || this.isSelected(item)) return;
    this.activate(item);
  }

  protected onDrop(item: AdwSidebarItem, event: AdwDropEvent): void {
    const index = this.items().indexOf(item);
    if (index >= 0) this.dropped.emit({ ...event, index });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (hasModifierKey(event, 'altKey', 'ctrlKey', 'metaKey')) return;
    const option = this.keyOptions().find((key) => key.item.id === (event.target as HTMLElement).id);
    if (!option) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.activate(option.item);
      return;
    }
    this.keyManager.setActiveItem(option);
    this.keyManager.onKeydown(event);
    const next = this.keyManager.activeItem?.item;
    if (!next) return;
    // GtkListBox single selection: moving the cursor selects.
    this.selected.set(this.items().indexOf(next));
  }
}
