// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';
import { CpuiMenuItemHarness, MenuItemHarnessFilters } from './menu-item-harness';

export interface MenuSectionHarnessFilters extends BaseHarnessFilters {
  label?: string | RegExp;
}

/** Harness for `cpui-menu-section` (a group of menu items with an optional title). */
export class CpuiMenuSectionHarness extends ComponentHarness {
  static hostSelector = '.cpui-menu-section';

  private readonly title = this.locatorForOptional('.title');

  static with(options: MenuSectionHarnessFilters = {}): HarnessPredicate<CpuiMenuSectionHarness> {
    return new HarnessPredicate(CpuiMenuSectionHarness, options).addOption('label', options.label, (h, label) =>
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

  async getItems(filters: MenuItemHarnessFilters = {}): Promise<CpuiMenuItemHarness[]> {
    return this.locatorForAll(CpuiMenuItemHarness.with(filters))();
  }
}
