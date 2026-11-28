// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkdropdown.c and libadwaita src/adw-combo-row.c (LGPL-2.1-or-later),
// used under LGPL-3.0-or-later.
import {
  ComponentRef,
  DestroyRef,
  Directive,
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
  output,
  signal,
  untracked,
} from '@angular/core';
import { ActiveDescendantKeyManager, Highlightable } from '@angular/cdk/a11y';
import { AbstractControl, ControlValueAccessor, NgControl, ValidationErrors, Validator } from '@angular/forms';
import { AdwPopover, type PopoverAlign, type PopoverPosition } from 'adwaita-clinical/popover';
import { AdwOption, type AdwOptionParent } from './option';
import { __uniqueId as uniqueId, __statusClass, type StatusVariant } from 'adwaita-clinical';

/**
 * How search matches option labels (GtkStringFilterMatchMode; GtkDropDown's default is prefix).
 * 'none' leaves the options as they are, for apps that filter them themselves (`searchChange`).
 */
export type DropdownSearchMatchMode = 'prefix' | 'substring' | 'exact' | 'none';

/** How the popup is placed (GtkDropDown: start-aligned, no arrow; AdwComboRow: centred, arrow). */
export interface DropdownPopupConfig {
  align: PopoverAlign;
  hasArrow: boolean;
  gap: number;
}

const PAGE = 10;

/** The status row while options load (dropdown and multi combo). */
export const SEARCHING = $localize`:@@adw.dropdown.searching:Searching…`;

/** The status row when no option matches the typed text (dropdown and multi combo). */
export function noMatchesLabel(search: string): string {
  return $localize`:@@adw.dropdown.no-matches:No results for "${search.trim()}:TEXT:"`;
}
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
  /** Autocomplete mode: the trigger is a text field that filters the options (decision 0053). */
  readonly autocomplete?: Signal<boolean>;
  /** Autocomplete mode: the user typed `text`. */
  searchChanged?(text: string): void;
  /** Multiple selection (AdwMultiCombo): the value is an array and picking toggles. */
  readonly multiple?: Signal<boolean>;
}

/** Where `text` matches `label` under `mode`, as [start, end), or null. */
function matchRange(label: string, text: string, mode: DropdownSearchMatchMode): [number, number] | null {
  if (!text) return null;
  const l = label.toLocaleLowerCase();
  const t = text.toLocaleLowerCase();
  switch (mode) {
    case 'prefix':
      return l.startsWith(t) ? [0, t.length] : null;
    case 'exact':
      return l === t ? [0, t.length] : null;
    default: {
      const at = l.indexOf(t);
      return at < 0 ? null : [at, at + t.length];
    }
  }
}

