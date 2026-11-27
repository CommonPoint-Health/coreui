// SPDX-License-Identifier: LGPL-3.0-or-later
// Not in libadwaita (decision 0061): a native fieldset styled like AdwPreferencesGroup's title.
import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, input } from '@angular/core';
import { __uniqueId as uniqueId, __loadStyles } from 'adwaita-clinical';
import { AdwIcon } from 'adwaita-clinical/icon';
import { __AdwFormFieldStyles } from './form-field-styles';

/**
 * A group of related fields with a title (AdwFieldset): a native `fieldset`
 * and `legend`, styled like a preferences group title.
 *
 * ```html
 * <fieldset adw-fieldset legend="Contact preferences" description="Choose at least one." required
 *           [error]="form.errors?.['contact'] ? 'Choose at least one way to be contacted' : null">
 *   <label><input type="checkbox" adw-check formControlName="sms" /> Text message</label>
 * </fieldset>
 * ```
 *
 * The legend names the group (native). `description` and a group-level
 * `error` are linked to the fieldset with `aria-describedby`. The native
 * `disabled` attribute disables every control inside. Works around form
 * fields, check buttons and boxed-list rows.
 */
@Component({
  selector: 'fieldset[adw-fieldset]',
  exportAs: 'adwFieldset',
  imports: [AdwIcon],
  template: `
    <legend>
      {{ legend() }}@if (required()) {<span class="required" aria-hidden="true">*</span>}
    </legend>
    @if (description()) {
      <p class="fieldset-description" [id]="descriptionId">{{ description() }}</p>
    }
    <ng-content />
    @if (error(); as message) {
      <p class="fieldset-error" [id]="errorId"><adw-icon name="dialog-error-symbolic" />{{ message }}</p>
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'adw-fieldset',
    '[attr.aria-describedby]': 'describedBy()',
  },
})
export class AdwFieldset {
  /** Shared stylesheets, added to the page once (decision 0071). */
  protected readonly __styles = __loadStyles(__AdwFormFieldStyles);
  /** The group's title. */
  readonly legend = input.required<string>();
  /** A line under the title. */
  readonly description = input('');
  /** An error for the group as a whole, shown after its fields. */
  readonly error = input<string | null>(null);
  /** Marks the group required (`*`). */
  readonly required = input(false, { transform: booleanAttribute });

  protected readonly descriptionId = uniqueId('adw-fieldset-description-');
  protected readonly errorId = uniqueId('adw-fieldset-error-');
  protected readonly describedBy = computed(
    () => [this.description() ? this.descriptionId : null, this.error() ? this.errorId : null].filter(Boolean).join(' ') || null,
  );
}
