// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface FormFieldHarnessFilters extends BaseHarnessFilters {
  /** The label text (without the required mark). */
  label?: string | RegExp;
}

/** Harness for `cpui-form-field`. */
export class CpuiFormFieldHarness extends ComponentHarness {
  static hostSelector = '.cpui-form-field';

  private readonly labelEl = this.locatorFor('.label');
  private readonly requiredMark = this.locatorForOptional('.label > .required');
  private readonly optionalMark = this.locatorForOptional('.label > .optional');
  private readonly descriptionEl = this.locatorForOptional('.message.description');
  private readonly counterEl = this.locatorForOptional('.counter');

  static with(options: FormFieldHarnessFilters = {}): HarnessPredicate<CpuiFormFieldHarness> {
    return new HarnessPredicate(CpuiFormFieldHarness, options).addOption('label', options.label, (h, label) =>
      HarnessPredicate.stringMatches(h.getLabel(), label),
    );
  }

  /** The label text, without "*" or "(optional)". */
  async getLabel(): Promise<string> {
    return (await (await this.labelEl()).text({ exclude: '.required, .optional' })).trim();
  }

  async isRequired(): Promise<boolean> {
    return (await this.requiredMark()) !== null;
  }

  async isOptional(): Promise<boolean> {
    return (await this.optionalMark()) !== null;
  }

  async getDescription(): Promise<string | null> {
    const description = await this.descriptionEl();
    return description ? (await description.text()).trim() : null;
  }

  /** The error message (without the override sentence and link). */
  async getError(): Promise<string | null> {
    const text = await this.locatorForOptional('.message.error > span > span')();
    return text ? (await text.text()).trim() : null;
  }

  /** Whether the error offers an "Override" link (decision 0070). */
  async canOverride(): Promise<boolean> {
    return (await this.locatorForOptional('.message.error .override-link')()) !== null;
  }

  /** Clicks the error's "Override" link. */
  async override(): Promise<void> {
    await (await this.locatorFor('.message.error .override-link')()).click();
  }

  /** The confirmed override's message ("Overriding: …"), or null. */
  async getOverrideWarning(): Promise<string | null> {
    const text = await this.locatorForOptional('.message.warning > span > span')();
    return text ? (await text.text()).trim() : null;
  }

  /** Clicks the override's "Undo" link. */
  async undoOverride(): Promise<void> {
    await (await this.locatorFor('.message.warning .override-link')()).click();
  }

  async getCounter(): Promise<string | null> {
    const counter = await this.counterEl();
    return counter ? (await counter.text()).trim() : null;
  }

  /** The id of the element the label points at (`for`), or null. */
  async getLabelFor(): Promise<string | null> {
    return (await this.labelEl()).getAttribute('for');
  }

  async isInline(): Promise<boolean> {
    return (await this.host()).hasClass('inline');
  }

  async isDisabled(): Promise<boolean> {
    return (await this.host()).hasClass('disabled');
  }

  async isReadonly(): Promise<boolean> {
    return (await this.host()).hasClass('readonly');
  }
}

/** Harness for `fieldset[cpui-fieldset]`. */
export class CpuiFieldsetHarness extends ComponentHarness {
  static hostSelector = '.cpui-fieldset';

  async getLegend(): Promise<string> {
    return (await (await this.locatorFor('legend')()).text({ exclude: '.required' })).trim();
  }

  async getDescription(): Promise<string | null> {
    const el = await this.locatorForOptional('.fieldset-description')();
    return el ? (await el.text()).trim() : null;
  }

  async getError(): Promise<string | null> {
    const el = await this.locatorForOptional('.fieldset-error')();
    return el ? (await el.text({ exclude: 'cpui-icon' })).trim() : null;
  }

  async getDescribedBy(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-describedby');
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getProperty<boolean>('disabled')) === true;
  }
}

/** Harness for `cpui-validation-summary`. */
export class CpuiValidationSummaryHarness extends ComponentHarness {
  static hostSelector = '.cpui-validation-summary';

  async isShown(): Promise<boolean> {
    return !(await (await this.host()).getProperty<boolean>('hidden'));
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }

  async getHeading(): Promise<string> {
    return (await (await this.locatorFor('.heading')()).text({ exclude: 'cpui-icon' })).trim();
  }

  async getItems(): Promise<string[]> {
    const links = await this.locatorForAll('li > a')();
    return Promise.all(links.map(async (a) => (await a.text()).trim()));
  }

  /** Follows the item at `index` (moves focus to its field). */
  async followItem(index: number): Promise<void> {
    const links = await this.locatorForAll('li > a')();
    return links[index].click();
  }
}
