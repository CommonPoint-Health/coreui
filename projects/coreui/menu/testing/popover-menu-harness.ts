// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';
import { CpuiMenuItemHarness, MenuItemHarnessFilters } from './menu-item-harness';

export interface PopoverMenuHarnessFilters extends BaseHarnessFilters {}

/** Harness for a popover menu pane (`cpui-popover-menu`) while it is shown. */
export class CpuiPopoverMenuHarness extends ComponentHarness {
  static hostSelector = '.cpui-popover-menu';

  static with(options: PopoverMenuHarnessFilters = {}): HarnessPredicate<CpuiPopoverMenuHarness> {
    return new HarnessPredicate(CpuiPopoverMenuHarness, options);
  }

  async getItems(filters: MenuItemHarnessFilters = {}): Promise<CpuiMenuItemHarness[]> {
    return this.locatorForAll(CpuiMenuItemHarness.with(filters))();
  }

  /** The accessible name (`aria-label`). */
  async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  async getSectionTitles(): Promise<string[]> {
    // Inline-button sections show their label inside the row.
    const titles = await this.locatorForAll('.cpui-menu-section > .title, .cpui-menu-section > .items > .title')();
    return Promise.all(titles.map((t) => t.text()));
  }

  /** The item that has focus, if any. */
  async getFocusedItem(): Promise<CpuiMenuItemHarness | null> {
    for (const item of await this.getItems()) if (await item.isFocused()) return item;
    return null;
  }

  /** Whether this pane is a slid-in submenu (it has a back item). */
  async isSubmenu(): Promise<boolean> {
    return (await this.locatorForOptional('.cpui-menu-item.title')()) !== null;
  }

  /** Sends keys to the focused element in the menu (or the menu itself). */
  async pressKey(key: TestKey | string): Promise<void> {
    const focused = await this.getFocusedItem();
    if (focused) return (await focused.host()).sendKeys(key);
    return (await this.host()).sendKeys(key);
  }
}
