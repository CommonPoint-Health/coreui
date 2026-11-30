// SPDX-License-Identifier: LGPL-3.0-or-later
// Not in libadwaita (decision 0061): a native fieldset styled like CpuiPreferencesGroup's title.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, input } from '@angular/core';
import { __uniqueId as uniqueId, __loadStyles } from 'commonpoint-health-coreui';
import { CpuiIcon } from 'commonpoint-health-coreui/icon';
import { __CpuiFormFieldStyles } from './form-field-styles';

/**
 * A group of related fields with a title (CpuiFieldset): a native `fieldset`
 * and `legend`, styled like a preferences group title.
 *
 * ```html
 * <fieldset cpui-fieldset legend="Contact preferences" description="Choose at least one." required
 *           [error]="form.errors?.['contact'] ? 'Choose at least one way to be contacted' : null">
 *   <label><input type="checkbox" cpui-check formControlName="sms" /> Text message</label>
 * </fieldset>
 * ```
 *
 * The legend names the group (native). `description` and a group-level
 * `error` are linked to the fieldset with `aria-describedby`. The native
 * `disabled` attribute disables every control inside. Works around form
 * fields, check buttons and boxed-list rows.
 */
@Component({
  selector: 'fieldset[cpui-fieldset]',
  exportAs: 'cpuiFieldset',
  imports: [CpuiIcon],
  template: `
    <legend>
      {{ legend() }}@if (required()) {<span class="required" aria-hidden="true">*</span>}
    </legend>
    @if (description()) {
      <p class="fieldset-description" [id]="descriptionId">{{ description() }}</p>
    }
    <ng-content />
    @if (error(); as message) {
      <p class="fieldset-error" [id]="errorId"><cpui-icon name="dialog-error-symbolic" />{{ message }}</p>
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'cpui-fieldset',
    '[attr.aria-describedby]': 'describedBy()',
  },
})
export class CpuiFieldset {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__CpuiFormFieldStyles);
  /** The group's title. */
  readonly legend = input.required<string>();
  /** A line under the title. */
  readonly description = input('');
  /** An error for the group as a whole, shown after its fields. */
  readonly error = input<string | null>(null);
  /** Marks the group required (`*`). */
  readonly required = input(false, { transform: booleanAttribute });

  protected readonly descriptionId = uniqueId('cpui-fieldset-description');
  protected readonly errorId = uniqueId('cpui-fieldset-error');
  protected readonly describedBy = computed(
    () => [this.description() ? this.descriptionId : null, this.error() ? this.errorId : null].filter(Boolean).join(' ') || null,
  );
}
