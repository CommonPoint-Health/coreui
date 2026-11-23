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
  WritableSignal,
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
import { ɵuniqueId as uniqueId } from 'adwaita-clinical';

/** How search matches option labels (GtkStringFilterMatchMode; GtkDropDown's default is prefix). */
export type DropdownSearchMatchMode = 'prefix' | 'substring' | 'exact';

/** How the popup is placed (GtkDropDown: start-aligned, no arrow; AdwComboRow: centred, arrow). */
export interface DropdownPopupConfig {
  align: PopoverAlign;
  hasArrow: boolean;
  gap: number;
}

const PAGE = 10;
/** What a DropdownController works for: AdwDropdown or AdwComboRow. Internal. */
export interface DropdownHost<T> {
  readonly value: WritableSignal<T | null>;
  readonly compareWith: Signal<(a: T | null, b: T | null) => boolean>;
  readonly enableSearch: Signal<boolean>;
  readonly searchMatchMode: Signal<DropdownSearchMatchMode>;
  readonly controlDisabled: Signal<boolean>;
  readonly options: Signal<readonly AdwOption[]>;
  readonly popupConfig: DropdownPopupConfig;
  /** The element with role combobox (focus stays on it, or on the search entry). */
  trigger(): HTMLElement | undefined;
  /** The element the popup points at. */
  anchor(): HTMLElement | undefined;
  /** The element with the search entry and listbox, which the popover shows while open. */
  popup(): HTMLElement | undefined;
  /** The user chose a new value. */
  changed(value: T | null): void;
  /** The popup closed (the control was touched). */
  touched(): void;
}

/**
 * Selection, popup and keyboard (APG Select-only Combobox) logic shared by
 * AdwDropdown and AdwComboRow (GtkDropDown / AdwComboRow). Create it in an
 * injection context. Internal: exported as ɵDropdownController.
 */
export class DropdownController<T = unknown> implements AdwOptionParent {
  private readonly vcr = inject(ViewContainerRef);
  private readonly injector = inject(Injector);

  readonly listId = uniqueId('adw-dropdown-list');
  /** Search text while the popup is open. */
  readonly search = signal('');
  /** The option holding the value. */
  readonly selectedOption: Signal<AdwOption | null>;
  private readonly popoverSig = signal<AdwPopover | null>(null);
  private popoverRef: ComponentRef<AdwPopover> | null = null;
  /** Whether the popup is open. */
  readonly isOpen = computed(() => this.popoverSig()?.open() ?? false);
  /** The id of the active option while open (aria-activedescendant). */
  readonly activeId = signal<string | null>(null);

  private readonly keys: ActiveDescendantKeyManager<Highlightable>;

  constructor(private readonly host: DropdownHost<T>) {
    this.selectedOption = computed(() => {
      const value = host.value();
      const compare = host.compareWith();
      return host.options().find((o) => compare(o.value() as T, value)) ?? null;
    });

    // Disabled and filtered-out options are skipped. The options' `disabled`
    // is a signal input, so the manager gets its own predicate.
    this.keys = new ActiveDescendantKeyManager<Highlightable>(
      computed(() => [...host.options()] as unknown as Highlightable[]),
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
      for (const option of host.options()) option.selected.set(option === selected);
    });

