// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface OptionHarnessFilters extends BaseHarnessFilters {
  /** Matches the option's text. */
  text?: string | RegExp;
}

/** Harness for an option (`adw-option`) in an open dropdown or combo row popup. */
export class AdwOptionHarness extends ComponentHarness {
  static hostSelector = '.adw-option';

  private readonly labelEl = this.locatorFor('.label');

  static with(options: OptionHarnessFilters = {}): HarnessPredicate<AdwOptionHarness> {
    return new HarnessPredicate(AdwOptionHarness, options).addOption('text', options.text, (h, text) =>
      HarnessPredicate.stringMatches(h.getText(), text),
    );
  }

  async getText(): Promise<string> {
    return (await (await this.labelEl()).text()).trim();
  }

  async isSelected(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-selected')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-disabled')) === 'true';
  }

  /** Whether it is the active descendant (highlighted). */
  async isActive(): Promise<boolean> {
    return (await this.host()).hasClass('active');
  }

  async isHidden(): Promise<boolean> {
    return (await (await this.host()).getProperty<boolean>('hidden')) ?? false;
  }

  async getId(): Promise<string | null> {
    return (await this.host()).getAttribute('id');
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }
}
