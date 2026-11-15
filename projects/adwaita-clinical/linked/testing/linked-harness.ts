// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface LinkedHarnessFilters extends BaseHarnessFilters {
  vertical?: boolean;
}

/** Harness for `[adwLinked]` groups. */
export class AdwLinkedHarness extends ComponentHarness {
  static hostSelector = '.linked';

  static with(options: LinkedHarnessFilters = {}): HarnessPredicate<AdwLinkedHarness> {
    return new HarnessPredicate(AdwLinkedHarness, options).addOption(
      'vertical',
      options.vertical,
      async (harness, vertical) => (await harness.isVertical()) === vertical,
    );
  }

  async isVertical(): Promise<boolean> {
    return (await this.host()).hasClass('vertical');
  }

  /** Number of direct children in the group. */
  async getChildCount(): Promise<number> {
    return (await this.locatorForAll(':scope > *')()).length;
  }
}
