// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';
import { AdwOptionHarness, OptionHarnessFilters } from './option-harness';

export interface OptionSectionHarnessFilters extends BaseHarnessFilters {
  title?: string | RegExp;
}

/** Harness for `adw-option-section` (options under a header). */
export class AdwOptionSectionHarness extends ComponentHarness {
  static hostSelector = '.adw-option-section';

  private readonly header = this.locatorForOptional('.header');

  static with(options: OptionSectionHarnessFilters = {}): HarnessPredicate<AdwOptionSectionHarness> {
    return new HarnessPredicate(AdwOptionSectionHarness, options).addOption('title', options.title, (h, title) =>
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

  async getOptions(filters: OptionHarnessFilters = {}): Promise<AdwOptionHarness[]> {
    return this.locatorForAll(AdwOptionHarness.with(filters))();
  }
}