    // Search: hide options that do not match (GtkStringFilter, case-insensitive).
    effect(() => {
      const text = this.search().trim().toLocaleLowerCase();
      const mode = host.searchMatchMode();
      for (const option of host.options()) {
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
  }

  /** Opens the popup with `focus` as the active option. */
  open(focus: 'selected' | 'first' | 'last' = 'selected'): void {
    if (this.host.controlDisabled() || this.isOpen()) return;
    const anchor = this.host.anchor();
    const popup = this.host.popup();
    if (!anchor || !popup) return;
    const popover = this.ensurePopover();
    // GtkDropDown makes the popup at least as wide as the button.
    popup.style.minInlineSize = this.host.popupConfig.align === 'start' ? `${anchor.offsetWidth}px` : '';
    popover.ɵsetElement(popup);
    popover.show(anchor, this.host.enableSearch() ? 'first' : 'none');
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

  /** Opens or closes the popup. */
  toggle(): void {
    if (this.isOpen()) this.close();
    else this.open();
  }

  /** Chooses an option, as a click does, and closes the popup. */
  select(option: AdwOption): void {
    if (option.disabled()) return;
    const value = option.value() as T;
    if (!this.host.compareWith()(value, this.host.value())) {
      this.host.value.set(value);
      this.host.changed(value);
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
  onKeydown(event: KeyboardEvent): void {
    if (this.host.controlDisabled()) return;
    const inSearch = this.host.enableSearch() && event.target !== this.host.trigger();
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
      if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && !this.host.enableSearch()) {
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

  onSearchInput(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  private ensurePopover(): AdwPopover {
    if (!this.popoverRef) {
      const config = this.host.popupConfig;
      this.popoverRef = this.vcr.createComponent(AdwPopover);
      this.popoverRef.setInput('role', null);
      this.popoverRef.setInput('hasArrow', config.hasArrow);
      const popover = this.popoverRef.instance;
      popover.menu.set(true);
      popover.ɵalign.set(config.align);
      popover.ɵgap.set(config.gap);
      popover.ɵposition.set('below' satisfies PopoverPosition);
      popover.ɵowner.set(this.host.trigger() ?? null);
      popover.closed.subscribe(() => {
        // The popover gives focus back to its anchor; a combo row's anchor is
        // its arrow, so focus goes to the trigger when it was left nowhere.
        const trigger = this.host.trigger();
        const doc = trigger?.ownerDocument;
        if (doc && (doc.activeElement === doc.body || doc.activeElement === null)) trigger?.focus();
        // gtkdropdown.c popover_closed: the search is cleared.
        this.search.set('');
        const input = this.host.popup()?.querySelector('input');
        if (input) input.value = '';
        this.keys.updateActiveItem(-1);
        this.activeId.set(null);
        for (const option of this.host.options()) option.setInactiveStyles();
        this.host.touched();
      });
      this.popoverSig.set(popover);
    }
    return this.popoverRef.instance;
  }
}

/** Inputs, forms support and option handling of AdwDropdown. Internal. */
@Directive({})
export abstract class AdwDropdownBase<T = unknown> implements ControlValueAccessor, AdwOptionParent, DropdownHost<T> {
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

  readonly options = contentChildren(AdwOption, { descendants: true });

  protected readonly formDisabled = signal(false);
  readonly controlDisabled = computed(() => this.disabled() || this.formDisabled());
  private readonly controlInvalid = signal(false);
  protected readonly isInvalid = computed(() => this.invalid() || this.controlInvalid());

  abstract readonly popupConfig: DropdownPopupConfig;
  abstract trigger(): HTMLElement | undefined;
  abstract anchor(): HTMLElement | undefined;
  abstract popup(): HTMLElement | undefined;

  protected readonly dropdown = new DropdownController<T>(this);
  /** The option holding the value. */
  readonly selectedOption = this.dropdown.selectedOption;
  /** Whether the popup is open. */
  readonly isOpen = this.dropdown.isOpen;

  private onChange: (value: T | null) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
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

  /** Opens the list. */
  open(focus: 'selected' | 'first' | 'last' = 'selected'): void {
    this.dropdown.open(focus);
  }

  /** Closes the list. */
  close(): void {
    this.dropdown.close();
  }

  changed(value: T | null): void {
    this.onChange(value);
  }

  touched(): void {
    this.onTouched();
  }

  ɵoptionClicked(option: AdwOption): void {
    this.dropdown.ɵoptionClicked(option);
  }

  ɵoptionHovered(option: AdwOption): void {
    this.dropdown.ɵoptionHovered(option);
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
}
