// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey, type TestElement } from '@angular/cdk/testing';

/** Harness for `cpui-bottom-sheet`. */
export class CpuiBottomSheetHarness extends ComponentHarness {
  static hostSelector = '.cpui-bottom-sheet';

  private readonly sheet = this.locatorFor(':scope > .sheet');
  private readonly dimming = this.locatorFor(':scope > .dimming');
  private readonly barButton = this.locatorForOptional(':scope > .sheet > .bottom-bar-page > .bottom-bar-button');
  private readonly barPage = this.locatorForOptional(':scope > .sheet > .bottom-bar-page');

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiBottomSheetHarness> {
    return new HarnessPredicate(CpuiBottomSheetHarness, options);
  }

  async isOpen(): Promise<boolean> {
    return (await this.sheet()).hasClass('open');
  }

  /** Whether the bottom bar is shown (the sheet closed, a bar given and revealed). */
  async isBottomBarShown(): Promise<boolean> {
    const page = await this.barPage();
    return !!page && (await (await this.sheet()).hasClass('bottom-bar')) && !(await this.isOpen());
  }

  /** Whether the content is dimmed and inert (a modal sheet is open). */
  async isContentBlocked(): Promise<boolean> {
    return (await this.dimming()).hasClass('visible');
  }

  /** The open sheet's element (role dialog). */
  async getSheet(): Promise<TestElement> {
    return this.sheet();
  }

  /** Clicks the bottom bar to open the sheet. */
  async clickBottomBar(): Promise<void> {
    const button = await this.barButton();
    if (!button) throw Error('The bottom sheet has no bottom bar that opens it.');
    return button.click();
  }

  /** Clicks the dimming (closes a modal sheet). */
  async clickDimming(): Promise<void> {
    return (await this.dimming()).click();
  }

  /** Presses Escape in the sheet. */
  async pressEscape(): Promise<void> {
    return (await this.sheet()).sendKeys(TestKey.ESCAPE);
  }

  async hasDragHandle(): Promise<boolean> {
    return (await this.sheet()).hasClass('has-drag-handle');
  }
}