/**
 * Selection, popup and keyboard (APG Select-only Combobox) logic shared by
 * AdwDropdown and AdwComboRow (GtkDropDown / AdwComboRow). Create it in an
 * injection context. Internal: exported as __DropdownController.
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
  /** Autocomplete mode: the text in the field. */
  readonly text = signal('');
  /** Autocomplete mode: the text names no option (the control is invalid). */
  readonly unmatched = signal(false);
  /** How many options the search leaves. */
  readonly visibleCount: Signal<number>;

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
    this.visibleCount = computed(() => host.options().filter((o) => !o.filteredOut()).length);
    this.keys.change.subscribe(() => {
      const active = this.keys.activeItem as unknown as AdwOption | null;
      this.activeId.set(active?.id ?? null);
      active?.scrollIntoView();
    });

    // The check mark follows the value (every chosen value with multiple selection).
    effect(() => {
      if (this.isMultiple()) {
        const values = this.values();
        const compare = host.compareWith();
        for (const option of host.options()) {
          option.selected.set(values.some((v) => compare(option.value() as T, v)));
        }
        return;
      }
      const selected = this.selectedOption();
      for (const option of host.options()) option.selected.set(option === selected);
    });

    // Search: hide options that do not match (GtkStringFilter, case-insensitive).
    // Autocomplete also marks the matched text, which the option shows in bold.
    effect(() => {
      const text = this.search().trim();
      const mode = host.searchMatchMode();
      const mark = this.isAutocomplete();
      for (const option of host.options()) {
        const range = matchRange(option.displayLabel(), text, mode === 'none' ? 'substring' : mode);
        option.filteredOut.set(mode !== 'none' && !!text && !range);
        option.match.set(mark ? range : null);
      }
      untracked(() => {
        const active = this.keys.activeItem as unknown as AdwOption | null;
        if (this.isOpen() && (!active || active.filteredOut())) this.keys.setFirstItemActive();
      });
    });

    // Autocomplete: the field shows the chosen option's label (also for values set from code).
    effect(() => {
      if (!this.isAutocomplete() || this.isMultiple()) return;
      const label = this.selectedOption()?.displayLabel() ?? '';
      untracked(() => {
        if (!this.unmatched() && !this.isOpen()) this.text.set(label);
      });
    });

    inject(DestroyRef).onDestroy(() => {
      this.keys.destroy();
      this.popoverRef?.destroy();
    });
  }

  /** Whether the trigger is an autocomplete text field. */
  isAutocomplete(): boolean {
    return this.host.autocomplete?.() ?? false;
  }

  /** Whether the value is an array of chosen values (AdwMultiCombo). */
  isMultiple(): boolean {
    return this.host.multiple?.() ?? false;
  }

  /** The chosen values with multiple selection. */
  values(): T[] {
    const value = this.host.value() as unknown;
    return Array.isArray(value) ? (value as T[]) : [];
  }

  /** Multiple selection: removes `value` from the chosen values. */
  deselect(value: T): void {
    const compare = this.host.compareWith();
    const next = this.values().filter((v) => !compare(v, value));
    this.host.value.set(next as unknown as T);
    this.host.changed(next as unknown as T);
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
    popover.__setElement(popup);
    popover.show(anchor, this.host.enableSearch() && !this.isAutocomplete() ? 'first' : 'none');
    afterNextRender(
      () => {
        const selected = this.selectedOption();
        if (this.isAutocomplete() && this.search()) {
          this.keys.setFirstItemActive();
        } else if (focus === 'selected' && selected && !selected.filteredOut()) {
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

  /** Closes the popup; focus returns to the trigger unless `restoreFocus` is false. */
  close(restoreFocus = true): void {
    this.refocus = restoreFocus;
    this.popoverRef?.instance.hide(restoreFocus);
    this.refocus = true;
  }

  private refocus = true;

  /** Opens or closes the popup. */
  toggle(): void {
    if (this.isOpen()) this.close();
    else this.open();
  }

  /** Chooses an option, as a click does, and closes the popup. */
  select(option: AdwOption): void {
    if (option.disabled()) return;
    const value = option.value() as T;
    if (this.isMultiple()) {
      // Picking toggles and keeps the list open (APG multi-select listbox).
      const compare = this.host.compareWith();
      const values = this.values();
      if (values.some((v) => compare(v, value))) {
        this.deselect(value);
      } else {
        const next = [...values, value];
        this.host.value.set(next as unknown as T);
        this.host.changed(next as unknown as T);
        // The query did its job: clear it so the next one starts fresh and the whole list shows again.
        if (this.isAutocomplete() && this.text()) {
          this.text.set('');
          this.search.set('');
          this.host.searchChanged?.('');
        }
      }
      return;
    }
    if (this.isAutocomplete()) {
      this.text.set(option.displayLabel());
      this.search.set('');
      this.unmatched.set(false);
    }
    if (!this.host.compareWith()(value, this.host.value())) {
      this.host.value.set(value);
      this.host.changed(value);
    }
    this.close();
  }

  __optionClicked(option: AdwOption): void {
    this.select(option);
  }

  __optionHovered(option: AdwOption): void {
    this.keys.setActiveItem(option as unknown as Highlightable);
  }

  /** Keys on the trigger or the search entry (APG Select-only Combobox). */
  onKeydown(event: KeyboardEvent): void {
    if (this.host.controlDisabled()) return;
    if (this.isAutocomplete()) {
      this.onAutocompleteKeydown(event);
      return;
    }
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

  /** Autocomplete: typing filters the options and opens the list (APG Combobox, list autocomplete). */
  onAutocompleteInput(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    this.text.set(text);
    this.search.set(text);
    this.unmatched.set(false);
    this.host.searchChanged?.(text);
    if (text.trim()) {
      if (this.isOpen()) afterNextRender(() => this.keys.setFirstItemActive(), { injector: this.injector });
      else this.open('first');
    } else {
      this.close();
    }
  }

  /**
   * Autocomplete: when focus leaves the field, text that names an option
   * (ignoring case) chooses it; empty text clears the value; other text
   * leaves no value and marks the control invalid.
   */
  commitText(): void {
    if (!this.isAutocomplete()) return;
    if (this.isMultiple()) {
      // Typed text only filters; it is dropped when focus leaves.
      this.text.set('');
      this.search.set('');
      return;
    }
    const text = this.text().trim();
    const current = this.selectedOption();
    if (current && current.displayLabel() === text) return;
    if (!text) {
      this.unmatched.set(false);
      this.setValue(null);
      return;
    }
    const lower = text.toLocaleLowerCase();
    const option = this.host
      .options()
      .find((o) => !o.disabled() && o.displayLabel().toLocaleLowerCase() === lower);
    if (option) {
      this.select(option);
      return;
    }
    this.unmatched.set(true);
    this.setValue(null);
  }

  private setValue(value: T | null): void {
    if (this.host.compareWith()(value, this.host.value())) return;
    this.host.value.set(value);
    this.host.changed(value);
  }

  private onAutocompleteKeydown(event: KeyboardEvent): void {
    const open = this.isOpen();
    const active = this.keys.activeItem as unknown as AdwOption | null;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        if (event.altKey && event.key === 'ArrowUp') {
          event.preventDefault();
          if (open && active) this.select(active);
          else this.close();
          return;
        }
        event.preventDefault();
        if (!open) {
          this.open(event.key === 'ArrowUp' ? 'last' : 'selected');
          return;
        }
        break;
      case 'PageUp':
      case 'PageDown':
        if (!open) return;
        event.preventDefault();
        break;
      case 'Enter':
        if (!open) return; // the form may submit
        event.preventDefault();
        if (active) this.select(active);
        else this.close();
        return;
      case 'Escape':
        // APG: Escape closes the list; with the list closed, it clears the field.
        event.preventDefault();
        event.stopPropagation();
        if (open) {
          this.close();
        } else {
          this.text.set('');
          this.search.set('');
          (event.target as HTMLInputElement).value = '';
          this.host.searchChanged?.('');
        }
        return;
      case 'Tab':
        this.close();
        return;
      case 'Backspace': {
        // Multiple selection: Backspace in an empty field removes the last chosen value.
        const last = this.values().at(-1);
        if (this.isMultiple() && !(event.target as HTMLInputElement).value && last !== undefined) {
          event.preventDefault();
          this.deselect(last);
        }
        return;
      }
      default:
        return; // text editing: the input event filters
    }
    this.keys.onKeydown(event);
  }

  private ensurePopover(): AdwPopover {
    if (!this.popoverRef) {
      const config = this.host.popupConfig;
      this.popoverRef = this.vcr.createComponent(AdwPopover);
      this.popoverRef.setInput('role', null);
      this.popoverRef.setInput('hasArrow', config.hasArrow);
      const popover = this.popoverRef.instance;
      popover.menu.set(true);
      popover.__align.set(config.align);
      popover.__gap.set(config.gap);
      popover.__position.set('below' satisfies PopoverPosition);
      popover.__owner.set(this.host.trigger() ?? null);
      popover.closed.subscribe(() => {
        // The popover gives focus back to its anchor; a combo row's anchor is
        // its arrow, so focus goes to the trigger when it was left nowhere.
        const trigger = this.host.trigger();
        const doc = trigger?.ownerDocument;
        if (this.refocus && doc && (doc.activeElement === doc.body || doc.activeElement === null)) trigger?.focus();
        // gtkdropdown.c popover_closed: the search is cleared. Autocomplete keeps its text.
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
export abstract class AdwDropdownBase<T = unknown>
  implements ControlValueAccessor, Validator, AdwOptionParent, DropdownHost<T>
{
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
  /**
   * A status colour (decision 0068), e.g. `warning` for a value outside the
   * reference range. A failed validation shows `error` instead. Say what the
   * status means in the field's hint; colour alone does not (WCAG 1.4.1).
   */
  readonly variant = input<StatusVariant | null>(null);
  /**
   * Makes the control a text field that filters the options as you type (APG
   * Combobox with list autocomplete; decision 0053). Text that names no option
   * leaves the value null and fails validation with `adwUnmatched`.
   */
  readonly autocomplete = input(false, { transform: booleanAttribute });
  /** Autocomplete: shows a "Searching…" row, while an app loads options for the text. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Text of the row shown when no option matches. Default: `No results for "…"`. */
  readonly noMatchesText = input<string | null>(null);
  /** Autocomplete: emitted as the user types, for apps that load options themselves. */
  readonly searchChange = output<string>();

  readonly options = contentChildren(AdwOption, { descendants: true });

  protected readonly formDisabled = signal(false);
  readonly controlDisabled = computed(() => this.disabled() || this.formDisabled());
  private readonly controlInvalid = signal(false);
  protected readonly isInvalid = computed(
    () => this.invalid() || this.controlInvalid() || this.dropdown.unmatched(),
  );
  protected readonly statusClass = computed(() => __statusClass(this.isInvalid(), this.variant()));

  abstract readonly popupConfig: DropdownPopupConfig;
  abstract trigger(): HTMLElement | undefined;
  abstract anchor(): HTMLElement | undefined;
  abstract popup(): HTMLElement | undefined;

  protected readonly dropdown = new DropdownController<T>(this);
  /** The option holding the value. */
  readonly selectedOption = this.dropdown.selectedOption;
  /** Whether the popup is open. */
  readonly isOpen = this.dropdown.isOpen;
  /** The row text when nothing matches. */
  protected readonly noMatches = computed(
    () => this.noMatchesText() ?? noMatchesLabel(this.dropdown.search()),
  );
  protected readonly searchingText = SEARCHING;

  private onChange: (value: T | null) => void = () => {};
  private onValidatorChange: () => void = () => {};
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
    effect(() => {
      this.dropdown.unmatched();
      untracked(() => this.onValidatorChange());
    });
  }

  searchChanged(text: string): void {
    this.searchChange.emit(text);
  }

  validate(_control: AbstractControl): ValidationErrors | null {
    return this.dropdown.unmatched() ? { adwUnmatched: { text: this.dropdown.text().trim() } } : null;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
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

  __optionClicked(option: AdwOption): void {
    this.dropdown.__optionClicked(option);
  }

  __optionHovered(option: AdwOption): void {
    this.dropdown.__optionHovered(option);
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
