// SPDX-License-Identifier: LGPL-3.0-or-later
import { STATUS_VARIANTS, type StatusVariant } from 'commonpoint-health-coreui';
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface ProgressBarHarnessFilters extends BaseHarnessFilters {
  label?: string | RegExp;
}

/** Harness for `cpui-progress-bar`. */
export class CpuiProgressBarHarness extends ComponentHarness {
  static hostSelector = '.cpui-progress-bar';

  private readonly textEl = this.locatorForOptional('.cpui-progress-bar-text');

  static with(options: ProgressBarHarnessFilters = {}): HarnessPredicate<CpuiProgressBarHarness> {
    return new HarnessPredicate(CpuiProgressBarHarness, options).addOption('label', options.label, async (h, label) =>
      HarnessPredicate.stringMatches((await h.host()).getAttribute('aria-label'), label),
    );
  }

  /** Percent done (`aria-valuenow`), or null when indeterminate. */
  async getValue(): Promise<number | null> {
    const now = await (await this.host()).getAttribute('aria-valuenow');
    return now === null ? null : Number(now);
  }

  async isIndeterminate(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-busy')) === 'true';
  }

  /** The shown text, or null when `showText` is off. */
  async getText(): Promise<string | null> {
    return (await this.textEl())?.text() ?? null;
  }

  /** The status colour of the fill (decision 0068), or null. */
  async getVariant(): Promise<StatusVariant | null> {
    const v = await (await this.host()).getAttribute('data-cpui-variant');
    return STATUS_VARIANTS.includes(v as StatusVariant) ? (v as StatusVariant) : null;
  }
}
