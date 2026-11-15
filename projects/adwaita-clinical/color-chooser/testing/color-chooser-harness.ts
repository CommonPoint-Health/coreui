// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

export interface ColorChooserHarnessFilters extends BaseHarnessFilters {}

/** Harness for `adw-color-chooser`. */
export class AdwColorChooserHarness extends ComponentHarness {
  static hostSelector = '.adw-color-chooser';

  static with(options: ColorChooserHarnessFilters = {}): HarnessPredicate<AdwColorChooserHarness> {
    return new HarnessPredicate(AdwColorChooserHarness, options);
  }

  /** The names of the palette swatches ("Color: Blue" …). */
  async getPaletteLabels(): Promise<string[]> {
    const swatches = await this.locatorForAll('.palette > .adw-color-swatch')();
    return Promise.all(swatches.map(async (s) => (await s.getAttribute('aria-label')) ?? ''));
  }

  /** The checked swatch's name, or null. */
  async getSelectedLabel(): Promise<string | null> {
    const s = await this.locatorForOptional('.adw-color-swatch[aria-checked="true"]')();
    return (await s?.getAttribute('aria-label')) ?? null;
  }

  /** Clicks the swatch whose name contains `label`. */
  async selectSwatch(label: string): Promise<void> {
    for (const s of await this.locatorForAll('[role=radio].adw-color-swatch')()) {
      if (((await s.getAttribute('aria-label')) ?? '').includes(label)) return s.click();
    }
    throw new Error(`No swatch named "${label}".`);
  }

  /** "+": adds a custom colour and opens the editor. */
  async addCustom(): Promise<void> {
    return (await this.locatorFor('.adw-color-swatch.add')()).click();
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

  /** Presses a key on the editor's plane. */
  async pressPlaneKey(key: TestKey, modifiers: { shift?: boolean } = {}): Promise<void> {
    return (await this.locatorFor('.plane')()).sendKeys(modifiers, key);
  }
}
