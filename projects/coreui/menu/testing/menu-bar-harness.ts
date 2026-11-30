// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

export interface MenuBarItemHarnessFilters extends BaseHarnessFilters {
  text?: string | RegExp;
}

const KEYS = { left: TestKey.LEFT_ARROW, right: TestKey.RIGHT_ARROW, down: TestKey.DOWN_ARROW, home: TestKey.HOME, end: TestKey.END };

/** Harness for `button[cpui-menu-bar-item]`. Its menu is an overlay: load it with `documentRootLoader`. */
export class CpuiMenuBarItemHarness extends ComponentHarness {
  static hostSelector = '.cpui-menu-bar-item';

  static with(options: MenuBarItemHarnessFilters = {}): HarnessPredicate<CpuiMenuBarItemHarness> {
    return new HarnessPredicate(CpuiMenuBarItemHarness, options).addOption('text', options.text, (h, text) =>
      HarnessPredicate.stringMatches(h.getText(), text),
    );
  }

  async getText(): Promise<string> {
    return (await (await this.host()).text()).trim();
  }

  /** Whether its menu is open (aria-expanded). */
  async isOpen(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-expanded')) === 'true';
  }

  /** Whether it holds the bar's single tab stop. */
  async isTabStop(): Promise<boolean> {
    return (await (await this.host()).getAttribute('tabindex')) === '0';
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }

  async press(key: keyof typeof KEYS): Promise<void> {
    return (await this.host()).sendKeys(KEYS[key]);
  }
}

/** Harness for `cpui-menu-bar`. */
export class CpuiMenuBarHarness extends ComponentHarness {
  static hostSelector = '.cpui-menu-bar';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiMenuBarHarness> {
    return new HarnessPredicate(CpuiMenuBarHarness, options);
  }

  async getItems(filters: MenuBarItemHarnessFilters = {}): Promise<CpuiMenuBarItemHarness[]> {
    return this.locatorForAll(CpuiMenuBarItemHarness.with(filters))();
  }
}
