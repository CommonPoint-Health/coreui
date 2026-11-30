// SPDX-License-Identifier: LGPL-3.0-or-later
import { BaseHarnessFilters, ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

export interface StatusPageHarnessFilters extends BaseHarnessFilters {
  title?: string | RegExp;
}

/** Harness for `cpui-status-page`. */
export class CpuiStatusPageHarness extends ComponentHarness {
  static hostSelector = '.cpui-status-page';

  private readonly titleEl = this.locatorForOptional('.labels > .title');
  private readonly descriptionEl = this.locatorForOptional('.labels > .description');
  private readonly iconEl = this.locatorForOptional('cpui-icon.icon');
  private readonly imageEl = this.locatorForOptional('.icon.image > .cpui-status-page-image');
  private readonly spinnerEl = this.locatorForOptional('cpui-spinner.icon');

  static with(options: StatusPageHarnessFilters = {}): HarnessPredicate<CpuiStatusPageHarness> {
    return new HarnessPredicate(CpuiStatusPageHarness, options).addOption('title', options.title, (h, title) =>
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
    return (await (await this.iconEl())?.getAttribute('data-cpui-icon')) ?? null;
  }

  /** Whether an `cpuiStatusPageImage` element is shown in place of the icon. */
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
