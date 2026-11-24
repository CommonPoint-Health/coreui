// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtklistbox.c and libadwaita src/adw-action-row.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  DestroyRef,
  Directive,
  ElementRef,
  HostAttributeToken,
  InjectionToken,
  Injector,
  OnInit,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  linkedSignal,
  contentChild,
  contentChildren,
  inject,
  input,
  isDevMode,
  model,
  output,
  signal,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { FocusKeyManager } from '@angular/cdk/a11y';
import { SelectionModel } from '@angular/cdk/collections';

/**
 * GtkSelectionMode. `none`: a plain list (role `list`). The others make the
 * list an APG listbox: `single` (at most one row), `browse` (always one row once
 * one is chosen; it cannot be deselected), `multiple`.
 */
export type ListSelectionMode = 'none' | 'single' | 'browse' | 'multiple';

/**
 * What a row needs from the list it is in: AdwListBox / AdwBoxedList, or an
 * expander row's nested list. Internal.
 */
export interface AdwListHost {
  readonly selectionMode: Signal<ListSelectionMode>;
  readonly isDisabled: Signal<boolean>;
  readonly tabStop: Signal<AdwListRowBase | null>;
  isSelected(row: AdwListRowBase): boolean;
  rowClicked(row: AdwListRowBase, event: MouseEvent): void;
  rowDoubleClicked?(row: AdwListRowBase): void;
}

/** The list a row belongs to. Internal. */
export const ADW_LIST = new InjectionToken<AdwListHost>('ADW_LIST');
/** A row, for lists and activatable widgets to find. Internal. */
export const ADW_LIST_ROW = new InjectionToken<AdwListRowBase>('ADW_LIST_ROW');

/**
 * Something rows register with when they are created inside it: a preferences
 * page, whose dialog searches them (adw_preferences_page_get_rows). Rows in
 * the views of components on the page register too. Internal.
 */
export interface AdwRowRegistry {
  /** Adds a row; returns a function that removes it. */
  register(row: AdwListRowBase): () => void;
}

/** The row registry rows are in, if any. Internal. */
export const ADW_ROW_REGISTRY = new InjectionToken<AdwRowRegistry>('ADW_ROW_REGISTRY');

/** What the preferences dialog's search matches in a row. Internal. */
export interface RowSearchText {
  /** AdwPreferencesRow:title. */
  readonly title: string;
  /** AdwActionRow:subtitle; empty for rows that are not action rows. */
  readonly subtitle: string;
}

/** Elements a click on a row must leave alone (they handle it themselves). */
export const INTERACTIVE =
  'a[href], button, input, select, textarea, label, summary, [tabindex], [contenteditable]:not([contenteditable="false"])';

/**
 * Marks the control a row activates (AdwActionRow:activatable-widget). The
 * row becomes activatable: a click anywhere on it (outside other controls)
 * clicks this control, which is the row's keyboard stop. Unless the control
 * has its own `aria-label` / `aria-labelledby`, it is labelled by the row's
 * title and described by its subtitle, as GTK does.
 *
 * ```html
 * <adw-action-row title="Notify on critical results">
 *   <button adw-switch adwRowSuffix adwActivatableWidget [(active)]="notify"></button>
 * </adw-action-row>
 * ```
 */
@Directive({
  selector: '[adwActivatableWidget]',
  exportAs: 'adwActivatableWidget',
  host: {
    '[attr.aria-labelledby]': 'ownLabel ? ownLabelledBy : row?.labelId()',
    '[attr.aria-describedby]': 'ownDescription ?? row?.descriptionId()',
  },
})
export class AdwActivatableWidget {
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly row = inject(ADW_LIST_ROW, { optional: true });
  protected readonly ownLabelledBy = inject(new HostAttributeToken('aria-labelledby'), { optional: true });
  protected readonly ownLabel =
    this.ownLabelledBy !== null || inject(new HostAttributeToken('aria-label'), { optional: true }) !== null;
  protected readonly ownDescription = inject(new HostAttributeToken('aria-describedby'), { optional: true });
}

