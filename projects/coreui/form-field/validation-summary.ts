// SPDX-License-Identifier: LGPL-3.0-or-later
// Not in libadwaita (decision 0061): a list of a form's errors after a failed submit, linking to the fields.
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  LOCALE_ID,
  ViewEncapsulation,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ControlContainer, FormGroupDirective, NgForm } from '@angular/forms';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { CpuiFormField, __CpuiFormFieldRegistry } from './form-field';
import { __CpuiFormFieldStyles } from './form-field-styles';
import { __loadStyles } from 'commonpoint-health-coreui';

/**
 * The errors of a form, listed after a submit that fails
 * (CpuiValidationSummary). Put it at the top of the `<form>`.
 *
 * ```html
 * <form [formGroup]="form" (ngSubmit)="save()">
 *   <cpui-validation-summary />
 *   <cpui-form-field label="Phone number">…</cpui-form-field>
 * </form>
 * ```
 *
 * It collects the errors of the form's `cpui-form-field`s, in page order. On a
 * submit while the form is invalid it appears and takes focus
 * (`tabindex="-1"`, `role="alert"`); each item links to its field and moves
 * focus there. Items go as fields are fixed; with none left it says "All
 * fields are complete". It hides again when the form is reset.
 */
@Component({
  selector: 'cpui-validation-summary',
  exportAs: 'cpuiValidationSummary',
  imports: [CpuiIcon],
  template: `
    @if (shown()) {
      <p class="heading">
        <cpui-icon [name]="items().length ? 'dialog-error-symbolic' : 'circle-check-symbolic'" />{{ heading() }}
      </p>
      @if (items().length) {
        <ul>
          @for (item of items(); track item.field) {
            <li><a [href]="'#' + item.id" (click)="go($event, item.field)">{{ item.text }}</a></li>
          }
        </ul>
      }
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-validation-summary',
    role: 'alert',
    tabindex: '-1',
    '[hidden]': '!shown()',
    '[class.complete]': 'shown() && items().length === 0',
  },
})
export class CpuiValidationSummary {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiFormFieldStyles);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly registry = inject(__CpuiFormFieldRegistry);
  private readonly plural = new Intl.PluralRules(inject(LOCALE_ID));

  /** Whether the summary shows (after a failed submit, until a reset). */
  readonly shown = signal(false);

  /** The fields with errors, in page order. */
  protected readonly items = computed(() => {
    const form = this.host.closest('form') ?? this.host.parentElement;
    return this.registry
      .fields()
      .filter((field) => form?.contains(field.element()))
      .sort((a, b) => (a.element().compareDocumentPosition(b.element()) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      .map((field) => ({ field, text: field.summaryText(), id: field.focusTarget()?.id ?? '' }))
      .filter((item): item is { field: CpuiFormField; text: string; id: string } => !!item.text);
  });

  protected readonly heading = computed(() => {
    const n = this.items().length;
    if (n === 0) return $localize`:@@cpui.validation-summary.complete:All fields are complete`;
    return this.plural.select(n) === 'one'
      ? $localize`:@@cpui.validation-summary.one:${n}:COUNT: field needs attention`
      : $localize`:@@cpui.validation-summary.other:${n}:COUNT: fields need attention`;
  });

  constructor() {
    const form = inject(ControlContainer, { optional: true })?.formDirective as FormGroupDirective | NgForm | null | undefined;
    if (!form) return;
    const submit = form.ngSubmit.subscribe(() => {
      if (!form.form.invalid) {
        this.shown.set(false);
        return;
      }
      this.shown.set(true);
      afterNextRender(() => this.host.focus(), { injector: this.injector });
    });
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => submit.unsubscribe());
    // The form's group is bound after construction.
    afterNextRender(() => {
      const reset = form.form.events.subscribe(() => {
        if (!form.submitted && this.shown()) this.shown.set(false);
      });
      destroyRef.onDestroy(() => reset.unsubscribe());
    });
  }

  /** Shows the summary now and moves focus to it (for forms submitted without `ngSubmit`). */
  show(): void {
    this.shown.set(true);
    afterNextRender(() => this.host.focus(), { injector: this.injector });
  }

  protected go(event: Event, field: CpuiFormField): void {
    event.preventDefault();
    field.focus();
  }
}
