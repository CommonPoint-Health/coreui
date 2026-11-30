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
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  __statusClass,
  type StatusVariant,
  __trackInvalid,
  __CpuiValueAccessor,
  __twoWay,
} from 'commonpoint-health-coreui';
import { hasModifierKey } from '@angular/cdk/keycodes';

const HINT = $localize`:@@cpui.editable-label.hint:Press Enter to edit`;

/**
 * Text that turns into a text field to edit it (GtkEditableLabel).
 *
 * ```html
 * <cpui-editable-label label="Patient alias" [(text)]="alias" />
 * <cpui-editable-label label="Room" [formControl]="room" />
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
  selector: 'cpui-editable-label',
  exportAs: 'cpuiEditableLabel',
  styleUrl: './editable-label.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CpuiEditableLabel), multi: true }],
  host: {
    class: 'cpui-editable-label',
    '[class.editing]': 'editingState()',
    '[class]': 'statusClass()',
    '[attr.role]': 'editingState() ? null : readonly() ? "textbox" : "button"',
    '[attr.tabindex]': 'editingState() ? null : isDisabled() ? -1 : 0',
    '[attr.aria-label]': 'editingState() ? null : readonly() ? label() || null : accessibleName()',
    '[attr.aria-description]': 'editingState() || isDisabled() || readonly() ? null : hint',
    '[attr.aria-disabled]': 'isDisabled() ? "true" : null',
    '[attr.aria-readonly]': 'readonly() && !editingState() ? "true" : null',
    '[attr.aria-invalid]': 'invalid() ? "true" : null',
    '(click)': 'onClick($event)',
    '(keydown)': 'onHostKeydown($event)',
    '(focusout)': 'onFocusOut()',
  },
  template: `
    @if (editingState()) {
      <input class="text" type="text" [value]="draft()" [attr.aria-label]="label() || null"
             [attr.aria-invalid]="invalid() ? 'true' : null"
             (input)="onInput($event)" (keydown)="onFieldKeydown($event)" />
    } @else {
      <span class="label">{{ text() }}</span>
    }
  `,
})
export class CpuiEditableLabel extends __CpuiValueAccessor<string> implements OnInit {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly hint = HINT;

  /** The text (GtkEditable:text). Two-way bindable; also the form control's value. */
  readonly text = model('');
  /** Whether the text field is shown (GtkEditableLabel:editing). Setting it to false discards the edit. */
  readonly editing = input(false, { transform: booleanAttribute });
  readonly editingChange = output<boolean>();
  /** Current `editing`: follows the input; `set()` changes it from code and emits `editingChange`. */
  readonly editingState = __twoWay(this.editing, this.editingChange);
  /** What the text is, for assistive technology (e.g. "Room"). */
  readonly label = input('');
  /** Not editable (GtkEditable:editable = FALSE); also set by a disabled form control. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * The text shows and can be focused and copied, but not edited: a read-only text box
   * (`role="textbox"`, `aria-readonly`) named by `label`, instead of a button.
   */
  readonly readonly = input(false, { transform: booleanAttribute });
  /**
   * A status colour (decision 0068), e.g. `warning` for a value outside the
   * reference range. A failed validation shows `error` instead. Say what the
   * status means in the field's hint; colour alone does not (WCAG 1.4.1).
   */
  readonly variant = input<StatusVariant | null>(null);

  /** The text was changed by editing (GtkEditable::changed, once per edit). */
  readonly changed = output<string>();

  /** The text being edited; starts from `text` each time editing starts. */
  protected readonly draft = linkedSignal({ source: () => [this.editingState(), this.text()] as const, computation: ([, t]) => t });
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly invalid = signal(false);
  protected readonly statusClass = computed(() => __statusClass(this.invalid(), this.variant()));
  protected readonly accessibleName = computed(() => {
    const label = this.label();
    const text = this.text();
    return label ? (text ? $localize`:@@cpui.editable-label.name:${label}:label:: ${text}:text:` : label) : null;
  });

  /** Whether focus was inside when editing ended, so it goes back to the label. */
  private returnFocus = false;
  private stopSoon: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    super();
    let wasEditing = false;
    afterRenderEffect(() => {
      const editing = this.editingState();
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
      if ((this.isDisabled() || this.readonly()) && this.editingState()) this.stopEditing(false);
    });
    this.destroyRef.onDestroy(() => this.clearStopSoon());
  }

  ngOnInit(): void {
    __trackInvalid(this.injector, this.destroyRef, this.invalid);
  }

  /** Shows the text field (gtk_editable_label_start_editing). */
  startEditing(): void {
    if (this.isDisabled() || this.readonly() || this.editingState()) return;
    this.editingState.set(true);
  }

  /** Hides the text field, keeping the edited text if `commit` (gtk_editable_label_stop_editing). */
  stopEditing(commit: boolean): void {
    this.clearStopSoon();
    if (!this.editingState()) return;
    const active = this.host.ownerDocument.activeElement;
    this.returnFocus = !active || active === this.host.ownerDocument.body || this.host.contains(active);
    if (commit && this.draft() !== this.text()) {
      const value = this.draft();
      this.text.set(value);
      this.onChange(value);
      this.changed.emit(value);
    }
    this.editingState.set(false);
    this.onTouched();
  }

  protected onClick(event: MouseEvent): void {
    if (!this.editingState() && event.button === 0) this.startEditing();
  }

  protected onHostKeydown(event: KeyboardEvent): void {
    // Keys from the text field bubble here too, after Enter has already ended editing.
    if (event.target !== this.host || this.editingState() || hasModifierKey(event, 'altKey', 'ctrlKey', 'metaKey')) return;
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
    if (!this.editingState()) {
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
}
