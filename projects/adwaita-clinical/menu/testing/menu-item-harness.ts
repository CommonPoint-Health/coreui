// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface MenuItemHarnessFilters extends BaseHarnessFilters {
  /** Matches the item's label. */
  text?: string | RegExp;
}

/** Harness for a popover menu item (`adw-menu-item`, `-check`, `-radio`, and a submenu's back item). */
export class AdwMenuItemHarness extends ComponentHarness {
  static hostSelector = '.adw-menu-item';

  private readonly labelEl = this.locatorFor('.label');
  private readonly accelEl = this.locatorForOptional('.accelerator');

  static with(options: MenuItemHarnessFilters = {}): HarnessPredicate<AdwMenuItemHarness> {
    return new HarnessPredicate(AdwMenuItemHarness, options).addOption('text', options.text, (h, text) =>
      HarnessPredicate.stringMatches(h.getText(), text),
    );
  }

  async getText(): Promise<string> {
    return (await this.labelEl()).text();
  }

  /** `menuitem`, `menuitemcheckbox` or `menuitemradio`. */
  async getRole(): Promise<string | null> {
    return (await this.host()).getAttribute('role');
  }

  async isChecked(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-checked')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-disabled')) === 'true';
  }

  async hasSubmenu(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-haspopup')) === 'menu';
  }

  /** Whether this is a submenu's back item. */
  async isBackItem(): Promise<boolean> {
    return (await this.host()).hasClass('title');
  }

  async getAccel(): Promise<string | null> {
    return (await (await this.accelEl())?.text()) ?? null;
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  async isFocused(): Promise<boolean> {
    return (await this.host()).isFocused();
  }
}
