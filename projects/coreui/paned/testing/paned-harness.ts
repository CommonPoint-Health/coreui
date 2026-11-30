// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey, type TestElement } from '@angular/cdk/testing';

/** Harness for `cpui-paned`. */
export class CpuiPanedHarness extends ComponentHarness {
  static hostSelector = '.cpui-paned';

  private readonly handle = this.locatorFor(':scope > .separator');

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiPanedHarness> {
    return new HarnessPredicate(CpuiPanedHarness, options);
  }

  async getOrientation(): Promise<'horizontal' | 'vertical'> {
    return (await (await this.host()).hasClass('vertical')) ? 'vertical' : 'horizontal';
  }

  /** The divider (role separator). */
  async getHandle(): Promise<TestElement> {
    return this.handle();
  }

  /** aria-valuenow: the start pane's share, 0–100. */
  async getValue(): Promise<number> {
    return Number(await (await this.handle()).getAttribute('aria-valuenow'));
  }

  async getHandleLabel(): Promise<string | null> {
    return (await this.handle()).getAttribute('aria-label');
  }

  async isWideHandle(): Promise<boolean> {
    return (await this.handle()).hasClass('wide');
  }

  async focusHandle(): Promise<void> {
    return (await this.handle()).focus();
  }

  /** Presses a key on the divider, e.g. TestKey.RIGHT_ARROW, with optional modifiers. */
  async pressKey(key: TestKey, modifiers: { control?: boolean; shift?: boolean } = {}): Promise<void> {
    return (await this.handle()).sendKeys(modifiers, key);
  }
}
