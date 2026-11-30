// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';
import { CpuiMenuButtonHarness } from './menu-button-harness';

export interface SplitButtonHarnessFilters extends BaseHarnessFilters {
  /** Matches the main button's label. */
  label?: string | RegExp;
}

/** Harness for a split button (`cpui-split-button`). */
export class CpuiSplitButtonHarness extends ComponentHarness {
  static hostSelector = '.cpui-split-button';

  private readonly main = this.locatorFor('.main');

  static with(options: SplitButtonHarnessFilters = {}): HarnessPredicate<CpuiSplitButtonHarness> {
    return new HarnessPredicate(CpuiSplitButtonHarness, options).addOption('label', options.label, (h, label) =>
      HarnessPredicate.stringMatches(h.getLabel(), label),
    );
  }

  async getLabel(): Promise<string> {
    return (await (await this.main()).text()).trim();
  }

  /** Clicks the main button. */
  async click(): Promise<void> {
    return (await this.main()).click();
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.main()).getProperty<boolean>('disabled')) ?? false;
  }

  /** The dropdown (a menu button). */
  async getDropdown(): Promise<CpuiMenuButtonHarness> {
    return this.locatorFor(CpuiMenuButtonHarness)();
  }
}
