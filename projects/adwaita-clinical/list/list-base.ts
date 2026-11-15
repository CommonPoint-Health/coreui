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
  contentChild,
  contentChildren,
  inject,
  input,
  isDevMode,
  model,
  output,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';

/**
 * GtkSelectionMode. `none`: a plain list (role `list`). The others make the
 * list an APG listbox: `single` (at most one row), `browse` (always one row once
 * one is chosen; it cannot be deselected), `multiple`.
 */
export type ListSelectionMode = 'none' | 'single' | 'browse' | 'multiple';

/** The list a row belongs to. Internal. */
export const ADW_LIST = new InjectionToken<AdwListBase>('ADW_LIST');
/** A row, for lists and activatable widgets to find. Internal. */
export const ADW_LIST_ROW = new InjectionToken<AdwListRowBase>('ADW_LIST_ROW');

/** Elements a click on a row must leave alone (they handle it themselves). */
export const INTERACTIVE =
  'a[href], button, input, select, textarea, label, summary, [tabindex], [contenteditable]:not([contenteditable="false"])';

let nextId = 0;
/** A document-unique id with the given prefix. Internal. */
export function uniqueId(prefix: string): string {
  return `${prefix}-${nextId++}`;
}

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
  },
})
export abstract class AdwListRowBase {
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly list = inject(ADW_LIST, { optional: true, skipSelf: true });

  /** The row's value in a selectable list (defaults to the row itself). */
  readonly value = input<unknown>(undefined);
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

  /** The control marked `adwActivatableWidget` inside the row, if any. */
  protected readonly widget = contentChild(AdwActivatableWidget, { descendants: true });

  readonly isOption = computed(() => !!this.list && this.list.selectionMode() !== 'none');
  readonly isDisabled = computed(() => this.disabled() || (this.list?.isDisabled() ?? false));
  readonly selected = computed(() => this.list?.isSelected(this) ?? false);
  protected readonly isTabStop = computed(() => this.list?.tabStop() === this);
  /** A stretched activator covers the row: activatable, no widget, not an option. */
  protected readonly showActivator = computed(() => !this.isOption() && this.activatable() && !this.widget());
  readonly isActivatable = computed(() => {
    if (this.isDisabled()) return false;
    if (this.isOption()) return this.selectable();
    return this.activatable() || !!this.widget();
  });

  /** The selection value: `value`, or the row itself. */
  readonly selectionValue = computed(() => (this.value() === undefined ? this : this.value()));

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
    return this.element.querySelector<HTMLElement>(':scope > .adw-row-activator');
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
    if (!widget) return;
    // A click on another control in the row (or on the widget itself) is its own.
    const target = event.target as Element | null;
    const control = target?.closest(INTERACTIVE);
    if (control && this.element.contains(control) && control !== this.element) return;
    widget.element.click();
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
export abstract class AdwListBase implements ControlValueAccessor, OnInit {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  /** none (plain list), single, browse or multiple (GtkListBox:selection-mode). */
  readonly selectionMode = input<ListSelectionMode>('none');
  /**
   * The selection: the selected row's value (or null) in `single` / `browse`,
   * an array of values in `multiple`. Also the form value.
   */
  readonly value = model<unknown>(null);
  /** Disables every row. */
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly allRows = contentChildren(ADW_LIST_ROW, { descendants: true });
  /** This list's rows, in order (not those of nested lists). */
  readonly rows = computed(() => this.allRows().filter((r) => r.list === this));

  private readonly formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  /** The bound form control is invalid and has been touched or changed. */
  protected readonly invalid = signal(false);

  private readonly focused = signal<AdwListRowBase | null>(null);
  /** Shift+click / Shift+arrow extend from here (GTK's selected_row anchor). */
  private anchor: AdwListRowBase | null = null;

  private readonly selectedValues = computed<readonly unknown[]>(() => {
    const v = this.value();
    if (this.selectionMode() === 'multiple') return Array.isArray(v) ? v : [];
    return v === null || v === undefined ? [] : [v];
  });

  /** The option that takes Tab (roving tabindex): focused, else first selected, else first. */
  readonly tabStop = computed<AdwListRowBase | null>(() => {
    const options = this.rows().filter((r) => !r.isDisabled());
    const focused = this.focused();
    if (focused && options.includes(focused)) return focused;
    return options.find((r) => r.selected()) ?? options[0] ?? null;
  });

  private onChange: (value: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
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
    return this.selectedValues().includes(row.selectionValue());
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
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.selectionMode() === 'none') this.plainKeydown(event);
    else this.listboxKeydown(event);
  }

  /** Plain list: arrows move between the rows' activators / widgets (gtklistbox.c move_cursor). */
  private plainKeydown(event: KeyboardEvent): void {
    const keys = ['ArrowUp', 'ArrowDown', 'Home', 'End'];
    if (!keys.includes(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const targets = this.rows()
      .map((r) => r.focusTarget())
      .filter((t): t is HTMLElement => !!t);
    const index = targets.indexOf(event.target as HTMLElement);
    if (index < 0) return;
    // Controls that use the arrows themselves keep them.
    const t = event.target as HTMLElement;
    if (t instanceof HTMLInputElement && t.type !== 'checkbox') return;
    if (t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return;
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

  /** APG Listbox keyboard; selection follows focus in single / browse (GTK). */
  private listboxKeydown(event: KeyboardEvent): void {
    const options = this.rows().filter((r) => !r.isDisabled());
    const current = options.find((r) => r.element === event.target);
    if (!current) return;
    const mode = this.selectionMode();
    const ctrl = event.ctrlKey || event.metaKey;
    const index = options.indexOf(current);
    let next: AdwListRowBase | undefined;

    switch (event.key) {
      case 'ArrowDown':
        next = options[index + 1];
        break;
      case 'ArrowUp':
        next = options[index - 1];
        break;
      case 'Home':
        next = options[0];
        break;
      case 'End':
        next = options[options.length - 1];
        break;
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
      default:
        return;
    }

    event.preventDefault();
    if (!next || next === current) return;
    next.element.focus();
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
