// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface ExpanderHarnessFilters extends BaseHarnessFilters {
  label?: string | RegExp;
  expanded?: boolean;
}

/** Harness for `cpui-expander`. */
export class CpuiExpanderHarness extends ComponentHarness {
  static hostSelector = '.cpui-expander';

  private readonly button = this.locatorFor('.title');
  private readonly labelEl = this.locatorFor('.title > .label');
  private readonly child = this.locatorFor('.child');

  static with(options: ExpanderHarnessFilters = {}): HarnessPredicate<CpuiExpanderHarness> {
    return new HarnessPredicate(CpuiExpanderHarness, options)
      .addOption('label', options.label, (h, label) => HarnessPredicate.stringMatches(h.getLabel(), label))
      .addOption('expanded', options.expanded, async (h, expanded) => (await h.isExpanded()) === expanded);
  }

  async getLabel(): Promise<string> {
    return (await this.labelEl()).text();
  }

  async isExpanded(): Promise<boolean> {
    return (await (await this.button()).getAttribute('aria-expanded')) === 'true';
  }

  async isDisabled(): Promise<boolean> {
    return (await (await this.button()).getProperty<boolean>('disabled')) === true;
  }

  /** Expands or collapses with a click on the title. */
  async toggle(): Promise<void> {
    return (await this.button()).click();
  }

  /** Text of the content (empty while collapsed). */
  async getContentText(): Promise<string> {
    const child = await this.child();
    return (await child.getProperty<boolean>('hidden')) ? '' : child.text();
  }

  async focus(): Promise<void> {
    return (await this.button()).focus();
  }
}
