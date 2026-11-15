// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkdropdown.c and libadwaita src/adw-combo-row.c (LGPL-2.1-or-later),
// used under LGPL-3.0-or-later.
import {
  ComponentRef,
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  Signal,
  ViewContainerRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChildren,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
} from '@angular/core';
import { ActiveDescendantKeyManager, Highlightable } from '@angular/cdk/a11y';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { AdwPopover, type PopoverAlign, type PopoverPosition } from 'adwaita-clinical/popover';
import { AdwOption, type AdwOptionParent } from './option';

/** How search matches option labels (GtkStringFilterMatchMode; GtkDropDown's default is prefix). */
export type DropdownSearchMatchMode = 'prefix' | 'substring' | 'exact';

/** How the popup is placed (GtkDropDown: start-aligned, no arrow; AdwComboRow: centred, arrow). */
export interface DropdownPopupConfig {
  align: PopoverAlign;
  hasArrow: boolean;
  gap: number;
}

const PAGE = 10;
let nextId = 0;

/**
 * Selection, popup, keyboard (APG Select-only Combobox) and forms logic shared
 * by AdwDropdown and AdwComboRow. Internal: exported as ɵAdwDropdownBase.
 *
 * Subclasses provide the trigger (the element with role combobox, which keeps
 * focus), the anchor the popup points at, and a `#popup` element holding the
 * search entry and the listbox, which the popover shows while open.
 */
@Directive({})
export abstract class AdwDropdownBase<T = unknown> implements ControlValueAccessor, AdwOptionParent {
  private readonly vcr = inject(ViewContainerRef);
  protected readonly injector = inject(Injector);

  /** The selected option's value (GtkDropDown:selected). */
  readonly value = model<T | null>(null);
  /** Compares option values with the value (for objects). */
  readonly compareWith = input<(a: T | null, b: T | null) => boolean>((a, b) => a === b);
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows a search entry above the options (GtkDropDown:enable-search). */
  readonly enableSearch = input(false, { transform: booleanAttribute });
  readonly searchMatchMode = input<DropdownSearchMatchMode>('prefix');
  /** Shows the control as invalid regardless of its form control. */
  readonly invalid = input(false, { transform: booleanAttribute });

  protected readonly options = contentChildren(AdwOption, { descendants: true });
  protected readonly listId = `adw-dropdown-list-${nextId++}`;
  /** Search text while the popup is open. */
  protected readonly search = signal('');

  /** The option holding the value. */
  readonly selectedOption = computed(() => {
    const value = this.value();
    const compare = this.compareWith();
    return this.options().find((o) => compare(o.value() as T, value)) ?? null;
  });

  private readonly popoverSig = signal<AdwPopover | null>(null);
  private popoverRef: ComponentRef<AdwPopover> | null = null;
  /** Whether the popup is open. */
  readonly isOpen = computed(() => this.popoverSig()?.open() ?? false);
  /** The id of the active option while open (aria-activedescendant). */
  protected readonly activeId = signal<string | null>(null);

  protected readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  private readonly controlInvalid = signal(false);
  protected readonly isInvalid = computed(() => this.invalid() || this.controlInvalid());

  private readonly keys: ActiveDescendantKeyManager<Highlightable>;
  private onChange: (value: T | null) => void = () => {};
  protected onTouched: () => void = () => {};

  /** The element with role combobox (focus stays on it, or on the search entry). */
  protected abstract trigger(): HTMLElement | undefined;
  /** The element the popup points at. */
  protected abstract anchor(): HTMLElement | undefined;
  /** The element with the search entry and listbox. */
  protected abstract popup(): ElementRef<HTMLElement> | undefined;
  protected abstract readonly popupConfig: DropdownPopupConfig;

  constructor() {
    const options = this.options as Signal<readonly AdwOption[]>;
    // Disabled and filtered-out options are skipped. The options' `disabled`
    // is a signal input, so the manager gets its own predicate.
    this.keys = new ActiveDescendantKeyManager<Highlightable>(
      computed(() => [...options()] as unknown as Highlightable[]),
      this.injector,
    )
      .withTypeAhead()
      .withHomeAndEnd()
      .withPageUpDown(true, PAGE)
      .skipPredicate((o) => {
        const option = o as unknown as AdwOption;
        return option.disabled() || option.filteredOut();
      });
    this.keys.change.subscribe(() => {
      const active = this.keys.activeItem as unknown as AdwOption | null;
      this.activeId.set(active?.id ?? null);
      active?.scrollIntoView();
    });

    // The check mark follows the value.
    effect(() => {
      const selected = this.selectedOption();
      for (const option of this.options()) option.selected.set(option === selected);
    });

    // Search: hide options that do not match (GtkStringFilter, case-insensitive).
    effect(() => {
      const text = this.search().trim().toLocaleLowerCase();
      const mode = this.searchMatchMode();
      for (const option of this.options()) {
        const label = option.displayLabel().toLocaleLowerCase();
        const match =
          !text || (mode === 'prefix' ? label.startsWith(text) : mode === 'exact' ? label === text : label.includes(text));
        option.filteredOut.set(!match);
      }
      untracked(() => {
        const active = this.keys.activeItem as unknown as AdwOption | null;
        if (this.isOpen() && (!active || active.filteredOut())) this.keys.setFirstItemActive();
      });
    });

    inject(DestroyRef).onDestroy(() => {
      this.keys.destroy();
      this.popoverRef?.destroy();
    });

    afterNextRender(() => {
      // Looked up here, not injected: NgControl depends on this accessor.
      const control = this.injector.get(NgControl, null, { self: true, optional: true })?.control;
      if (!control) return;
      const update = () => this.controlInvalid.set(control.invalid && (control.touched || control.dirty));
      update();
      const sub = control.events.subscribe(update);
      this.injector.get(DestroyRef).onDestroy(() => sub.unsubscribe());
    });
  }