/**
 * State and behaviour shared by every row (GtkListBoxRow). Internal; the
 * public rows are AdwListBoxRow and AdwActionRow.
 */
@Directive({
  host: {
    class: 'adw-row',
    '[attr.role]': 'isOption() ? "option" : list ? "listitem" : null',
    '[attr.aria-selected]': 'isOption() ? (selected() ? "true" : "false") : null',
    '[attr.aria-disabled]': 'isOption() && isDisabled() ? "true" : null',
    '[attr.tabindex]': 'isOption() ? (isTabStop() ? "0" : "-1") : null',
    '[class.activatable]': 'isActivatable()',
    '[class.disabled]': 'isDisabled()',
    '(click)': 'onClick($event)',
    '(dblclick)': 'isOption() && !isDisabled() && list?.rowDoubleClicked?.(this)',
  },
})
export abstract class AdwListRowBase {
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly list = inject(ADW_LIST, { optional: true, skipSelf: true });

  /** Clicking the row, or its activator, emits `activated` (GtkListBoxRow:activatable). */
  readonly activatable = input(false, { transform: booleanAttribute });
  /** Whether the row can be selected in a selectable list (GtkListBoxRow:selectable). */
  readonly selectable = input(true, { transform: booleanAttribute });
  /** Disables the row (GTK sensitive = false). */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Makes the activator a link to this address. */
  readonly href = input<string | null>(null);

  /** The row was activated: click, Enter, or the activatable widget (AdwActionRow::activated). */
  readonly activated = output<void>();

  /** The control marked `adwActivatableWidget` inside the row's content, if any. */
  private readonly contentWidget = contentChild(AdwActivatableWidget, { descendants: true });
  /** A row's own activatable widget, from its view (switch row). Overridden by such rows. */
  protected readonly ownWidget: Signal<AdwActivatableWidget | undefined> = signal(undefined);
  protected readonly widget = computed(() => this.contentWidget() ?? this.ownWidget());
  /** Always activatable, with an activator (button row). Overridden by such rows. */
  protected readonly alwaysActivatable: boolean = false;

  /**
   * The row's own control that takes focus, if it has one (entry and spin
   * rows): it is the row's keyboard stop, and a click elsewhere on the row
   * focuses it (GTK pressed_cb). Overridden by such rows.
   */
  protected ownControl(): HTMLElement | null {
    return null;
  }

  /** Disabled by Angular forms (rows that are form controls). */
  protected readonly formDisabled = signal(false);

  constructor() {
    const registry = inject(ADW_ROW_REGISTRY, { optional: true });
    if (registry) inject(DestroyRef).onDestroy(registry.register(this));
  }

  /** @internal The text the preferences dialog's search matches. Overridden by rows with a title. */
  searchText(): RowSearchText {
    return { title: '', subtitle: '' };
  }

