// SPDX-License-Identifier: LGPL-3.0-or-later
// Not in libadwaita (decision 0061): libadwaita rows carry their own titles; web forms need a
// label, description and error around any control.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injectable,
  ViewEncapsulation,
  afterEveryRender,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { ControlContainer, FormGroupDirective, NgControl, NgForm, Validators, type ValidationErrors } from '@angular/forms';
import { CPUI_OVERRIDABLE, __CPUI_OVERRIDE_PRESENTER, __overrideDescription, __uniqueId as uniqueId, __loadStyles } from 'commonpoint-health-coreui';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { __CpuiFormFieldStyles } from './form-field-styles';

/** A message for a validation error: text, or a function of the error's value. */
export type FormFieldMessage = string | ((error: unknown) => string);

/** Where the label goes: above the control, or beside it (stacking when narrow). */
export type FormFieldLayout = 'stacked' | 'inline';

/** Default messages for Angular's built-in validators and the dropdown's `cpuiUnmatched`; else the error's own `message`. */
function defaultMessage(key: string, error: unknown, label: string): string {
  const e = error as Record<string, number> | null;
  switch (key) {
    case 'required':
      return $localize`:@@cpui.form-field.required:${label}:LABEL: is required`;
    case 'email':
      return $localize`:@@cpui.form-field.email:Enter an email address`;
    case 'minlength':
      return $localize`:@@cpui.form-field.minlength:Enter at least ${e?.['requiredLength']}:COUNT: characters`;
    case 'maxlength':
      return $localize`:@@cpui.form-field.maxlength:Enter no more than ${e?.['requiredLength']}:COUNT: characters`;
    case 'min':
      return $localize`:@@cpui.form-field.min:Enter ${e?.['min']}:MIN: or more`;
    case 'max':
      return $localize`:@@cpui.form-field.max:Enter ${e?.['max']}:MAX: or less`;
    case 'cpuiUnmatched':
      return $localize`:@@cpui.form-field.unmatched:Pick an option from the list`;
    default: {
      // Library validators (dates, times) give their own message with the error.
      const own = (error as { message?: unknown } | null)?.message;
      return typeof own === 'string' ? own : $localize`:@@cpui.form-field.invalid:Check this value`;
    }
  }
}

/** @internal The form fields on the page, for validation summaries. */
@Injectable({ providedIn: 'root' })
export class __CpuiFormFieldRegistry {
  readonly fields = signal<readonly CpuiFormField[]>([]);

  add(field: CpuiFormField): void {
    this.fields.update((list) => [...list, field]);
  }

  remove(field: CpuiFormField): void {
    this.fields.update((list) => list.filter((f) => f !== field));
  }
}

/**
 * A label, description and error message around a form control (CpuiFormField).
 *
 * ```html
 * <cpui-form-field label="Phone number" description="Mobile preferred, for appointment texts"
 *                 [messages]="{ minlength: 'Enter all 10 digits' }">
 *   <input cpui-entry inputmode="tel" formControlName="phone" />
 * </cpui-form-field>
 * ```
 *
 * Wraps any control (entry, text area, dropdown, multi combo, tag entry …)
 * that has an Angular form control. It links the label to the control (`for`,
 * or `aria-labelledby` for a control that is no labelable element), sets
 * `aria-describedby` to the description or the error, `aria-required` when the
 * control has `Validators.required` (or `required` is set), and
 * `aria-invalid` while an error shows. A required field shows `*`; with
 * `optional`, "(optional)" instead.
 *
 * The error replaces the description after the control is left (touched) or its form
 * is submitted, and goes as soon as the value is valid. Messages come from
 * `messages` (per error key), else defaults for the built-in validators;
 * `error` sets one directly. `counter` shows "n / max" for a control with a
 * `maxlength`. `layout="inline"` puts the label beside the control, stacking
 * below 30rem of available width.
 *
 * Around a control with `allowOverride` (a date or time entry, decision 0070)
 * an unavailable value's error says it needs an override and ends with an
 * "Override" link (in the warning colour), shown as soon as the value is
 * changed. The link confirms the override: the error goes, the control turns
 * yellow, and the message becomes "Overriding: …" with an "Undo" link. Focus
 * returns to the control.
 */
