// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';
import { CpuiOptionHarness, OptionHarnessFilters } from './option-harness';

export interface OptionSectionHarnessFilters extends BaseHarnessFilters {
  title?: string | RegExp;
}

/** Harness for `cpui-option-section` (options under a header). */
export class CpuiOptionSectionHarness extends ComponentHarness {
  static hostSelector = '.cpui-option-section';

  private readonly header = this.locatorForOptional('.header');

  static with(options: OptionSectionHarnessFilters = {}): HarnessPredicate<CpuiOptionSectionHarness> {
    return new HarnessPredicate(CpuiOptionSectionHarness, options).addOption('title', options.title, (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  /** The header text, or '' without one. */
  async getTitle(): Promise<string> {
    const header = await this.header();
    return header ? (await header.text()).trim() : '';
  }

  /** Whether the section is hidden because a search hides all its options. */
  async isHidden(): Promise<boolean> {
    return (await this.host()).getProperty<boolean>('hidden');
  }

  async getOptions(filters: OptionHarnessFilters = {}): Promise<CpuiOptionHarness[]> {
    return this.locatorForAll(CpuiOptionHarness.with(filters))();
  }
}
