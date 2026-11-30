// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

export interface ColorChooserHarnessFilters extends BaseHarnessFilters {}

/** Harness for `cpui-color-chooser`. */
export class CpuiColorChooserHarness extends ComponentHarness {
  static hostSelector = '.cpui-color-chooser';

  static with(options: ColorChooserHarnessFilters = {}): HarnessPredicate<CpuiColorChooserHarness> {
    return new HarnessPredicate(CpuiColorChooserHarness, options);
  }

  /** Whether the bound form control shows as invalid (`aria-invalid` on the swatch groups). */
  async isInvalid(): Promise<boolean> {
    return (await this.locatorForOptional('[role="radiogroup"][aria-invalid="true"]')()) !== null;
  }

  /** Whether every swatch and the add button are disabled. */
  async isDisabled(): Promise<boolean> {
    const buttons = await this.locatorForAll('button.cpui-color-swatch')();
    const states = await Promise.all(buttons.map((b) => b.getProperty<boolean>('disabled')));
    return states.length > 0 && states.every(Boolean);
  }

  /** The names of the palette swatches ("Color: Blue" …). */
  async getPaletteLabels(): Promise<string[]> {
    const swatches = await this.locatorForAll('.palette > .cpui-color-swatch')();
    return Promise.all(swatches.map(async (s) => (await s.getAttribute('aria-label')) ?? ''));
  }

  /** The checked swatch's name, or null. */
  async getSelectedLabel(): Promise<string | null> {
    const s = await this.locatorForOptional('.cpui-color-swatch[aria-checked="true"]')();
    return (await s?.getAttribute('aria-label')) ?? null;
  }

  /** Clicks the swatch whose name contains `label`. */
  async selectSwatch(label: string): Promise<void> {
    for (const s of await this.locatorForAll('[role=radio].cpui-color-swatch')()) {
      if (((await s.getAttribute('aria-label')) ?? '').includes(label)) return s.click();
    }
    throw new Error(`No swatch named "${label}".`);
  }

  /** "+": adds a custom colour and opens the editor. */
  async addCustom(): Promise<void> {
    return (await this.locatorFor('.cpui-color-swatch.add')()).click();
  }

  async isEditing(): Promise<boolean> {
    return (await this.locatorForOptional('.editor')()) !== null;
  }

  /** Types a hex colour into the editor's entry and presses Enter. */
  async setHex(hex: string): Promise<void> {
    const input = await this.locatorFor('.editor-row > input')();
    await input.clear();
    await input.sendKeys(hex, TestKey.ENTER);
  }

  /** Whether the swatch whose name contains `label` is drawn over a checkerboard (not opaque). */
  async isTranslucent(label: string): Promise<boolean> {
    return (await this.swatch(label)).hasClass('translucent');
  }

  /**
   * "Customize" on the swatch whose name contains `label`: opens its context
   * menu with Shift+F10 and activates the item (the editor opens on the colour).
   */
  async customize(label: string): Promise<void> {
    const swatch = await this.swatch(label);
    await swatch.sendKeys({ shift: true }, TestKey.F10);
    const item = await this.documentRootLocatorFactory().locatorFor('.cpui-popover-menu .cpui-menu-item')();
    await item.click();
  }

  /** Presses Enter on the swatch whose name contains `label` (customizes it when selected). */
  async pressEnterOn(label: string): Promise<void> {
    return (await this.swatch(label)).sendKeys(TestKey.ENTER);
  }

  private async swatch(label: string) {
    for (const s of await this.locatorForAll('[role=radio].cpui-color-swatch')()) {
      if (((await s.getAttribute('aria-label')) ?? '').includes(label)) return s;
    }
    throw new Error(`No swatch named "${label}".`);
  }

  /** Presses a key on the editor's plane. */
  async pressPlaneKey(key: TestKey, modifiers: { shift?: boolean } = {}): Promise<void> {
    return (await this.locatorFor('.plane')()).sendKeys(modifiers, key);
  }
}
