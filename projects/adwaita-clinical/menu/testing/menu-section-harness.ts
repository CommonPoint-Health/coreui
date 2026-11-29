// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';
import { AdwMenuItemHarness, MenuItemHarnessFilters } from './menu-item-harness';

export interface MenuSectionHarnessFilters extends BaseHarnessFilters {
  label?: string | RegExp;
}

/** Harness for `adw-menu-section` (a group of menu items with an optional title). */
export class AdwMenuSectionHarness extends ComponentHarness {
  static hostSelector = '.adw-menu-section';

  private readonly title = this.locatorForOptional('.title');

  static with(options: MenuSectionHarnessFilters = {}): HarnessPredicate<AdwMenuSectionHarness> {
    return new HarnessPredicate(AdwMenuSectionHarness, options).addOption('label', options.label, (h, label) =>
      HarnessPredicate.stringMatches(h.getLabel(), label),
    );
  }

  /** The section title, or '' without one. */
  async getLabel(): Promise<string> {
    const title = await this.title();
    return title ? (await title.text()).trim() : '';
  }

  /** Whether the title names the group for assistive technology. */
  async isLabelled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-labelledby')) !== null;
  }

  async getItems(filters: MenuItemHarnessFilters = {}): Promise<AdwMenuItemHarness[]> {
    return this.locatorForAll(AdwMenuItemHarness.with(filters))();
  }
}