  readonly isOption = computed(() => !!this.list && this.list.selectionMode() !== 'none');
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled() || (this.list?.isDisabled() ?? false));
  readonly selected = computed(() => this.list?.isSelected(this) ?? false);
  protected readonly isTabStop = computed(() => this.list?.tabStop() === this);
  /** A stretched activator covers the row: activatable, no widget, not an option. */
  protected readonly showActivator = computed(
    () => !this.isOption() && (this.activatable() || this.alwaysActivatable) && !this.widget() && !this.ownControl(),
  );
  readonly isActivatable = computed(() => {
    if (this.isDisabled()) return false;
    if (this.isOption()) return this.selectable();
    return this.activatable() || this.alwaysActivatable || !!this.widget() || !!this.ownControl();
  });

  /** The row's value in a selectable list; rows with a `value` input override it. */
  protected rowValue(): unknown {
    return undefined;
  }

  /** The selection value: the row's `value`, or the row itself. */
  readonly selectionValue: Signal<unknown> = computed(() => {
    const value = this.rowValue();
    return value === undefined ? this : value;
  });

  /** Id of the element that names the row's activator / widget. */
  abstract labelId(): string | null;
  /** Id of the element that describes it, if any. */
  abstract descriptionId(): string | null;

  /** Activates the row as GTK does: clicks the activatable widget or emits `activated`. */
  activate(): void {
    if (this.isDisabled()) return;
    const widget = this.widget();
    if (widget) widget.element.click();
    else this.activated.emit();
  }

  /** Where arrow keys move focus to in a plain list; null if the row has no such stop. */
  focusTarget(): HTMLElement | null {
    if (this.isDisabled()) return null;
    if (this.isOption()) return this.element;
    const widget = this.widget();
    if (widget) return widget.element;
    return this.ownControl() ?? this.element.querySelector<HTMLElement>(':scope > .adw-row-activator');
  }

  protected onActivatorClick(event: MouseEvent): void {
    if (this.isDisabled()) {
      event.preventDefault();
      return;
    }
    this.activated.emit();
  }

  protected onClick(event: MouseEvent): void {
    if (this.isDisabled()) return;
    if (this.isOption()) {
      this.list?.rowClicked(this, event);
      return;
    }
    const widget = this.widget();
    const own = this.ownControl();
    if (!widget && !own) return;
    // A click on another control in the row (or on the widget itself) is its own.
    const target = event.target as Element | null;
    const control = target?.closest(INTERACTIVE);
    if (control && this.element.contains(control) && control !== this.element) return;
    if (widget) widget.element.click();
    else own?.focus();
  }
}

/**
 * Keeps `invalid` in step with the form control bound to the component
 * (invalid and touched or changed). Call from ngOnInit. Internal.
 */
export function trackInvalid(injector: Injector, destroyRef: DestroyRef, invalid: WritableSignal<boolean>): void {
  // Looked up, not injected: NgControl depends on the component's accessor.
  const control = injector.get(NgControl, null, { self: true, optional: true })?.control;
  if (!control) return;
  const update = () => invalid.set(control.invalid && (control.touched || control.dirty));
  update();
  const sub = control.events.subscribe(update);
  destroyRef.onDestroy(() => sub.unsubscribe());
}

