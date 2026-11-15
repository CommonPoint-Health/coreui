// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';
import { AdwPopoverMenuHarness } from './popover-menu-harness';

export interface MenuButtonHarnessFilters extends BaseHarnessFilters {
  /** Matches the button's text. */
  text?: string | RegExp;
}

/** Harness for a menu button (`button[adw-menu-button]`). */
export class AdwMenuButtonHarness extends ComponentHarness {
  static hostSelector = '.adw-menu-button';

  static with(options: MenuButtonHarnessFilters = {}): HarnessPredicate<AdwMenuButtonHarness> {
    return new HarnessPredicate(AdwMenuButtonHarness, options).addOption('text', options.text, async (h, text) =>
      HarnessPredicate.stringMatches((await h.host()).text(), text),
    );
  }

  async isOpen(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-expanded')) === 'true';
  }

  /** Opens the menu with a click (does nothing if open). */
  async open(): Promise<void> {
    if (!(await this.isOpen())) await (await this.host()).click();
  }

  /** Closes the menu with a click (does nothing if closed). */
  async close(): Promise<void> {
    if (await this.isOpen()) await (await this.host()).click();
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getProperty<boolean>('disabled')) ?? false;
  }

  async pressKey(key: TestKey | string): Promise<void> {
    return (await this.host()).sendKeys(key);
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }

  /**
   * The menu pane shown in the open popover (the submenu, once one slid in),
   * or null when closed. It lives in the CDK overlay container.
   */
  async getMenu(): Promise<AdwPopoverMenuHarness | null> {
    if (!(await this.isOpen())) return null;
    return this.documentRootLocatorFactory().locatorForOptional(
      AdwPopoverMenuHarness.with({ selector: '.adw-popover > .contents > .adw-popover-menu' }),
    )();
  }
}
