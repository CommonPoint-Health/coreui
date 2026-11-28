// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';
import { AdwToastHarness, ToastHarnessFilters } from './toast-harness';

/** Harness for `adw-toast-overlay` (the area its toasts show in). */
export class AdwToastOverlayHarness extends ComponentHarness {
  static hostSelector = '.adw-toast-overlay';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<AdwToastOverlayHarness> {
    return new HarnessPredicate(AdwToastOverlayHarness, options);
  }

  /** The toasts on screen in this overlay (shown, or still hiding). */
  async getToasts(filters: ToastHarnessFilters = {}): Promise<AdwToastHarness[]> {
    return this.locatorForAll(AdwToastHarness.with(filters))();
  }

  /** Presses Escape inside the overlay, which dismisses the shown toast. */
  async pressEscape(): Promise<void> {
    return (await this.host()).sendKeys(TestKey.ESCAPE);
  }
}
