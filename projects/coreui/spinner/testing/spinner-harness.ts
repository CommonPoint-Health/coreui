// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

/** Harness for `cpui-spinner`. */
export class CpuiSpinnerHarness extends ComponentHarness {
  static hostSelector = '.cpui-spinner';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiSpinnerHarness> {
    return new HarnessPredicate(CpuiSpinnerHarness, options);
  }

  /** The accessible name, or null when decorative. */
  async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  async isDecorative(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-hidden')) === 'true';
  }

  /** The rendered size in px. */
  async getSize(): Promise<number> {
    return (await (await this.host()).getDimensions()).width;
  }
}
