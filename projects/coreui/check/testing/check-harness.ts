// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface CheckHarnessFilters extends BaseHarnessFilters {
  type?: 'checkbox' | 'radio';
  /** The `value` attribute. */
  value?: string;
  /** The `name` attribute. */
  name?: string;
  checked?: boolean;
}

/** Harness for `input[cpui-check]` check boxes and radio buttons. */
export class CpuiCheckHarness extends ComponentHarness {
  static hostSelector = '.cpui-check';

  static with(options: CheckHarnessFilters = {}): HarnessPredicate<CpuiCheckHarness> {
    return new HarnessPredicate(CpuiCheckHarness, options)
      .addOption('type', options.type, async (h, type) => (await h.getType()) === type)
      .addOption('value', options.value, async (h, value) => (await h.getValue()) === value)
      .addOption('name', options.name, async (h, name) => (await h.getName()) === name)
      .addOption('checked', options.checked, async (h, checked) => (await h.isChecked()) === checked);
  }

  async getType(): Promise<'checkbox' | 'radio'> {
    return (await (await this.host()).getAttribute('type')) as 'checkbox' | 'radio';
  }

  async getValue(): Promise<string | null> {
    return (await this.host()).getProperty<string>('value');
  }

  async getName(): Promise<string | null> {
    return (await this.host()).getAttribute('name');
  }

  async isChecked(): Promise<boolean> {
    return (await this.host()).getProperty<boolean>('checked');
  }

  async isIndeterminate(): Promise<boolean> {
    return (await this.host()).getProperty<boolean>('indeterminate');
  }

  async isDisabled(): Promise<boolean> {
    return (await this.host()).getProperty<boolean>('disabled');
  }

  /** Whether `aria-invalid="true"` is set. */
  async isInvalid(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-invalid')) === 'true';
  }

  async isSelectionMode(): Promise<boolean> {
    return (await this.host()).hasClass('selection-mode');
  }

  /** Clicks the input, as a user would (toggles a check box, selects a radio). */
  async click(): Promise<void> {
    return (await this.host()).click();
  }

  /** Checks a check box (or selects a radio) if it isn't already. */
  async check(): Promise<void> {
    if (!(await this.isChecked())) await this.click();
  }

  /** Unchecks a check box if it is checked. */
  async uncheck(): Promise<void> {
    if ((await this.getType()) === 'checkbox' && (await this.isChecked())) await this.click();
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  async blur(): Promise<void> {
    return (await this.host()).blur();
  }
}
