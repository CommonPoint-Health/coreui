// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

/** Harness for `adw-clamp`. */
export class AdwClampHarness extends ComponentHarness {
  static hostSelector = '.adw-clamp';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<AdwClampHarness> {
    return new HarnessPredicate(AdwClampHarness, options);
  }

  /** `horizontal` or `vertical`. */
  async getOrientation(): Promise<'horizontal' | 'vertical'> {
    return (await (await this.host()).hasClass('vertical')) ? 'vertical' : 'horizontal';
  }

  /** The maximum size as CSS (before measuring, or without layout). */
  async getMaximumSize(): Promise<string> {
    return (await this.host()).getCssValue('--ac-clamp-maximum');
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
