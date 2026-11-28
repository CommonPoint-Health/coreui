// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on GTK gtk/gtkeditablelabel.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  OnInit,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
} from '@angular/core';
import { NG_VALUE_ACCESSOR, NgControl, type ControlValueAccessor } from '@angular/forms';
import { __statusClass, type StatusVariant } from 'adwaita-clinical';
import { hasModifierKey } from '@angular/cdk/keycodes';

const HINT = $localize`:@@adw.editable-label.hint:Press Enter to edit`;

/**
 * Text that turns into a text field to edit it (GtkEditableLabel).
 *
 * ```html
 * <adw-editable-label label="Patient alias" [(text)]="alias" />
 * <adw-editable-label label="Room" [formControl]="room" />
 * ```
 *
 * Click it, or press Enter or Space while it has focus, to edit; Enter keeps
 * the new text, Escape restores the old one, and moving focus elsewhere keeps
 * it (gtk_editable_label_focus_out). While not editing it is a button named
 * by `label` and the text; while editing, the text field has that name. Works
 * as a form control (`ControlValueAccessor`): the value is the text, written
 * when editing ends.
 */
@Component({
  selector: 'adw-editable-label',
  exportAs: 'adwEditableLabel',
  styleUrl: './editable-label.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AdwEditableLabel), multi: true }],
  host: {
    class: 'adw-editable-label',
    '[class.editing]': 'editing()',
    '[class]': 'statusClass()',
    '[attr.role]': 'editing() ? null : "button"',
    '[attr.tabindex]': 'editing() ? null : isDisabled() ? -1 : 0',
    '[attr.aria-label]': 'editing() ? null : accessibleName()',
    '[attr.aria-description]': 'editing() || isDisabled() ? null : hint',
    '[attr.aria-disabled]': 'isDisabled() ? "true" : null',
    '[attr.aria-invalid]': 'invalid() ? "true" : null',
    '(click)': 'onClick($event)',
    '(keydown)': 'onHostKeydown($event)',
    '(focusout)': 'onFocusOut()',
  },
  template: `
    @if (editing()) {
      <input class="text" type="text" [value]="draft()" [attr.aria-label]="label() || null"
             [attr.aria-invalid]="invalid() ? 'true' : null"
             (input)="onInput($event)" (keydown)="onFieldKeydown($event)" />
    } @else {
      <span class="label">{{ text() }}</span>
    }
  `,
})
export class AdwEditableLabel implements ControlValueAccessor, OnInit {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly hint = HINT;

  /** The text (GtkEditable:text). Two-way bindable; also the form control's value. */
  readonly text = model('');
  /** Whether the text field is shown (GtkEditableLabel:editing). Setting it to false discards the edit. */
  readonly editing = model(false);
  /** What the text is, for assistive technology (e.g. "Room"). */
  readonly label = input('');
  /** Not editable (GtkEditable:editable = FALSE); also set by a disabled form control. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * A status colour (decision 0068), e.g. `warning` for a value outside the
   * reference range. A failed validation shows `error` instead. Say what the
   * status means in the field's hint; colour alone does not (WCAG 1.4.1).
   */
  readonly variant = input<StatusVariant | null>(null);

  /** The text was changed by editing (GtkEditable::changed, once per edit). */
  readonly changed = output<string>();

  /** The text being edited; starts from `text` each time editing starts. */
  protected readonly draft = linkedSignal({ source: () => [this.editing(), this.text()] as const, computation: ([, t]) => t });
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly invalid = signal(false);
  protected readonly statusClass = computed(() => __statusClass(this.invalid(), this.variant()));
  protected readonly accessibleName = computed(() => {
    const label = this.label();
    const text = this.text();
    return label ? (text ? $localize`:@@adw.editable-label.name:${label}:label:: ${text}:text:` : label) : null;
  });

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};
  /** Whether focus was inside when editing ended, so it goes back to the label. */
  private returnFocus = false;
  private stopSoon: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    let wasEditing = false;
    afterRenderEffect(() => {
      const editing = this.editing();
      if (editing && !wasEditing) {
        // start_editing grabs focus on the text, which selects it all.
        const field = this.host.querySelector<HTMLInputElement>('input.text');
        field?.focus();
        field?.select();
      } else if (!editing && wasEditing && this.returnFocus) {
        this.host.focus({ focusVisible: true } as FocusOptions);
      }
      wasEditing = editing;
    });
    afterRenderEffect(() => {
      // Becoming uneditable stops editing, discarding the edit (GtkEditable:editable notify).
      if (this.isDisabled() && this.editing()) this.stopEditing(false);
    });
    this.destroyRef.onDestroy(() => this.clearStopSoon());
  }

  ngOnInit(): void {
    // Looked up, not injected: NgControl depends on this accessor.
    const control = this.injector.get(NgControl, null, { self: true, optional: true })?.control;
    if (!control) return;
    const update = () => this.invalid.set(control.invalid && (control.touched || control.dirty));
    update();
    const sub = control.events.subscribe(update);
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }

  /** Shows the text field (gtk_editable_label_start_editing). */
  startEditing(): void {
    if (this.isDisabled() || this.editing()) return;
    this.editing.set(true);
  }

  /** Hides the text field, keeping the edited text if `commit` (gtk_editable_label_stop_editing). */
  stopEditing(commit: boolean): void {
    this.clearStopSoon();
    if (!this.editing()) return;
    const active = this.host.ownerDocument.activeElement;
    this.returnFocus = !active || active === this.host.ownerDocument.body || this.host.contains(active);
    if (commit && this.draft() !== this.text()) {
      const value = this.draft();
      this.text.set(value);
      this.onChange(value);
      this.changed.emit(value);
    }
    this.editing.set(false);
    this.onTouched();
  }

  protected onClick(event: MouseEvent): void {
    if (!this.editing() && event.button === 0) this.startEditing();
  }

  protected onHostKeydown(event: KeyboardEvent): void {
    // Keys from the text field bubble here too, after Enter has already ended editing.
    if (event.target !== this.host || this.editing() || hasModifierKey(event, 'altKey', 'ctrlKey', 'metaKey')) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.startEditing();
    }
  }

  protected onInput(event: Event): void {
    this.draft.set((event.target as HTMLInputElement).value);
  }

  protected onFieldKeydown(event: KeyboardEvent): void {
    if (event.isComposing) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      this.stopEditing(true);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.stopEditing(false);
    }
  }

  /** stop_editing_soon: keep the edit once focus has really left (not just moved inside). */
  protected onFocusOut(): void {
    if (!this.editing()) {
      this.onTouched();
      return;
    }
    this.clearStopSoon();
    this.stopSoon = setTimeout(() => {
      this.stopSoon = null;
      if (!this.host.contains(this.host.ownerDocument.activeElement)) this.stopEditing(true);
    }, 100);
  }

  private clearStopSoon(): void {
    if (this.stopSoon !== null) clearTimeout(this.stopSoon);
    this.stopSoon = null;
  }

  writeValue(value: string | null): void {
    this.text.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}
