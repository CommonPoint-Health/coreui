// SPDX-License-Identifier: LGPL-3.0-or-later
import { STATUS_VARIANTS, type StatusVariant } from 'commonpoint-health-coreui';
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface LevelBarHarnessFilters extends BaseHarnessFilters {
  label?: string | RegExp;
}

/** Harness for `cpui-level-bar`. */
export class CpuiLevelBarHarness extends ComponentHarness {
  static hostSelector = '.cpui-level-bar';

  private readonly filledBlocks = this.locatorForAll('.cpui-level-bar-block.filled');
  private readonly allBlocks = this.locatorForAll('.cpui-level-bar-block');

  static with(options: LevelBarHarnessFilters = {}): HarnessPredicate<CpuiLevelBarHarness> {
    return new HarnessPredicate(CpuiLevelBarHarness, options).addOption('label', options.label, async (h, label) =>
      HarnessPredicate.stringMatches((await h.host()).getAttribute('aria-label'), label),
    );
  }

  /** `aria-valuenow`: the value clamped to the range. */
  async getValue(): Promise<number> {
    return Number(await (await this.host()).getAttribute('aria-valuenow'));
  }

  /** Offset name of the filled part (`low`, `high`, `full` …), or null when empty. */
  async getLevel(): Promise<string | null> {
    const [block] = await this.filledBlocks();
    if (!block) return null;
    const classes = ((await block.getAttribute('class')) ?? '').split(/\s+/);
    return classes.find((c) => c && !['cpui-level-bar-block', 'filled', 'empty'].includes(c) && !STATUS_VARIANTS.includes(c as StatusVariant)) ?? null;
  }

  /** Number of filled blocks (discrete mode) or 1 / 0 (continuous). */
  async getFilledBlockCount(): Promise<number> {
    return (await this.filledBlocks()).length;
  }

  /** Number of blocks (discrete mode). */
  async getBlockCount(): Promise<number> {
    return (await this.allBlocks()).length;
  }

  /** The status colour of the fill (decision 0068), or null. */
  async getVariant(): Promise<StatusVariant | null> {
    const v = await (await this.host()).getAttribute('data-cpui-variant');
    return STATUS_VARIANTS.includes(v as StatusVariant) ? (v as StatusVariant) : null;
  }
}
