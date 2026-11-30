// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface IconLinkHarnessFilters extends BaseHarnessFilters {
  /** Matches the visible label (without the "(opens in a new tab)" text). */
  text?: string | RegExp;
}

/** Harness for `a[cpui-icon-link]`. */
export class CpuiIconLinkHarness extends ComponentHarness {
  static hostSelector = '.cpui-icon-link';

  private readonly labelEl = this.locatorFor('.label');
  private readonly icons = this.locatorForAll('cpui-icon');

  static with(options: IconLinkHarnessFilters = {}): HarnessPredicate<CpuiIconLinkHarness> {
    return new HarnessPredicate(CpuiIconLinkHarness, options).addOption('text', options.text, (h, text) =>
      HarnessPredicate.stringMatches(h.getText(), text),
    );
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  /** The visible label. */
  async getText(): Promise<string> {
    return (await this.labelEl()).text();
  }

  async getHref(): Promise<string | null> {
    return (await this.host()).getAttribute('href');
  }

  /** The icon names in order (the label sits between them). */
  async getIconNames(): Promise<string[]> {
    const icons = await this.icons();
    return Promise.all(icons.map(async (i) => (await i.getAttribute('data-cpui-icon')) ?? ''));
  }

  async isExternal(): Promise<boolean> {
    return (await (await this.host()).getAttribute('target')) === '_blank';
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-disabled')) === 'true';
  }
}
