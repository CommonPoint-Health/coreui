// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface ToastHarnessFilters extends BaseHarnessFilters {
  title?: string | RegExp;
}

/**
 * Harness for a toast on screen (shown, or still hiding). The page-wide
 * overlay is outside the fixture: load it with `documentRootLoader`.
 */
export class CpuiToastHarness extends ComponentHarness {
  static hostSelector = '.cpui-toast';

  private readonly titleEl = this.locatorFor('.title');
  private readonly buttons = this.locatorForAll('button');

  static with(options: ToastHarnessFilters = {}): HarnessPredicate<CpuiToastHarness> {
    return new HarnessPredicate(CpuiToastHarness, options).addOption('title', options.title, (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  /** The title's text, or a custom title's text content. */
  async getTitle(): Promise<string> {
    return (await (await this.titleEl()).text()).trim();
  }

  /** Whether a custom title template is shown instead of the title (CpuiToast:custom-title). */
  async hasCustomTitle(): Promise<boolean> {
    return (await this.titleEl()).hasClass('custom');
  }

  /** The action button's label, or null. */
  async getButtonLabel(): Promise<string | null> {
    const buttons = await this.buttons();
    return buttons.length > 1 ? (await buttons[0]!.text()).trim() : null;
  }

  async clickButton(): Promise<void> {
    const buttons = await this.buttons();
    if (buttons.length < 2) throw new Error('The toast has no button.');
    await buttons[0]!.click();
  }

  /** Clicks the close button. */
  async dismiss(): Promise<void> {
    const buttons = await this.buttons();
    await buttons.at(-1)!.click();
  }

  /** Whether it is on its way out. */
  async isHiding(): Promise<boolean> {
    return (await this.host()).hasClass('hiding');
  }
}
