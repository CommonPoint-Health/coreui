// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface LinkedHarnessFilters extends BaseHarnessFilters {
  orientation?: 'horizontal' | 'vertical';
}

/** Harness for `[cpuiLinked]` groups. */
export class CpuiLinkedHarness extends ComponentHarness {
  static hostSelector = '.linked';

  static with(options: LinkedHarnessFilters = {}): HarnessPredicate<CpuiLinkedHarness> {
    return new HarnessPredicate(CpuiLinkedHarness, options).addOption(
      'orientation',
      options.orientation,
      async (harness, orientation) => (await harness.getOrientation()) === orientation,
    );
  }

  async getOrientation(): Promise<'horizontal' | 'vertical'> {
    return (await (await this.host()).hasClass('vertical')) ? 'vertical' : 'horizontal';
  }

  /** Number of direct children in the group. */
  async getChildCount(): Promise<number> {
    return (await this.locatorForAll(':scope > *')()).length;
  }
}
