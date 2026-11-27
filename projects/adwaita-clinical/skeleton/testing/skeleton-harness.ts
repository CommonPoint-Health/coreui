// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

/** Harness for `adw-skeleton`. */
export class AdwSkeletonHarness extends ComponentHarness {
  static hostSelector = '.adw-skeleton';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<AdwSkeletonHarness> {
    return new HarnessPredicate(AdwSkeletonHarness, options);
  }

  private readonly lineEls = this.locatorForAll('.adw-skeleton-line');

  /** The number of text lines (0 for a circle or rectangle). */
  async getLineCount(): Promise<number> {
    return (await this.lineEls()).length;
  }

  /** Whether the delay has passed and the skeleton is drawn. */
  async isShown(): Promise<boolean> {
    return !(await (await this.host()).hasClass('waiting'));
  }
}
