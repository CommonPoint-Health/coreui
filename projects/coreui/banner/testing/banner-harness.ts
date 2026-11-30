// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface BannerHarnessFilters extends BaseHarnessFilters {
  title?: string | RegExp;
  revealed?: boolean;
}

/** Harness for `cpui-banner`. */
export class CpuiBannerHarness extends ComponentHarness {
  static hostSelector = '.cpui-banner';

  private readonly titleEl = this.locatorFor('.title');
  private readonly button = this.locatorForOptional('.content > button');
  private readonly revealer = this.locatorFor('.revealer');

  static with(options: BannerHarnessFilters = {}): HarnessPredicate<CpuiBannerHarness> {
    return new HarnessPredicate(CpuiBannerHarness, options)
      .addOption('title', options.title, (h, title) => HarnessPredicate.stringMatches(h.getTitle(), title))
      .addOption('revealed', options.revealed, async (h, revealed) => (await h.isRevealed()) === revealed);
  }

  async getTitle(): Promise<string> {
    return (await this.titleEl()).text();
  }

  async isRevealed(): Promise<boolean> {
    return (await this.revealer()).hasClass('revealed');
  }

  /** The button's label, or null without a button. */
  async getButtonLabel(): Promise<string | null> {
    return (await (await this.button())?.text()) ?? null;
  }

  async clickButton(): Promise<void> {
    const button = await this.button();
    if (!button) throw Error('The banner has no button.');
    return button.click();
  }
}