@Component({
  selector: 'cpui-form-field',
  exportAs: 'cpuiFormField',
  imports: [CpuiIcon],
  template: `
    <div class="field">
      <div class="top">
        <label class="label" [id]="labelId" [attr.for]="labelFor()"
          >{{ label() }}@if (isRequired()) {<span class="required" aria-hidden="true">*</span>} @else if (optional()) {<span
              class="optional"
              >{{ optionalText }}</span
            >}</label
        >
        @if (counterText(); as count) {
          <span class="counter" aria-hidden="true">{{ count }}</span>
        }
      </div>
      <div class="control"><ng-content /></div>
      @if (shownError(); as message) {
        <div class="message error" [id]="errorId">
          <cpui-icon name="dialog-error-symbolic" />
          <span
            ><span [id]="errorTextId">{{ message }}</span
            >@if (canOverride()) {{{ overrideNeededText }}
              <button type="button" class="override-link" [attr.aria-describedby]="errorTextId" (click)="confirmOverride()">
                {{ overrideLabel }}
              </button>
            }
          </span>
        </div>
      } @else if (overrideMessage(); as message) {
        <div class="message warning" [id]="warningId">
          <cpui-icon name="dialog-warning-symbolic" />
          <span
            ><span [id]="warningTextId">{{ overridingText(message) }}</span>&ngsp;<button type="button" class="override-link" [attr.aria-describedby]="warningTextId" (click)="cancelOverride()">
              {{ undoLabel }}
            </button>
          </span>
        </div>
      } @else if (description()) {
        <div class="message description" [id]="descriptionId">{{ description() }}</div>
      }
    </div>
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The field shows the override, so the control adds no description of its own.
  providers: [{ provide: __CPUI_OVERRIDE_PRESENTER, useValue: true }],
  host: {
    class: 'cpui-form-field',
    '[class.inline]': 'layout() === "inline"',
    '[class.disabled]': 'controlDisabled()',
    '[class.readonly]': 'readonly()',
    '[class.has-error]': '!!shownError()',
    '[class.has-warning]': '!shownError() && !!overrideMessage()',
  },
})
export class CpuiFormField {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiFormFieldStyles);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly destroyRef = inject(DestroyRef);
  private readonly container = inject(ControlContainer, { optional: true });
  private readonly registry = inject(__CpuiFormFieldRegistry);

  /** The label text. */
  readonly label = input.required<string>();
  /** Help text below the control, replaced by the error while one shows. */
  readonly description = input('');
  /** Marks the field required (also detected from `Validators.required`). */
  readonly required = input(false, { transform: booleanAttribute });
  /** Shows "(optional)" after the label. */
  readonly optional = input(false, { transform: booleanAttribute });
  /** Messages per error key, for the control's validators. */
  readonly messages = input<Partial<Record<string, FormFieldMessage>>>({});
  /** An error to show now, whatever the control's state (e.g. from a server). */
  readonly error = input<string | null>(null);
  /** Shows "n / max" for a control with a `maxlength`. */
  readonly counter = input(false, { transform: booleanAttribute });
  /** Label above (default) or beside the control. */
  readonly layout = input<FormFieldLayout>('stacked');
  /** Shows the read-only look (also detected from a read-only `input` / `textarea`). */
  readonly readonlyInput = input(false, { alias: 'readonly', transform: booleanAttribute });
  /** Overrides the label width in the inline layout (default 10rem). */
  readonly labelWidth = input<number | null, unknown>(null, { transform: (v: unknown) => (v == null ? null : numberAttribute(v)) });

  protected readonly labelId = uniqueId('cpui-form-field-label');
  protected readonly descriptionId = uniqueId('cpui-form-field-description');
  protected readonly errorId = uniqueId('cpui-form-field-error');
  protected readonly errorTextId = uniqueId('cpui-form-field-error-text');
  protected readonly warningId = uniqueId('cpui-form-field-warning');
  protected readonly warningTextId = uniqueId('cpui-form-field-warning-text');
  protected readonly overrideLabel = $localize`:@@cpui.form-field.override:Override`;
  protected readonly undoLabel = $localize`:@@cpui.form-field.undo-override:Undo`;
  protected readonly overrideNeededText = $localize`:@@cpui.form-field.override-needed:. Using it needs an override.`;
  protected overridingText(message: string): string {
    return __overrideDescription(message);
  }
  /** Given to a control that has no id. */
  private readonly controlId = uniqueId('cpui-form-field-control');
  protected readonly optionalText = $localize`:@@cpui.form-field.optional:(optional)`;

  private readonly ngControl = contentChild(NgControl, { descendants: true });
  /** A control whose unavailable values can be overridden (decision 0070). */
  private readonly overridable = contentChild(CPUI_OVERRIDABLE, { descendants: true });
  /** Bumped on every control event (value, status, touched, submit). */
  private readonly tick = signal(0);
  private readonly submitted = signal(false);
  private readonly controlElement = signal<HTMLElement | null>(null);

  protected readonly controlDisabled = computed(() => {
    this.tick();
    return this.ngControl()?.control?.disabled ?? false;
  });
  protected readonly isRequired = computed(() => {
    this.tick();
    const control = this.ngControl()?.control;
    return this.required() || (!!control && control.hasValidator(Validators.required));
  });
  protected readonly readonly = computed(() => {
    this.tick();
    const el = this.controlElement();
    return this.readonlyInput() || (!!el && 'readOnly' in el && (el as HTMLInputElement).readOnly);
  });

  /** The control's errors, once they should show (after blur or submit). */
  private readonly visibleErrors = computed<ValidationErrors | null>(() => {
    this.tick();
    const control = this.ngControl()?.control;
    if (!control || control.disabled || !control.invalid) return null;
    // An error that can be overridden shows as soon as the value changes, so its link is there.
    const overridable = control.dirty && !!this.overridable()?.overrideNeeded();
    return control.touched || this.submitted() || overridable ? control.errors : null;
  });

  /** Whether the shown error can be overridden (its link shows). */
  protected readonly canOverride = computed(() => {
    this.tick();
    return !this.error() && !!this.overridable()?.overrideNeeded();
  });
  /** The confirmed override's reason, or null. */
  readonly overrideMessage = computed(() => this.overridable()?.overrideMessage() ?? null);

  /** Confirms the control's override and returns focus to it. */
  protected confirmOverride(): void {
    this.overridable()?.confirmOverride();
    this.focus();
  }

  /** Takes the override back and returns focus to the control. */
  protected cancelOverride(): void {
    this.overridable()?.cancelOverride();
    this.focus();
  }

  /** The message shown under the control, or null. */
  readonly shownError = computed<string | null>(() => {
    const direct = this.error();
    if (direct) return direct;
    // A control bound without Angular forms ([(value)]) still needs its override offered.
    if (!this.ngControl()?.control) return this.overridable()?.overrideNeeded() ?? null;
    const errors = this.visibleErrors();
    if (!errors) return null;
    const [key, value] = Object.entries(errors)[0];
    const message = this.messages()[key];
    if (typeof message === 'function') return message(value);
    return message ?? defaultMessage(key, value, this.label());
  });

  /** The error as a validation summary item: with the label unless the message names it. */
  readonly summaryText = computed(() => {
    const message = this.shownError() ?? this.pendingError();
    if (!message) return null;
    return message.includes(this.label()) ? message : $localize`:@@cpui.form-field.summary-item:${this.label()}:LABEL:: ${message}:MESSAGE:`;
  });

  /** The error the field would show if revealed (for a summary right after submit). */
  private readonly pendingError = computed<string | null>(() => {
    this.tick();
    const control = this.ngControl()?.control;
    if (!control || control.disabled || !control.invalid || !control.errors) return null;
    const [key, value] = Object.entries(control.errors)[0];
    const message = this.messages()[key];
    if (typeof message === 'function') return message(value);
    return message ?? defaultMessage(key, value, this.label());
  });

  protected readonly counterText = computed(() => {
    this.tick();
    const el = this.controlElement() as HTMLInputElement | null;
    const max = el?.maxLength ?? -1;
    if (!this.counter() || !el || max < 0) return null;
    const value = this.ngControl()?.control?.value;
    return `${typeof value === 'string' ? value.length : (el.value?.length ?? 0)} / ${max}`;
  });

  protected readonly labelFor = computed(() => {
    const el = this.controlElement();
    return el && /^(input|textarea|select|button)$/.test(el.localName) ? el.id : null;
  });

  constructor() {
    this.registry.add(this);
    this.destroyRef.onDestroy(() => this.registry.remove(this));

    // Re-read the control's state on its events, and the form's submissions.
    effect((onCleanup) => {
      const control = this.ngControl()?.control;
      if (!control) return;
      const sub = control.events.subscribe(() => this.tick.update((n) => n + 1));
      onCleanup(() => sub.unsubscribe());
    });
    const form = this.container?.formDirective as FormGroupDirective | NgForm | null | undefined;
    if (form) {
      const sub = form.ngSubmit.subscribe(() => {
        // Touched, so the control's own error look shows with the message.
        this.ngControl()?.control?.markAsTouched();
        this.submitted.set(true);
        this.tick.update((n) => n + 1);
      });
      this.destroyRef.onDestroy(() => sub.unsubscribe());
      // The form's group is bound after construction.
      afterNextRender(() => {
        const reset = form.form.events.subscribe(() => {
          if (!form.submitted && this.submitted()) this.submitted.set(false);
        });
        this.destroyRef.onDestroy(() => reset.unsubscribe());
      });
    }

    // The control's own bindings may rewrite these attributes, so they are checked after every render.
    afterEveryRender({ write: () => this.wire() });
  }

  /** The element that takes focus for this field (the control's input or combobox). */
  focusTarget(): HTMLElement | null {
    return this.controlElement();
  }

  /** Moves focus to the control (a group's first focusable part, e.g. a time entry's hours). */
  focus(): void {
    const el = this.controlElement();
    if (el?.hasAttribute('data-cpui-field-target')) {
      el.querySelector<HTMLElement>('input:not([type="hidden"]), [tabindex="0"], button:enabled')?.focus();
    } else {
      el?.focus();
    }
  }

  /** @internal The field's host, for summaries ordering fields. */
  element(): HTMLElement {
    return this.host;
  }

  private wire(): void {
    const slot = this.host.querySelector(':scope > .field > .control');
    // Tried in order, not as one selector list: a selector list returns the first match in document
    // order, which for a tag entry or multi combo holding chips is a chip's Remove button.
    let el: HTMLElement | null = null;
    for (const selector of FIELD_TARGETS) {
      el = slot?.querySelector<HTMLElement>(selector) ?? null;
      if (el) break;
    }
    if (el !== this.controlElement()) this.controlElement.set(el);
    if (!el) return;
    if (!el.id) el.id = this.controlId;
    if (!this.labelFor()) addToken(el, 'aria-labelledby', this.labelId, true);
    const describedBy = this.shownError()
      ? this.errorId
      : this.overrideMessage()
        ? this.warningTextId
        : this.description()
          ? this.descriptionId
          : null;
    for (const id of [this.errorId, this.warningTextId, this.descriptionId]) addToken(el, 'aria-describedby', id, id === describedBy);
    setAttr(el, 'aria-required', this.isRequired() ? 'true' : null);
    if (this.shownError()) setAttr(el, 'aria-invalid', 'true');
  }
}

/** Where a field finds its control, most specific first. */
const FIELD_TARGETS = [
  '[data-cpui-field-target]',
  '[role="combobox"]:not([hidden] *)',
  'input:not([type="hidden"]), textarea, select',
  'button',
] as const;

function addToken(el: HTMLElement, attr: string, token: string, present: boolean): void {
  const tokens = (el.getAttribute(attr) ?? '').split(/\s+/).filter(Boolean);
  const has = tokens.includes(token);
  if (present === has) return;
  const next = present ? [...tokens, token] : tokens.filter((t) => t !== token);
  if (next.length) el.setAttribute(attr, next.join(' '));
  else el.removeAttribute(attr);
}

function setAttr(el: HTMLElement, attr: string, value: string | null): void {
  if (el.getAttribute(attr) === value) return;
  if (value === null) el.removeAttribute(attr);
  else el.setAttribute(attr, value);
}
