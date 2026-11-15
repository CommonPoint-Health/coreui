// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate, TestKey } from '@angular/cdk/testing';

export interface DialogHarnessFilters extends BaseHarnessFilters {
  /** Matches the accessible name given by `title` (aria-label). */
  title?: string | RegExp;
}

/**
 * Harness for an open dialog (alert dialogs too). Dialogs live in the CDK
 * overlay container: load it with `TestbedHarnessEnvironment.documentRootLoader`.
 */
export class AdwDialogHarness extends ComponentHarness {
  static hostSelector = '.adw-dialog-host';

  private readonly sheet = this.locatorFor('.adw-dialog-sheet');
  private readonly dimming = this.locatorFor('.adw-dialog-dimming');

  static with(options: DialogHarnessFilters = {}): HarnessPredicate<AdwDialogHarness> {
    return new HarnessPredicate(AdwDialogHarness, options).addOption('title', options.title, async (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  /** The name from `title` (aria-label). */
  async getTitle(): Promise<string | null> {
    return (await this.host()).getAttribute('aria-label');
  }

  /** `dialog` or `alertdialog`. */
  async getRole(): Promise<string | null> {
    return (await this.host()).getAttribute('role');
  }

  async isBottomSheet(): Promise<boolean> {
    return (await this.host()).hasClass('bottom-sheet');
  }

  async getText(): Promise<string> {
    return (await this.sheet()).text();
  }

  /** Presses Escape in the dialog. */
  async pressEscape(): Promise<void> {
    return (await this.host()).sendKeys(TestKey.ESCAPE);
  }

  /** Clicks the dimming around the sheet. */
  async clickDimming(): Promise<void> {
    return (await this.dimming()).click();
  }
}
