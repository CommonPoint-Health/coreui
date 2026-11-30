// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

/** Harness for `cpui-carousel`. */
export class CpuiCarouselHarness extends ComponentHarness {
  static hostSelector = '.cpui-carousel';

  static with(options: BaseHarnessFilters & { label?: string | RegExp } = {}): HarnessPredicate<CpuiCarouselHarness> {
    return new HarnessPredicate(CpuiCarouselHarness, options).addOption('label', options.label, (h, label) =>
      HarnessPredicate.stringMatches(h.getLabel(), label),
    );
  }

  private readonly viewport = this.locatorFor('.viewport');

  /** The accessible name. */
  async getLabel(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  /** `horizontal` or `vertical`. */
  async getOrientation(): Promise<'horizontal' | 'vertical'> {
    return (await (await this.host()).hasClass('vertical')) ? 'vertical' : 'horizontal';
  }

  /** Whether the user can navigate it. */
  async isInteractive(): Promise<boolean> {
    return (await this.host()).hasClass('interactive');
  }

  /** The number of pages. */
  async getPageCount(): Promise<number> {
    return (await this.locatorForAll('.viewport > *')()).length;
  }

  /** Each page's accessible name ("1 of 3" unless the app named it). */
  async getPageLabels(): Promise<(string | null)[]> {
    const pages = await this.locatorForAll('.viewport > *')();
    return Promise.all(pages.map((p) => p.getAttribute('aria-label')));
  }

  /** Focus the carousel and press a key (arrows, Page Up / Down, Home / End). */
  async pressKey(key: TestKey): Promise<void> {
    const viewport = await this.viewport();
    await viewport.focus();
    await viewport.sendKeys(key);
  }
}
