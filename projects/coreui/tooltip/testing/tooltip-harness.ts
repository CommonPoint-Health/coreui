// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

export interface TooltipHarnessFilters extends BaseHarnessFilters {}

/**
 * Harness for an element with `cpuiTooltip`. The tooltip box lives in the CDK
 * overlay container, so it is looked up from the document root.
 */
export class CpuiTooltipHarness extends ComponentHarness {
  static hostSelector = '.cpui-tooltip-trigger';

  private readonly panel = this.documentRootLocatorFactory().locatorForOptional('.cpui-tooltip');

  static with(options: TooltipHarnessFilters = {}): HarnessPredicate<CpuiTooltipHarness> {
    return new HarnessPredicate(CpuiTooltipHarness, options);
  }

  /** Hovers the element and waits for the tooltip (up to `timeout` ms). */
  async show(timeout = 1500): Promise<void> {
    await (await this.host()).hover();
    await this.waitFor(true, timeout);
  }

  /** Moves the pointer away and waits for the tooltip to close. */
  async hide(timeout = 1500): Promise<void> {
    await (await this.host()).mouseAway();
    await this.waitFor(false, timeout);
  }

  /** Focuses the element (keyboard focus shows the tooltip at once). */
  async focus(): Promise<void> {
    return (await this.host()).focus();
  }

  /** Presses Escape on the element. */
  async pressEscape(): Promise<void> {
    return (await this.host()).sendKeys(TestKey.ESCAPE);
  }

  async isOpen(): Promise<boolean> {
    return (await this.panel()) !== null;
  }

  /** The tooltip text, or null when closed. */
  async getText(): Promise<string | null> {
    return (await this.panel())?.text() ?? null;
  }

  /** The description screen readers get (`aria-describedby` text). */
  async getDescription(): Promise<string> {
    const ids = ((await (await this.host()).getAttribute('aria-describedby')) ?? '').split(/\s+/).filter(Boolean);
    const texts: string[] = [];
    for (const id of ids) {
      const el = await this.documentRootLocatorFactory().locatorForOptional(`#${id}`)();
      if (el) texts.push(await el.text());
    }
    return texts.join(' ');
  }

  private async waitFor(open: boolean, timeout: number): Promise<void> {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      await this.forceStabilize();
      if ((await this.isOpen()) === open) return;
      await new Promise((r) => setTimeout(r, 20));
    }
    throw new Error(`Tooltip did not ${open ? 'open' : 'close'} within ${timeout}ms.`);
  }
}
