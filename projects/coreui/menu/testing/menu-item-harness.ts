// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface MenuItemHarnessFilters extends BaseHarnessFilters {
  /** Matches the item's label. */
  text?: string | RegExp;
}

/** Harness for a popover menu item (`cpui-menu-item`, `-check`, `-radio`, and a submenu's back item). */
export class CpuiMenuItemHarness extends ComponentHarness {
  static hostSelector = '.cpui-menu-item';

  private readonly labelEl = this.locatorFor('.label');
  private readonly accelEl = this.locatorForOptional('.accelerator');

  static with(options: MenuItemHarnessFilters = {}): HarnessPredicate<CpuiMenuItemHarness> {
    return new HarnessPredicate(CpuiMenuItemHarness, options).addOption('text', options.text, (h, text) =>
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

  /** `inline-buttons` or `circular-buttons` when the item is a button in a section's row, else null. */
  async getDisplayHint(): Promise<'inline-buttons' | 'circular-buttons' | null> {
    const host = await this.host();
    if (!(await host.hasClass('model'))) return null;
    return (await host.hasClass('circular')) ? 'circular-buttons' : 'inline-buttons';
  }

  /** Whether the item shows only its icon (the label is its accessible name and tooltip). */
  async isIconOnly(): Promise<boolean> {
    return (await this.host()).hasClass('image-button');
  }

  /** The icon's name, for an icon-only item. */
  async getIconName(): Promise<string | null> {
    if (!(await this.isIconOnly())) return null;
    return (await (await this.locatorForOptional('cpui-icon')())?.getAttribute('data-cpui-icon')) ?? null;
  }

  /** The tooltip (`title`), set on icon-only items. */
  async getTooltip(): Promise<string | null> {
    return (await this.host()).getAttribute('title');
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
