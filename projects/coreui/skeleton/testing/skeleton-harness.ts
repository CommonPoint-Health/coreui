// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

/** Harness for `cpui-skeleton`. */
export class CpuiSkeletonHarness extends ComponentHarness {
  static hostSelector = '.cpui-skeleton';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiSkeletonHarness> {
    return new HarnessPredicate(CpuiSkeletonHarness, options);
  }

  private readonly lineEls = this.locatorForAll('.cpui-skeleton-line');

  /** The number of text lines (0 for a circle or rectangle). */
  async getLineCount(): Promise<number> {
    return (await this.lineEls()).length;
  }

  /** Whether the delay has passed and the skeleton is drawn. */
  async isShown(): Promise<boolean> {
    return !(await (await this.host()).hasClass('waiting'));
  }
}