  /** Opens the popup with `focus` as the active option. */
  open(focus: 'selected' | 'first' | 'last' = 'selected'): void {
    if (this.isDisabled() || this.isOpen()) return;
    const anchor = this.anchor();
    const popup = this.popup()?.nativeElement;
    if (!anchor || !popup) return;
    const popover = this.ensurePopover();
    // GtkDropDown makes the popup at least as wide as the button.
    popup.style.minInlineSize = this.popupConfig.align === 'start' ? `${anchor.offsetWidth}px` : '';
    popover.ɵsetElement(popup);
    popover.show(anchor, this.enableSearch() ? 'first' : 'none');
    afterNextRender(
      () => {
        const selected = this.selectedOption();
        if (focus === 'selected' && selected && !selected.filteredOut()) {
          this.keys.setActiveItem(selected as unknown as Highlightable);
        } else if (focus === 'last') {
          this.keys.setLastItemActive();
        } else {
          this.keys.setFirstItemActive();
        }
      },
      { injector: this.injector },
    );
  }

  /** Closes the popup; focus returns to the trigger. */
  close(): void {
    this.popoverRef?.instance.hide();
  }

  /** Chooses an option, as a click does, and closes the popup. */
  select(option: AdwOption): void {
    if (option.disabled()) return;
    const value = option.value() as T;
    if (!this.compareWith()(value, this.value())) {
      this.value.set(value);
      this.onChange(value);
    }
    this.close();
  }

  ɵoptionClicked(option: AdwOption): void {
    this.select(option);
  }

  ɵoptionHovered(option: AdwOption): void {
    this.keys.setActiveItem(option as unknown as Highlightable);
  }

  /** Keys on the trigger or the search entry (APG Select-only Combobox). */
  protected onKeydown(event: KeyboardEvent): void {
    if (this.isDisabled()) return;
    const inSearch = this.enableSearch() && event.target !== this.trigger();
    const open = this.isOpen();
    const active = this.keys.activeItem as unknown as AdwOption | null;

    if (!open) {
      switch (event.key) {
        case 'ArrowDown':
        case 'ArrowUp':
        case 'Home':
        case 'End':
          event.preventDefault();
          this.open(event.key === 'Home' ? 'first' : event.key === 'End' ? 'last' : 'selected');
          return;
        case 'Enter':
        case ' ':
          event.preventDefault(); // no click as well
          this.open();
          return;
      }
      // Typing opens the list on the first match (APG).
      if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && !this.enableSearch()) {
        this.open('first');
        afterNextRender(() => this.keys.onKeydown(event), { injector: this.injector });
      }
      return;
    }

    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        this.close();
        return;
      case 'Enter':
        event.preventDefault();
        if (active) this.select(active);
        else this.close();
        return;
      case ' ':
        if (inSearch) return; // typing a space
        event.preventDefault();
        if (active) this.select(active);
        return;
      case 'Tab':
        // APG: Tab chooses the active option and moves on.
        if (active) this.select(active);
        return;
      case 'ArrowUp':
        if (event.altKey) {
          event.preventDefault();
          if (active) this.select(active);
          return;
        }
        break;
      case 'Home':
      case 'End':
        if (inSearch) return; // text editing
        break;
    }
    if (inSearch && event.key.length === 1) return; // the search entry takes the text
    if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) event.preventDefault();
    this.keys.onKeydown(event);
  }

  protected onSearchInput(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  writeValue(value: T | null): void {
    this.value.set(value);
  }

  registerOnChange(fn: (value: T | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }

  private ensurePopover(): AdwPopover {
    if (!this.popoverRef) {
      this.popoverRef = this.vcr.createComponent(AdwPopover);
      this.popoverRef.setInput('role', null);
      this.popoverRef.setInput('hasArrow', this.popupConfig.hasArrow);
      const popover = this.popoverRef.instance;
      popover.menu.set(true);
      popover.ɵalign.set(this.popupConfig.align);
      popover.ɵgap.set(this.popupConfig.gap);
      popover.ɵposition.set('below' satisfies PopoverPosition);
      popover.ɵowner.set(this.trigger() ?? null);
      popover.closed.subscribe(() => {
        // The popover gives focus back to its anchor; a combo row's anchor is
        // its arrow, so focus goes to the trigger when it was left nowhere.
        const doc = this.trigger()?.ownerDocument;
        if (doc && (doc.activeElement === doc.body || doc.activeElement === null)) this.trigger()?.focus();
        // gtkdropdown.c popover_closed: the search is cleared.
        this.search.set('');
        const input = this.popup()?.nativeElement.querySelector('input');
        if (input) input.value = '';
        this.keys.updateActiveItem(-1);
        this.activeId.set(null);
        for (const option of this.options()) option.setInactiveStyles();
        this.onTouched();
      });
      this.popoverSig.set(popover);
    }
    return this.popoverRef.instance;
  }
}
