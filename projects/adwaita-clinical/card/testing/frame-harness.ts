// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface FrameHarnessFilters extends BaseHarnessFilters {
  label?: string | RegExp;
}

/** Harness for `adw-frame`. */
export class AdwFrameHarness extends ComponentHarness {
  static hostSelector = '.adw-frame';

  private readonly labelEl = this.locatorForOptional('.adw-frame-label');

  static with(options: FrameHarnessFilters = {}): HarnessPredicate<AdwFrameHarness> {
    return new HarnessPredicate(AdwFrameHarness, options).addOption('label', options.label, (h, label) =>
      HarnessPredicate.stringMatches(h.getLabel(), label),
    );
  }

  /** The label text, or null without a label. */
  async getLabel(): Promise<string | null> {
    return (await this.labelEl())?.text() ?? null;
  }

  async getRole(): Promise<string | null> {
    return (await this.host()).getAttribute('role');
  }
}
