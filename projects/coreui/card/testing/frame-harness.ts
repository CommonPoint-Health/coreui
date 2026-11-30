// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface FrameHarnessFilters extends BaseHarnessFilters {
  label?: string | RegExp;
}

/** Harness for `cpui-frame`. */
export class CpuiFrameHarness extends ComponentHarness {
  static hostSelector = '.cpui-frame';

  private readonly labelEl = this.locatorForOptional('.cpui-frame-label');

  static with(options: FrameHarnessFilters = {}): HarnessPredicate<CpuiFrameHarness> {
    return new HarnessPredicate(CpuiFrameHarness, options).addOption('label', options.label, (h, label) =>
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
