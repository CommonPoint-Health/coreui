// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface StatusPageHarnessFilters extends BaseHarnessFilters {
  title?: string | RegExp;
}

/** Harness for `adw-status-page`. */
export class AdwStatusPageHarness extends ComponentHarness {
  static hostSelector = '.adw-status-page';

  private readonly titleEl = this.locatorForOptional('.labels > .title');
  private readonly descriptionEl = this.locatorForOptional('.labels > .description');
  private readonly iconEl = this.locatorForOptional('adw-icon.icon');
  private readonly imageEl = this.locatorForOptional('.icon.image > .adw-status-page-image');
  private readonly spinnerEl = this.locatorForOptional('adw-spinner.icon');

  static with(options: StatusPageHarnessFilters = {}): HarnessPredicate<AdwStatusPageHarness> {
    return new HarnessPredicate(AdwStatusPageHarness, options).addOption('title', options.title, (h, title) =>
      HarnessPredicate.stringMatches(h.getTitle(), title),
    );
  }

  async getTitle(): Promise<string> {
    return (await (await this.titleEl())?.text()) ?? '';
  }

  async getDescription(): Promise<string> {
    return (await (await this.descriptionEl())?.text()) ?? '';
  }

  /** The icon's name, or null. */
  async getIconName(): Promise<string | null> {
    return (await (await this.iconEl())?.getAttribute('data-ac-icon')) ?? null;
  }

  /** Whether an `adwStatusPageImage` element is shown in place of the icon. */
  async hasImage(): Promise<boolean> {
    return (await this.imageEl()) !== null;
  }

  async hasSpinner(): Promise<boolean> {
    return (await this.spinnerEl()) !== null;
  }

  async isCompact(): Promise<boolean> {
    return (await this.host()).hasClass('compact');
  }
}
