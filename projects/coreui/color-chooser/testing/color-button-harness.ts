// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

/** Harness for `button[cpui-color-button]`. Its dialog is an overlay: load it with `documentRootLoader`. */
export class CpuiColorButtonHarness extends ComponentHarness {
  static hostSelector = '.cpui-color-button';

  private readonly swatch = this.locatorFor('.cpui-color-swatch');

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiColorButtonHarness> {
    return new HarnessPredicate(CpuiColorButtonHarness, options);
  }

  /** The swatch's name for the colour ("Red 20 %, …"), or null without a value. */
  async getColorDescription(): Promise<string | null> {
    return (await (await this.swatch()).getAttribute('aria-label')) || null;
  }

  async isInvalid(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-invalid')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await this.host()).getProperty<boolean>('disabled');
  }

  /** Opens the colour dialog. */
  async click(): Promise<void> {
    return (await this.host()).click();
  }
}
