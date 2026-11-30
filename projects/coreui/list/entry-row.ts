// SPDX-License-Identifier: LGPL-3.0-or-later
// Behaviour modelled on libadwaita src/adw-entry-row.c and src/adw-password-entry-row.c (LGPL-2.1-or-later), used under LGPL-3.0-or-later.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  OnInit,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CpuiButton } from 'commonpoint-health-coreui/button';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CPUI_LIST_ROW, CpuiListRowBase, type RowSearchText } from './list-base';
import { __uniqueId as uniqueId, __statusClass, type StatusVariant, __loadStyles, __trackInvalid } from 'commonpoint-health-coreui';
import { __CpuiListStyles } from './list-styles';
import { __CpuiRowsStyles } from './rows-styles';

const APPLY = $localize`:@@cpui.entry-row.apply:Apply`;
// Shared with CpuiPasswordEntry: the same strings, translated once.
const SHOW = $localize`:@@cpui.password-entry.show:Show Text`;
const CAPS_LOCK = $localize`:@@cpui.password-entry.caps-lock:Caps Lock is on`;

/** The input purposes an entry row's text field can have. */
export type EntryRowType = 'text' | 'email' | 'tel' | 'url' | 'search' | 'number';

/**
 * The entry row template. `suffix` is extra content after the projected
 * suffixes (the password row's peek button). Internal.
 */
function entryRowTemplate(suffix: string): string {
  return `
    <div class="content">
      <div class="prefixes"><ng-content select="[cpuiRowPrefix]" /></div>
      <div class="editable-area" [class.empty]="isEmpty()">
        <label class="title" [class.subtitle]="!isEmpty()" [for]="inputId" [id]="titleId">{{ title() }}</label>
        <input #field class="text"
               [id]="inputId"
               [type]="textType()"
               [value]="text()"
               [readOnly]="!isEditable()"
               [disabled]="isDisabled()"
               [attr.autocomplete]="autocomplete()"
               [attr.inputmode]="inputMode()"
               [attr.maxlength]="maxLength() || null"
               [attr.aria-invalid]="invalid() ? 'true' : null"
               (input)="onInput(field.value)"
               (keydown)="onKeydown($event)"
               (focus)="setEditing(true)"
               (blur)="setEditing(false); onTouched()" />
        @if (showIndicatorNow()) {
          <cpui-icon class="indicator" name="caps-lock-symbolic" [label]="capsLockLabel" [attr.title]="capsLockLabel" />
        }
        @if (textChanged()) {
          <button cpui-button variant="suggested" circular class="apply-button"
                  [attr.aria-label]="applyLabel" [attr.title]="applyLabel"
                  (mousedown)="$event.preventDefault()" (click)="apply()">
            <cpui-icon name="cpui-entry-apply-symbolic" />
          </button>
        }
        @if (showEditIcon()) {
          <cpui-icon class="edit-icon" name="cpui-entry-edit-symbolic" [class.disabled]="!isEditable()" />
        }
      </div>
      <div class="suffixes"><ng-content select="[cpuiRowSuffix]" />${suffix}</div>
    </div>`;
}

/**
 * Text entry, form behaviour and the floating title shared by the entry rows.
 * Internal.
 */
@Directive({
  host: {
    class: 'cpui-entry-row entry',
    '[class.focused]': 'editing()',
    '[class.monospace]': 'monospace()',
    '[class]': 'statusClass()',
  },
})
export abstract class CpuiEntryRowBase extends CpuiListRowBase implements ControlValueAccessor, OnInit {
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  protected readonly titleId = uniqueId('cpui-row-title');
  protected readonly inputId = uniqueId('cpui-entry-row-text');
  protected readonly applyLabel = APPLY;
  protected readonly capsLockLabel = CAPS_LOCK;

  /** The title, which labels the text field (CpuiPreferencesRow:title). */
  readonly title = input<string>('');
  /** The text (GtkEditable:text). Also the form value. */
  readonly text = model<string>('');
  /** Whether the text can be edited (GtkEditable:editable); read-only otherwise. */
  readonly editable = input(true, { transform: booleanAttribute });
  /** The text shows and can be focused and copied, but not changed (the text field's `readonly`). */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Show an apply button after the text changes; Enter applies too (CpuiEntryRow:show-apply-button). */
  readonly showApplyButton = input(false, { transform: booleanAttribute });
  /** The text in the monospace font (`.monospace`). */
  readonly monospace = input(false, { transform: booleanAttribute });
  /**
   * A status colour (decision 0068), e.g. `warning` for a value outside the
   * reference range. A failed validation shows `error` instead. Say what the
   * status means in the field's hint; colour alone does not (WCAG 1.4.1).
   */
  readonly variant = input<StatusVariant | null>(null);
  /** The `autocomplete` attribute of the text field. */
  readonly autocomplete = input<string | null>(null);
  /** The `inputmode` attribute of the text field. */
  readonly inputMode = input<string | null>(null);
  /** Maximum length of the text; 0 = no limit (GtkEditable max-length). */
  readonly maxLength = input(0, { transform: numberAttribute });

  /** The apply button was pressed, or Enter with the button shown (CpuiEntryRow::apply). */
  readonly apply$ = output<void>({ alias: 'apply' });
  /** Enter was pressed without the apply button (CpuiEntryRow::entry-activated). */
  readonly entryActivated = output<void>();

  /** Focus is in the text field (GTK's `editing` / `.focused`). */
  protected readonly editing = signal(false);
  /** Changed since focusing, with the apply button enabled (GTK's text_changed). */
  protected readonly textChanged = signal(false);
  protected readonly invalid = signal(false);
  protected readonly statusClass = computed(() => __statusClass(this.invalid(), this.variant()));
  /** Show the indicator icon while editing (the password row's Caps Lock). */
  protected readonly showIndicator = signal(false);

