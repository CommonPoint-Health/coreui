// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface CardHarnessFilters extends BaseHarnessFilters {
  /** Text content of the card. */
  text?: string | RegExp;
  disabled?: boolean;
}

/** Harness for `button[cpui-card]` and `a[cpui-card]`. */
export class CpuiCardHarness extends ComponentHarness {
  static hostSelector = '.cpui-card';

  static with(options: CardHarnessFilters = {}): HarnessPredicate<CpuiCardHarness> {
    return new HarnessPredicate(CpuiCardHarness, options)
      .addOption('text', options.text, (h, text) => HarnessPredicate.stringMatches(h.getText(), text))
      .addOption('disabled', options.disabled, async (h, disabled) => (await h.isDisabled()) === disabled);
  }

  async getText(): Promise<string> {
    return (await this.host()).text();
  }

  /** Disabled natively (`<button>`) or with `aria-disabled` (`<a>`). */
  async isDisabled(): Promise<boolean> {
    const host = await this.host();
    return (await host.getProperty<boolean>('disabled')) === true || (await host.getAttribute('aria-disabled')) === 'true';
  }

  /** Toggle card: pressed (`aria-pressed="true"`). */
  async isActive(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-pressed')) === 'true';
  }

  /** Whether the card is a toggle card (has `aria-pressed`). */
  async isToggle(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-pressed')) !== null;
  }

  async isOsd(): Promise<boolean> {
    return (await this.host()).hasClass('osd');
  }

  async click(): Promise<void> {
    return (await this.host()).click();
  }

  async focus(): Promise<void> {
    return (await this.host()).focus();
  }
}
