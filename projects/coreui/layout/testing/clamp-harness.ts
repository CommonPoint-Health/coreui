// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

/** Harness for `cpui-clamp`. */
export class CpuiClampHarness extends ComponentHarness {
  static hostSelector = '.cpui-clamp';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiClampHarness> {
    return new HarnessPredicate(CpuiClampHarness, options);
  }

  /** `horizontal` or `vertical`. */
  async getOrientation(): Promise<'horizontal' | 'vertical'> {
    return (await (await this.host()).hasClass('vertical')) ? 'vertical' : 'horizontal';
  }

  /** The maximum size as CSS (before measuring, or without layout). */
  async getMaximumSize(): Promise<string> {
    return (await this.host()).getCssValue('--cpui-clamp-maximum');
  }

  /** The children's size class: small, medium or large; null until measured. */
  async getSizeClass(): Promise<'small' | 'medium' | 'large' | null> {
    const child = await this.locatorForOptional(':scope > *')();
    if (!child) return null;
    for (const c of ['small', 'medium', 'large'] as const) {
      if (await child.hasClass(c)) return c;
    }
    return null;
  }
}
