// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';
import { CpuiToastHarness, ToastHarnessFilters } from './toast-harness';

/** Harness for `cpui-toast-overlay` (the area its toasts show in). */
export class CpuiToastOverlayHarness extends ComponentHarness {
  static hostSelector = '.cpui-toast-overlay';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<CpuiToastOverlayHarness> {
    return new HarnessPredicate(CpuiToastOverlayHarness, options);
  }

  /** The toasts on screen in this overlay (shown, or still hiding). */
  async getToasts(filters: ToastHarnessFilters = {}): Promise<CpuiToastHarness[]> {
    return this.locatorForAll(CpuiToastHarness.with(filters))();
  }

  /** Presses Escape inside the overlay, which dismisses the shown toast. */
  async pressEscape(): Promise<void> {
    return (await this.host()).sendKeys(TestKey.ESCAPE);
  }
}