/** Controls that use the arrow keys themselves (text fields, radios, spin buttons). Internal. */
export function usesArrows(t: HTMLElement): boolean {
  if (t instanceof HTMLInputElement && t.type !== 'checkbox') return true;
  if (t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return true;
  return t.getAttribute('role') === 'spinbutton';
}

/**
 * Plain lists: Up / Down / Home / End move between the rows' keyboard stops
 * (gtklistbox.c move_cursor). Controls that use the arrows keep them. Internal.
 */
export function moveBetweenRows(event: KeyboardEvent, rows: readonly AdwListRowBase[]): void {
  const keys = ['ArrowUp', 'ArrowDown', 'Home', 'End'];
  if (!keys.includes(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const targets = rows.map((r) => r.focusTarget()).filter((t): t is HTMLElement => !!t);
  const index = targets.indexOf(event.target as HTMLElement);
  if (index < 0 || usesArrows(event.target as HTMLElement)) return;
  const next =
    event.key === 'Home' ? 0
    : event.key === 'End' ? targets.length - 1
    : event.key === 'ArrowUp' ? index - 1
    : index + 1;
  const target = targets[next];
  if (!target) return;
  event.preventDefault();
  target.focus();
}

class ListKeyOption {
  constructor(readonly row: AdwListRowBase) {}
  get disabled(): boolean {
    return this.row.isDisabled();
  }
  getLabel(): string {
    return this.row.element.textContent?.trim() ?? '';
  }
  focus(): void {
    (this.row.focusTarget() ?? this.row.element).focus();
  }
}

/**
 * The list behaviour shared by AdwListBox and AdwBoxedList (GtkListBox).
 * Internal.
 */
@Directive({
  host: {
    class: 'adw-list',
    '[attr.role]': 'selectionMode() === "none" ? "list" : "listbox"',
    '[attr.aria-multiselectable]': 'selectionMode() === "multiple" ? "true" : null',
    '[attr.aria-disabled]': 'selectionMode() !== "none" && isDisabled() ? "true" : null',
    '[attr.aria-invalid]': 'selectionMode() !== "none" && invalid() ? "true" : null',
    '(keydown)': 'onKeydown($event)',
    '(focusin)': 'onFocusin($event)',
    '(focusout)': 'onFocusout($event)',
  },
})
export abstract class AdwListBase implements AdwListHost, ControlValueAccessor, OnInit {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  /** none (plain list), single, browse or multiple (GtkListBox:selection-mode). */
  readonly selectionMode = input<ListSelectionMode>('none');
  /**
   * With a selection mode, a click on a row selects and activates it (GtkListBox / GtkFlowBox
   * :activate-on-single-click, on by default as in GTK). Off, a click selects and a double click activates.
   */
  readonly activateOnSingleClick = input(true, { transform: booleanAttribute });
  /**
   * The selection: the selected row's value (or null) in `single` / `browse`,
   * an array of values in `multiple`. Also the form value.
   */
  readonly value = model<unknown>(null);
  /** Disables every row. */
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly allRows = contentChildren(ADW_LIST_ROW, { descendants: true });
  /** This list's rows, in order (not those of nested lists). */
  readonly rows: Signal<readonly AdwListRowBase[]> = computed(() => this.allRows().filter((r) => r.list === this));

  private readonly formDisabled = signal(false);
  readonly isDisabled: Signal<boolean> = computed(() => this.disabled() || this.formDisabled());
  /** The bound form control is invalid and has been touched or changed. */
  protected readonly invalid = signal(false);

  private readonly focused = signal<AdwListRowBase | null>(null);
  /** Shift+click / Shift+arrow extend from here (GTK's selected_row anchor). */
  private anchor: AdwListRowBase | null = null;

  private readonly selectionModel = linkedSignal(
    () => new SelectionModel<unknown>(this.selectionMode() === 'multiple', [], false),
  );
  private readonly selectionRevision = signal(0);
  private readonly selectedValues = computed<readonly unknown[]>(() => {
    this.selectionRevision();
    return this.selectionModel().selected;
  });

  /** The option that takes Tab (roving tabindex): focused, else first selected, else first. */
  readonly tabStop: Signal<AdwListRowBase | null> = computed(() => {
    const options = this.rows().filter((r) => !r.isDisabled());
    const focused = this.focused();
    if (focused && options.includes(focused)) return focused;
    return options.find((r) => r.selected()) ?? options[0] ?? null;
  });

  private onChange: (value: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    effect(() => {
      const mode = this.selectionMode();
      const value = this.value();
      const model = this.selectionModel();
      const values = mode === 'multiple'
        ? (Array.isArray(value) ? value : [])
        : (value === null || value === undefined ? [] : [value]);
      model.setSelection(...values);
      this.selectionRevision.update((revision) => revision + 1);
    });
    afterNextRender(() => {
      if (!isDevMode() || this.selectionMode() === 'none') return;
      for (const row of this.rows()) {
        if (row.element.querySelector(INTERACTIVE)) {
          console.warn(
            'adw-list: a row in a selectable list contains an interactive element. Listbox options ' +
              'cannot hold controls; use selectionMode="none" instead.',
            row.element,
          );
        }
      }
    });
  }

  ngOnInit(): void {
    // Looked up here, not injected: NgControl depends on this accessor.
    const control = this.injector.get(NgControl, null, { self: true, optional: true })?.control;
    if (!control) return;
    const update = () => this.invalid.set(control.invalid && (control.touched || control.dirty));
    update();
    const sub = control.events.subscribe(update);
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }

  isSelected(row: AdwListRowBase): boolean {
    this.selectionRevision();
    return this.selectionModel().isSelected(row.selectionValue());
  }

  /** Selects one row (replacing the selection), as a plain click does. */
  selectRow(row: AdwListRowBase): void {
    if (!this.canSelect(row)) return;
    this.anchor = row;
    this.commit(this.selectionMode() === 'multiple' ? [row.selectionValue()] : row.selectionValue());
  }

  /** Deselects every row (not in `browse`, which keeps its row). */
  unselectAll(): void {
    if (this.selectionMode() === 'browse') return;
    this.commit(this.selectionMode() === 'multiple' ? [] : null);
  }

  /** Selects every selectable row (`multiple` only). */
  selectAll(): void {
    if (this.selectionMode() !== 'multiple') return;
    this.commit(this.rows().filter((r) => this.canSelect(r)).map((r) => r.selectionValue()));
  }

  /** @internal Click on an option (GTK: plain = select, Ctrl = toggle, Shift = range). */
  rowClicked(row: AdwListRowBase, event: MouseEvent): void {
    row.element.focus();
    if (!this.canSelect(row)) return;
    const mode = this.selectionMode();
    const toggle = event.ctrlKey || event.metaKey;
    if (mode === 'multiple' && event.shiftKey && this.anchor) this.selectRange(this.anchor, row, toggle);
    else if (toggle) this.toggle(row);
    else this.selectRow(row);
    // gtklistbox.c click_gesture_released: select and activate on the first press in single-click mode.
    // GTK then ignores Ctrl / Shift; here they still modify the selection (and do not activate).
    if (this.activateOnSingleClick() && event.detail <= 1 && !toggle && !event.shiftKey) row.activate();
  }

  /** @internal gtklistbox.c click_gesture_pressed: a double click activates when single clicks do not. */
  rowDoubleClicked(row: AdwListRowBase): void {
    if (!this.activateOnSingleClick() && this.canSelect(row)) row.activate();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.selectionMode() === 'none') this.plainKeydown(event);
    else this.listboxKeydown(event);
  }

  /** 1-D listbox navigation can use the CDK key manager; 2-D layouts override this. */
  protected usesFocusKeyManager(): boolean {
    return true;
  }

  /**
   * The element a navigation key moves to from `current` among `items`, or
   * `undefined` when the key does not navigate. A list moves with Up / Down /
   * Home / End (gtklistbox.c move_cursor); the flow box overrides this for 2-D.
   */
  protected adjacent(key: string, current: HTMLElement, items: readonly HTMLElement[]): HTMLElement | null | undefined {
    const index = items.indexOf(current);
    switch (key) {
      case 'ArrowDown':
        return items[index + 1] ?? null;
      case 'ArrowUp':
        return items[index - 1] ?? null;
      case 'Home':
        return items[0] ?? null;
      case 'End':
        return items[items.length - 1] ?? null;
      default:
        return undefined;
    }
  }

  /** Plain list: navigation keys move between the rows' keyboard stops; controls keep keys they use. */
  private plainKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const targets = this.rows()
      .map((r) => r.focusTarget())
      .filter((t): t is HTMLElement => !!t);
    const t = event.target as HTMLElement;
    if (!targets.includes(t) || usesArrows(t)) return;
    const next = this.adjacent(event.key, t, targets);
    if (next === undefined) return;
    event.preventDefault();
    next?.focus();
  }

  /** APG Listbox keyboard; selection follows focus in single / browse (GTK). */
  private listboxKeydown(event: KeyboardEvent): void {
    const options = this.rows().filter((r) => !r.isDisabled());
    const current = options.find((r) => r.element === event.target);
    if (!current) return;
    const mode = this.selectionMode();
    const ctrl = event.ctrlKey || event.metaKey;

    switch (event.key) {
      case ' ':
        event.preventDefault();
        if (mode === 'multiple' || (ctrl && mode === 'single')) this.toggle(current);
        else this.selectRow(current);
        return;
      case 'Enter':
        event.preventDefault();
        if (mode !== 'multiple') this.selectRow(current);
        current.activate();
        return;
      case 'a':
      case 'A':
        if (ctrl && mode === 'multiple') {
          event.preventDefault();
          this.selectAll();
        }
        return;
    }

    if (!this.usesFocusKeyManager()) {
      const elements = options.map((r) => r.element);
      const target = this.adjacent(event.key, current.element, elements);
      if (target === undefined) return;
      event.preventDefault();
      const next = options[elements.indexOf(target as HTMLElement)];
      if (!next || next === current) return;
      next.element.focus();
      if (mode === 'multiple') {
        if (event.shiftKey && this.anchor) this.selectRange(this.anchor, next, false);
      } else if (!ctrl) {
        this.selectRow(next);
      }
      return;
    }

    const keyOptions = options.map((r) => new ListKeyOption(r));
    const keyCurrent = keyOptions.find((option) => option.row === current);
    if (!keyCurrent) return;
    const manager = new FocusKeyManager<ListKeyOption>(keyOptions)
      .withVerticalOrientation(true)
      .withWrap()
      .withHomeAndEnd()
      .withTypeAhead()
      .skipPredicate((option) => option.disabled);
    manager.setActiveItem(keyCurrent);
    manager.onKeydown(event);
    const next = manager.activeItem?.row;
    if (!next || next === current) return;
    if (mode === 'multiple') {
      if (event.shiftKey && this.anchor) this.selectRange(this.anchor, next, false);
    } else if (!ctrl) {
      this.selectRow(next);
    }
  }

  protected onFocusin(event: FocusEvent): void {
    const row = this.rows().find((r) => r.element === event.target);
    if (row) this.focused.set(row);
  }

  protected onFocusout(event: FocusEvent): void {
    if (!this.element.contains(event.relatedTarget as Node | null)) this.onTouched();
  }

  private canSelect(row: AdwListRowBase): boolean {
    return this.selectionMode() !== 'none' && row.selectable() && !row.isDisabled();
  }

  private toggle(row: AdwListRowBase): void {
    if (!this.canSelect(row)) return;
    const mode = this.selectionMode();
    const value = row.selectionValue();
    if (mode === 'multiple') {
      const values = this.selectedValues();
      this.commit(values.includes(value) ? values.filter((v) => v !== value) : [...values, value]);
      this.anchor = row;
    } else if (row.selected()) {
      this.unselectAll();
    } else {
      this.selectRow(row);
    }
  }

  private selectRange(from: AdwListRowBase, to: AdwListRowBase, extend: boolean): void {
    const rows = this.rows();
    const [a, b] = [rows.indexOf(from), rows.indexOf(to)].sort((x, y) => x - y);
    const range = rows.slice(a, b + 1).filter((r) => this.canSelect(r)).map((r) => r.selectionValue());
    const base = extend ? this.selectedValues().filter((v) => !range.includes(v)) : [];
    this.commit([...base, ...range]);
  }

  private commit(value: unknown): void {
    if (this.isDisabled()) return;
    const model = this.selectionModel();
    const values = this.selectionMode() === 'multiple'
      ? (Array.isArray(value) ? value : [])
      : (value === null || value === undefined ? [] : [value]);
    model.setSelection(...values);
    this.selectionRevision.update((revision) => revision + 1);
    this.value.set(value);
    this.onChange(value);
  }

  writeValue(value: unknown): void {
    this.value.set(value ?? (this.selectionMode() === 'multiple' ? [] : null));
  }

  registerOnChange(fn: (value: unknown) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}

/**
 * The stretched activator every row type renders (internal): a button, or a
 * link with `href`, covering the row beneath its content.
 */
export const ROW_ACTIVATOR = `
  @if (showActivator()) {
    @if (href(); as href) {
      <a class="adw-row-activator"
         [attr.href]="isDisabled() ? null : href"
         [attr.role]="isDisabled() ? 'link' : null"
         [attr.aria-disabled]="isDisabled() ? 'true' : null"
         [attr.aria-labelledby]="labelId()"
         [attr.aria-describedby]="descriptionId()"
         (click)="onActivatorClick($event)"></a>
    } @else {
      <button type="button" class="adw-row-activator"
         [disabled]="isDisabled()"
         [attr.aria-labelledby]="labelId()"
         [attr.aria-describedby]="descriptionId()"
         (click)="onActivatorClick($event)"></button>
    }
  }
`;
