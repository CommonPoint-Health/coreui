// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface LinkHarnessFilters extends BaseHarnessFilters {
  text?: string | RegExp;
  disabled?: boolean;
}

/** Harness for `a[adw-link]` and `button[adw-link]`. */
export class AdwLinkHarness extends ComponentHarness {
  static hostSelector = '.adw-link';

  static with(options: LinkHarnessFilters = {}): HarnessPredicate<AdwLinkHarness> {
    return new HarnessPredicate(AdwLinkHarness, options)
      .addOption('text', options.text, (h, text) => HarnessPredicate.stringMatches(h.getText(), text))
      .addOption('disabled', options.disabled, async (h, disabled) => (await h.isDisabled()) === disabled);
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  async getText(): Promise<string> {
    return (await this.host()).text();
  }

  /** The `href`, or null for a `button[adw-link]`. */
  async getHref(): Promise<string | null> {
    return (await this.host()).getAttribute('href');
  }

  async isDisabled(): Promise<boolean> {
    const host = await this.host();
    const [native, aria] = await Promise.all([host.getProperty<boolean>('disabled'), host.getAttribute('aria-disabled')]);
    return native === true || aria === 'true';
  }

  async isStandalone(): Promise<boolean> {
    return (await this.host()).hasClass('standalone');
  }

  async isVisited(): Promise<boolean> {
    return (await this.host()).hasClass('visited');
  }
}
