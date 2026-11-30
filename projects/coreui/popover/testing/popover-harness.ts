// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey, TestElement } from '@angular/cdk/testing';

export interface PopoverHarnessFilters extends BaseHarnessFilters {}

/**
 * Harness for a popover, hosted on its trigger (`[cpuiPopoverTrigger]`). The
 * popover box lives in the CDK overlay container; it is found through the
 * trigger's `aria-controls`.
 */
export class CpuiPopoverHarness extends ComponentHarness {
  static hostSelector = '.cpui-popover-trigger';

  static with(options: PopoverHarnessFilters = {}): HarnessPredicate<CpuiPopoverHarness> {
    return new HarnessPredicate(CpuiPopoverHarness, options);
  }

  /** Opens the popover by clicking its trigger (does nothing if open). */
  async open(): Promise<void> {
    if (!(await this.isOpen())) await (await this.host()).click();
  }

  /** Closes the popover by clicking its trigger (does nothing if closed). */
  async close(): Promise<void> {
    if (await this.isOpen()) await (await this.host()).click();
  }

  async isOpen(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-expanded')) === 'true';
  }

  /** Presses Escape inside the open popover. */
  async pressEscape(): Promise<void> {
    const box = await this.box();
    if (!box) throw new Error('The popover is not open.');
    await box.sendKeys(TestKey.ESCAPE);
  }

  /** The side of the trigger the popover is on, or null when closed. */
  async getSide(): Promise<string | null> {
    return (await (await this.box())?.getAttribute('data-cpui-side')) ?? null;
  }

  /** The popover's text, or null when closed. */
  async getText(): Promise<string | null> {
    return (await (await this.box())?.text()) ?? null;
  }

  async getRole(): Promise<string | null> {
    return (await (await this.box())?.getAttribute('role')) ?? null;
  }

  /** Whether focus is inside the open popover. */
  async hasFocusInside(): Promise<boolean> {
    return this.focusInside(await (await this.host()).getAttribute('aria-controls'));
  }

  /** The popover box (in the overlay container), or null when closed. */
  async box(): Promise<TestElement | null> {
    const id = await (await this.host()).getAttribute('aria-controls');
    if (!id) return null;
    return this.documentRootLocatorFactory().locatorForOptional(`#${id}`)();
  }

  private async focusInside(id: string | null): Promise<boolean> {
    if (!id) return false;
    const focused = await this.documentRootLocatorFactory().locatorForOptional(`#${id}:focus-within`)();
    return focused !== null;
  }
}