  /** The type of the text field. */
  protected abstract textType(): string;

  protected readonly isEditable = computed(() => this.editable() && !this.readonly());

  /** Title large in the field while there is nothing to show (adw-entry-row.c update_empty). */
  protected readonly isEmpty = computed(
    () => !this.text() && !(this.editing() && this.isEditable()) && !this.textChanged(),
  );
  protected readonly showEditIcon = computed(() => !this.textChanged() && (!this.editing() || !this.isEditable()));
  protected readonly showIndicatorNow = computed(() => this.editing() && this.showIndicator());

  private onChange: (value: string) => void = () => {};
  protected onTouched: () => void = () => {};

  protected override ownControl(): HTMLElement | null {
    return this.field().nativeElement;
  }

  ngOnInit(): void {
    __trackInvalid(this.injector, this.destroyRef, this.invalid);
  }

  /** Applies the change (the apply button), as GTK's apply_button_clicked_cb. */
  apply(): void {
    this.textChanged.set(false);
    this.apply$.emit();
  }

  /** Focuses the text field. */
  focus(): void {
    this.field().nativeElement.focus();
  }

  protected setEditing(editing: boolean): void {
    this.editing.set(editing);
  }

  protected onInput(text: string): void {
    if (this.showApplyButton() && this.editing()) this.textChanged.set(true);
    this.text.set(text);
    this.onChange(text);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' || event.isComposing) return;
    if (this.textChanged()) this.apply();
    else this.entryActivated.emit();
  }

  /** @internal */
  override searchText(): RowSearchText {
    return { title: this.title(), subtitle: '' };
  }

  labelId(): string | null {
    return this.title() ? this.titleId : null;
  }

  descriptionId(): string | null {
    return null;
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

/**
 * A row with a text field whose title floats above the text (CpuiEntryRow).
 * The title is the field's `<label>`; it sits in the field, large and dimmed,
 * until the field has text or focus. A click anywhere on the row focuses the
 * field. Works with Angular forms (string) or `[(text)]`; an invalid control
 * sets `aria-invalid` and turns the row red (`.error`).
 *
 * ```html
 * <cpui-boxed-list>
 *   <cpui-entry-row title="Preferred name" [formControl]="name" autocomplete="nickname" />
 *   <cpui-entry-row title="Room" showApplyButton [(text)]="room" (apply)="saveRoom()" />
 * </cpui-boxed-list>
 * ```
 */
@Component({
  selector: 'cpui-entry-row',
  exportAs: 'cpuiEntryRow',
  imports: [CpuiIcon, CpuiButton],
  template: entryRowTemplate(''),
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: CPUI_LIST_ROW, useExisting: forwardRef(() => CpuiEntryRow) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CpuiEntryRow), multi: true },
  ],
})
export class CpuiEntryRow extends CpuiEntryRowBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiListStyles, __CpuiRowsStyles);
  /** The input purpose (`type` of the text field). */
  readonly type = input<EntryRowType>('text');

  protected textType(): string {
    return this.type();
  }
}

/**
 * An entry row for passwords (CpuiPasswordEntryRow): the text is hidden, a
 * peek button shows it (an `aria-pressed` toggle), and a Caps Lock indicator
 * appears, and is announced, while typing with Caps Lock on.
 *
 * ```html
 * <cpui-password-entry-row title="Password" autocomplete="current-password" [formControl]="password" />
 * ```
 */
@Component({
  selector: 'cpui-password-entry-row',
  exportAs: 'cpuiPasswordEntryRow',
  imports: [CpuiIcon, CpuiButton],
  template: entryRowTemplate(`
    <button cpui-button flat class="cpui-entry-row-peek"
            [attr.aria-label]="showLabel" [attr.title]="showLabel"
            [attr.aria-pressed]="peeking() ? 'true' : 'false'"
            [disabled]="isDisabled()"
            (mousedown)="$event.preventDefault()" (click)="togglePeek()">
      <cpui-icon [name]="peeking() ? 'view-conceal-symbolic' : 'view-reveal-symbolic'" />
    </button>`),
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: CPUI_LIST_ROW, useExisting: forwardRef(() => CpuiPasswordEntryRow) },
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CpuiPasswordEntryRow), multi: true },
  ],
  host: {
    class: 'password',
    '(keydown)': 'updateCapsLock($event)',
    '(keyup)': 'updateCapsLock($event)',
  },
})
export class CpuiPasswordEntryRow extends CpuiEntryRowBase {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiListStyles, __CpuiRowsStyles);
  private readonly announcer = inject(LiveAnnouncer);
  protected readonly showLabel = SHOW;
  /** Whether the text is shown. */
  readonly peeking = signal(false);

  constructor() {
    super();
    // GTK hides the indicator while the text is shown.
    effect(() => {
      if (this.peeking()) this.showIndicator.set(false);
    });
  }

  protected textType(): string {
    return this.peeking() ? 'text' : 'password';
  }

  /** Shows or hides the text. */
  togglePeek(): void {
    this.peeking.update((p) => !p);
    this.focus();
  }

  protected updateCapsLock(event: KeyboardEvent): void {
    if (event.target !== this.field().nativeElement || typeof event.getModifierState !== 'function') return;
    const on = event.getModifierState('CapsLock') && !this.peeking();
    if (on && !this.showIndicator()) void this.announcer.announce(CAPS_LOCK, 'polite');
    this.showIndicator.set(on);
  }
}
