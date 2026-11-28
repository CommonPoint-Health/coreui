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

  /** An alert dialog's responses as shown: id, label, whether enabled. */
  async getResponses(): Promise<{ id: string; label: string; enabled: boolean }[]> {
    const buttons = await this.locatorForAll('.response-area > button[data-ac-response]')();
    return Promise.all(
      buttons.map(async (b) => ({
        id: (await b.getAttribute('data-ac-response')) ?? '',
        label: (await b.text()).trim(),
        enabled: !(await b.getProperty<boolean>('disabled')),
      })),
    );
  }

  /** Clicks an alert dialog's response button. */
  async chooseResponse(id: string): Promise<void> {
    const button = await this.locatorFor(`.response-area > button[data-ac-response="${id}"]`)();
    return button.click();
  }

  /**
   * The sheet's set size (`--ac-dialog-content-width` / `-height`, and the height
   * kept from opening): `contentWidth` / `contentHeight`, or the size measured when
   * it opened; null when it follows its content.
   */
  async getContentSize(): Promise<{ width: string | null; height: string | null; naturalHeight: string | null }> {
    const host = await this.host();
    const read = async (name: string) => (await host.getCssValue(name)).trim() || null;
    return {
      width: await read('--ac-dialog-content-width'),
      height: await read('--ac-dialog-content-height'),
      naturalHeight: await read('--ac-dialog-natural-height'),
    };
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
