// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface IconHarnessFilters extends BaseHarnessFilters {
  name?: string | RegExp;
  label?: string | RegExp;
}

/** Harness for `<adw-icon>`. */
export class AdwIconHarness extends ComponentHarness {
  static hostSelector = '.adw-icon';

  static with(options: IconHarnessFilters = {}): HarnessPredicate<AdwIconHarness> {
    return new HarnessPredicate(AdwIconHarness, options)
      .addOption('name', options.name, (h, name) => HarnessPredicate.stringMatches(h.getName(), name))
      .addOption('label', options.label, (h, label) => HarnessPredicate.stringMatches(h.getLabel(), label));
  }

  /** The icon name. */
  async getName(): Promise<string | null> {
    return (await this.host()).getAttribute('data-ac-icon');
  }

  /** The accessible name, or null for a decorative icon. */
  async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  /** Whether the icon is hidden from assistive technology. */
  async isDecorative(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-hidden')) === 'true';
  }

  /** The colour parts of the glyph layers shown in the given direction. */
  async getParts(dir: 'ltr' | 'rtl' = 'ltr'): Promise<string[]> {
    const layers = await this.locatorForAll('.adw-icon-layer')();
    const out: string[] = [];
    for (const layer of layers) {
      const layerDir = await layer.getAttribute('data-ac-dir');
      if (layerDir === null || layerDir === dir) out.push((await layer.getAttribute('data-ac-part')) ?? '');
    }
    return out;
  }
}
