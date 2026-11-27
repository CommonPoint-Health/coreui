// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';
import { AdwComboRowHarness, AdwSwitchRowHarness } from 'adwaita-clinical/list/testing';
import { AdwPreferencesGroupHarness } from 'adwaita-clinical/preferences/testing';
import { AdwScaleHarness } from 'adwaita-clinical/scale/testing';
import { AdwToggleGroupHarness } from 'adwaita-clinical/toggle-group/testing';

export interface AppearanceSettingsHarnessFilters extends BaseHarnessFilters {
  title?: string | RegExp;
}

const ROW_CLASSES = {
  'color-scheme': 'adw-appearance-color-scheme',
  contrast: 'adw-appearance-contrast',
  accent: 'adw-appearance-accent',
  density: 'adw-appearance-density',
  font: 'adw-appearance-font',
} as const;

/** Harness for `adw-appearance-settings`. */
export class AdwAppearanceSettingsHarness extends ComponentHarness {
  static hostSelector = '.adw-appearance-settings';

  private readonly group = this.locatorFor(AdwPreferencesGroupHarness);
  private readonly schemeGroup = this.locatorForOptional(
    AdwToggleGroupHarness.with({ ancestor: '.adw-appearance-color-scheme' }),
  );
  private readonly contrastRow = this.locatorForOptional(
    AdwSwitchRowHarness.with({ selector: '.adw-appearance-contrast' }),
  );
  private readonly densityScale = this.locatorForOptional(AdwScaleHarness.with({ ancestor: '.adw-appearance-density' }));
  private readonly densityValueText = this.locatorForOptional('.adw-appearance-density input[type=range]');
  private readonly fontRow = this.locatorForOptional(AdwComboRowHarness.with({ selector: '.adw-appearance-font' }));
  private readonly swatches = this.locatorForAll('.adw-accent-swatch');
  private readonly checkedSwatch = this.locatorForOptional('.adw-accent-swatch[aria-checked="true"]');

  static with(options: AppearanceSettingsHarnessFilters = {}): HarnessPredicate<AdwAppearanceSettingsHarness> {
    return new HarnessPredicate(AdwAppearanceSettingsHarness, options).addOption('title', options.title, (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  async getTitle(): Promise<string> {
    return (await this.group()).getTitle();
  }

  /** The rows shown, in order. */
  async getRows(): Promise<(keyof typeof ROW_CLASSES)[]> {
    const rows = await this.locatorForAll('.adw-preferences-group > .adw-list > *')();
    const out: (keyof typeof ROW_CLASSES)[] = [];
    for (const row of rows) {
      for (const [name, cls] of Object.entries(ROW_CLASSES) as [keyof typeof ROW_CLASSES, string][]) {
        if (await row.hasClass(cls)) out.push(name);
      }
    }
    return out;
  }

  /** The colour scheme toggle group (System / Light / Dark), if shown. */
  async getColorSchemeToggles(): Promise<AdwToggleGroupHarness | null> {
    return this.schemeGroup();
  }

  /** The label of the active colour scheme toggle. */
  async getColorScheme(): Promise<string | null> {
    return (await this.required(this.schemeGroup(), 'color-scheme')).getActiveLabel();
  }

  /** Clicks the colour scheme toggle with this label. */
  async selectColorScheme(label: string | RegExp): Promise<void> {
    await (await this.required(this.schemeGroup(), 'color-scheme')).select(label);
  }

  /** The high contrast switch row, if shown. */
  async getContrastRow(): Promise<AdwSwitchRowHarness | null> {
    return this.contrastRow();
  }

  async isHighContrast(): Promise<boolean> {
    return (await this.required(this.contrastRow(), 'contrast')).isActive();
  }

  async toggleHighContrast(): Promise<void> {
    await (await this.required(this.contrastRow(), 'contrast')).toggle();
  }

  /** The density scale (0 regular – 50 compact – 100 dense), if shown. */
  async getDensityScale(): Promise<AdwScaleHarness | null> {
    return this.densityScale();
  }

  /** The density level, 0–100. */
  async getDensity(): Promise<number> {
    return (await this.required(this.densityScale(), 'density')).getValue();
  }

  /** What assistive technology reads for the density, e.g. "Compact, 50". */
  async getDensityText(): Promise<string | null> {
    return (await this.required(this.densityValueText(), 'density')).getAttribute('aria-valuetext');
  }

  /** Sets the density level as a drag and release would. */
  async setDensity(level: number): Promise<void> {
    await (await this.required(this.densityScale(), 'density')).setValue(level);
  }

  /** The font combo row, if shown. */
  async getFontRow(): Promise<AdwComboRowHarness | null> {
    return this.fontRow();
  }

  async getFont(): Promise<string> {
    return (await this.required(this.fontRow(), 'font')).getValueText();
  }

  async selectFont(label: string | RegExp): Promise<void> {
    await (await this.required(this.fontRow(), 'font')).selectOption({ text: label });
  }

  /** Accessible names of the accent swatches, in order. */
  async getAccentLabels(): Promise<string[]> {
    return Promise.all((await this.swatches()).map(async (s) => (await s.getAttribute('aria-label')) ?? ''));
  }

  /** The name of the checked accent swatch, or null. */
  async getAccent(): Promise<string | null> {
    return (await (await this.checkedSwatch())?.getAttribute('aria-label')) ?? null;
  }

  /** Clicks the accent swatch with this accessible name. */
  async selectAccent(label: string | RegExp): Promise<void> {
    await (await this.swatch(label)).click();
  }

  /** Focuses the accent swatch with this accessible name. */
  async focusAccent(label: string | RegExp): Promise<void> {
    await (await this.swatch(label)).focus();
  }

  /** Presses a key on the focused accent swatch (or the tab stop). */
  async pressAccentKey(key: TestKey): Promise<void> {
    const swatches = await this.swatches();
    for (const s of swatches) {
      if (await s.isFocused()) return s.sendKeys(key);
    }
    for (const s of swatches) {
      if ((await s.getAttribute('tabindex')) === '0') return s.sendKeys(key);
    }
  }

  /** The accessible name of the accent swatch in the tab order. */
  async getAccentTabStop(): Promise<string | null> {
    for (const s of await this.swatches()) {
      if ((await s.getAttribute('tabindex')) === '0') return s.getAttribute('aria-label');
    }
    return null;
  }

  private async swatch(label: string | RegExp) {
    for (const s of await this.swatches()) {
      const name = (await s.getAttribute('aria-label')) ?? '';
      if (typeof label === 'string' ? name === label : label.test(name)) return s;
    }
    throw new Error(`No accent swatch named ${String(label)}.`);
  }

  private async required<T>(harness: Promise<T | null>, row: string): Promise<T> {
    const h = await harness;
    if (!h) throw new Error(`The ${row} row is not shown.`);
    return h;
  }
}
